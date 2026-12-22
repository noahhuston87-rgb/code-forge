// Hide the console window on Windows release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use codeforge_engine as engine;
use serde::Serialize;

#[derive(Serialize)]
struct RunResult {
    stdout: String,
    stderr: String,
    exit_code: Option<i32>,
    timed_out: bool,
    via: String,
}

impl From<engine::RunOutput> for RunResult {
    fn from(r: engine::RunOutput) -> Self {
        RunResult { stdout: r.stdout, stderr: r.stderr, exit_code: r.exit_code, timed_out: r.timed_out, via: r.via }
    }
}

#[derive(Serialize)]
struct ToolInfo {
    lang: String,
    name: String,
    found: Option<String>,
    install_url: String,
    note: String,
}

#[derive(Serialize)]
struct UpdateInfo {
    version: String,
    url: String,
}

/// mode: "auto" (local if installed, else online), "local", or "online".
#[tauri::command]
async fn run_code(lang: String, code: String, mode: String, stdin: Option<String>) -> Result<RunResult, String> {
    let stdin = stdin.unwrap_or_default();
    tauri::async_runtime::spawn_blocking(move || engine::run(&lang, &code, &stdin, &mode).map(Into::into))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn detect_toolchains() -> Vec<ToolInfo> {
    tauri::async_runtime::spawn_blocking(|| {
        engine::runner::detect_all()
            .into_iter()
            .map(|t| ToolInfo {
                lang: t.lang.into(),
                name: t.name.into(),
                found: t.found,
                install_url: t.install_url.into(),
                note: t.note.into(),
            })
            .collect()
    })
    .await
    .unwrap_or_default()
}

#[tauri::command]
async fn check_update() -> Option<UpdateInfo> {
    tauri::async_runtime::spawn_blocking(|| {
        engine::online::newer_release(env!("CARGO_PKG_VERSION")).map(|(version, url)| UpdateInfo { version, url })
    })
    .await
    .ok()
    .flatten()
}

#[tauri::command]
fn app_version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

/// Open an https link in the user's default browser (never forces a specific browser).
#[tauri::command]
fn open_link(url: String) -> Result<(), String> {
    if !url.starts_with("https://") || url.contains('"') || url.contains(' ') {
        return Err("Only plain https links can be opened".into());
    }
    #[cfg(windows)]
    let r = {
        use std::os::windows::process::CommandExt;
        // rundll32 url.dll hands the link to whatever browser is set as default.
        std::process::Command::new("rundll32")
            .args(["url.dll,FileProtocolHandler", &url])
            .creation_flags(0x0800_0000)
            .spawn()
    };
    #[cfg(target_os = "macos")]
    let r = std::process::Command::new("open").arg(&url).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let r = std::process::Command::new("xdg-open").arg(&url).spawn();
    r.map(|_| ()).map_err(|e| e.to_string())
}

// ---- Self-test used by CI: CODEFORGE_SMOKE=<file> makes the UI run a quick check,
// ---- write a JSON report to <file> and quit.
#[tauri::command]
fn smoke_config() -> Option<String> {
    std::env::var("CODEFORGE_SMOKE").ok().filter(|s| !s.is_empty())
}

#[tauri::command]
fn smoke_report(app: tauri::AppHandle, report: String) -> Result<(), String> {
    let path = std::env::var("CODEFORGE_SMOKE").map_err(|_| "not in smoke mode".to_string())?;
    std::fs::write(&path, report).map_err(|e| e.to_string())?;
    app.exit(0);
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            run_code,
            detect_toolchains,
            check_update,
            app_version,
            open_link,
            smoke_config,
            smoke_report
        ])
        .run(tauri::generate_context!())
        .expect("error while running CodeForge");
}
