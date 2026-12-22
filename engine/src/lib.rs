//! CodeForge engine: runs a learner's program and returns what it printed.
//! Kept separate from the Tauri app so it can be tested on its own (see tests/lessons.rs).

pub mod runner;
#[cfg(feature = "online")]
pub mod online;

pub use runner::{RunOutput, Tool};

/// Languages that need the engine (Blocks, HTML and JavaScript run inside the app's webview).
pub const LANGS: [&str; 7] = ["python", "java", "csharp", "go", "c", "cpp", "rust"];

/// Run `code` written in `lang`, feeding it `stdin`.
/// `mode`: "auto" (local toolchain if installed, else online), "local", or "online".
pub fn run(lang: &str, code: &str, stdin: &str, mode: &str) -> Result<RunOutput, String> {
    if !LANGS.contains(&lang) {
        return Err(format!("Unknown language: {lang}"));
    }
    if mode != "online" {
        if let Some(out) = runner::run_local(lang, code, stdin) {
            return Ok(out);
        }
        if mode == "local" {
            return Err(if lang == "csharp" {
                "C# always runs online in CodeForge. Switch Run Mode to Auto or Online.".to_string()
            } else {
                format!("No local {lang} toolchain found. Install it (Settings → Toolchains) or switch Run Mode to Auto.")
            });
        }
    }
    run_online(lang, code, stdin)
}

#[cfg(feature = "online")]
fn run_online(lang: &str, code: &str, stdin: &str) -> Result<RunOutput, String> {
    online::run_online(lang, code, stdin)
}

#[cfg(not(feature = "online"))]
fn run_online(_lang: &str, _code: &str, _stdin: &str) -> Result<RunOutput, String> {
    Err("This build has no online runner.".into())
}

/// Compare dotted version strings like "0.10.2" > "0.9.9".
pub fn is_newer(candidate: &str, current: &str) -> bool {
    let parse = |v: &str| -> Vec<u64> {
        v.trim_start_matches('v').split('.').map(|p| p.trim().parse().unwrap_or(0)).collect()
    };
    let (a, b) = (parse(candidate), parse(current));
    for i in 0..a.len().max(b.len()) {
        let (x, y) = (a.get(i).copied().unwrap_or(0), b.get(i).copied().unwrap_or(0));
        if x != y {
            return x > y;
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn versions() {
        assert!(is_newer("v0.2.0", "0.1.0"));
        assert!(is_newer("0.10.0", "0.9.9"));
        assert!(!is_newer("v0.1.0", "0.1.0"));
        assert!(!is_newer("0.1.0", "0.2.0"));
    }
}
