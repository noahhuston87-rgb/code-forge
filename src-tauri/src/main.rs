// Hide the console window on Windows release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod online;
mod runner;

use serde::Serialize;

#[derive(Serialize)]
struct RunResult {
    stdout: String,
    stderr: String,
    exit_code: Option<i32>,
    timed_out: bool,
    via: String,
}

impl From<runner::RunOutput> for RunResult {
    fn from(r: runner::RunOutput) -> Self {
        RunResult { stdout: r.stdout, stderr: r.stderr, exit_code: r.exit_code, timed_out: r.timed_out, via: r.via }
    }
}

#[derive(Serialize)]
struct ToolInfo {
    lang: String,
    name: String,
    found: Option<String>,
    install_url: String,
}

/// mode: "auto" (local if installed, else online), "local", or "online".
fn run_blocking(lang: &str, code: &str, mode: &str) -> Result<RunResult, String> {
    if mode != "online" {
        if let Some(out) = runner::run_local(lang, code) {
            return Ok(out.into());
        }
        if mode == "local" {
            return Err(format!(
                "No local {lang} toolchain found. Install it (see Settings → Toolchains) or switch Run Mode to Auto."
            ));
        }
    }
    online::run_online(lang, code).map(Into::into)
}

#[tauri::command]
async fn run_code(lang: String, code: String, mode: String) -> Result<RunResult, String> {
    tauri::async_runtime::spawn_blocking(move || run_blocking(&lang, &code, &mode))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn detect_toolchains() -> Vec<ToolInfo> {
    tauri::async_runtime::spawn_blocking(|| {
        runner::detect_all()
            .into_iter()
            .map(|t| ToolInfo {
                lang: t.lang.into(),
                name: t.name.into(),
                found: t.found,
                install_url: t.install_url.into(),
            })
            .collect()
    })
    .await
    .unwrap_or_default()
}

/// Open an https link in the user's default browser.
#[tauri::command]
fn open_link(url: String) -> Result<(), String> {
    if !url.starts_with("https://") {
        return Err("Only https links can be opened".into());
    }
    #[cfg(windows)]
    let r = std::process::Command::new("explorer").arg(&url).spawn();
    #[cfg(target_os = "macos")]
    let r = std::process::Command::new("open").arg(&url).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let r = std::process::Command::new("xdg-open").arg(&url).spawn();
    r.map(|_| ()).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![run_code, detect_toolchains, open_link])
        .run(tauri::generate_context!())
        .expect("error while running CodeForge");
}
