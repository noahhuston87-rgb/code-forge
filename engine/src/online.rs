//! Runs code online when the toolchain isn't installed locally, and checks for app updates.
//! Rust -> the official Rust Playground. Everything else (and Rust that reads input) -> Compiler Explorer.

use crate::runner::RunOutput;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Mutex;
use std::time::Duration;

static COMPILER_CACHE: Mutex<Option<HashMap<String, String>>> = Mutex::new(None);

fn agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout(Duration::from_secs(60))
        .user_agent(concat!("CodeForge/", env!("CARGO_PKG_VERSION"), " (+https://github.com/noahhuston87-rgb/code-forge)"))
        .build()
}

fn http_err(service: &str, e: ureq::Error) -> String {
    match e {
        ureq::Error::Status(code, resp) => {
            let body = resp.into_string().unwrap_or_default();
            format!("{service} returned HTTP {code}. {}", body.chars().take(300).collect::<String>())
        }
        ureq::Error::Transport(t) => format!("Couldn't reach {service} — are you online? ({t})"),
    }
}

/// Compiler Explorer returns [{ "text": "..." }, ...]; the playground returns plain strings.
fn text_of(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        Value::Array(items) => items
            .iter()
            .map(|i| i.get("text").and_then(|t| t.as_str()).unwrap_or("").to_string())
            .collect::<Vec<_>>()
            .join("\n"),
        _ => String::new(),
    }
}

fn with_newline(mut s: String) -> String {
    if !s.is_empty() && !s.ends_with('\n') { s.push('\n'); }
    s
}

pub fn run_rust_playground(code: &str) -> Result<RunOutput, String> {
    let body = json!({
        "channel": "stable",
        "mode": "debug",
        "edition": "2021",
        "crateType": "bin",
        "tests": false,
        "backtrace": false,
        "code": code
    });
    let resp: Value = agent()
        .post("https://play.rust-lang.org/execute")
        .send_json(body)
        .map_err(|e| http_err("the Rust Playground", e))?
        .into_json()
        .map_err(|e| format!("Bad response from the Rust Playground: {e}"))?;
    let success = resp.get("success").and_then(|s| s.as_bool()).unwrap_or(false);
    let stdout = resp.get("stdout").map(text_of).unwrap_or_default();
    let mut stderr = resp.get("stderr").map(text_of).unwrap_or_default();
    if let Some(err) = resp.get("error").and_then(|e| e.as_str()) {
        stderr.push_str(err);
    }
    // Strip the playground's own build chatter so beginners only see what matters.
    let stderr = stderr
        .lines()
        .filter(|l| {
            let t = l.trim_start();
            !(t.starts_with("Compiling playground") || t.starts_with("Finished ") || t.starts_with("Running `"))
        })
        .collect::<Vec<_>>()
        .join("\n");
    Ok(RunOutput {
        stdout,
        stderr,
        exit_code: Some(if success { 0 } else { 1 }),
        timed_out: false,
        via: "online: Rust Playground".into(),
    })
}

fn godbolt_lang(lang: &str) -> Option<&'static str> {
    Some(match lang {
        "python" => "python",
        "java" => "java",
        "csharp" => "csharp",
        "go" => "go",
        "c" => "c",
        "cpp" => "c++",
        "rust" => "rust",
        _ => return None,
    })
}

fn version_key(name: &str) -> Vec<u32> {
    name.split(|c: char| !c.is_ascii_digit()).filter(|s| !s.is_empty()).filter_map(|s| s.parse().ok()).collect()
}

/// Choose the newest stable compiler for `lang` that Compiler Explorer can execute.
pub fn pick_compiler(lang: &str) -> Result<String, String> {
    if let Some(id) = COMPILER_CACHE.lock().unwrap().as_ref().and_then(|m| m.get(lang).cloned()) {
        return Ok(id);
    }
    let ce_lang = godbolt_lang(lang).ok_or("Language not supported online")?;
    let url = format!("https://godbolt.org/api/compilers/{}?fields=id,name,supportsExecute,semver", ce_lang.replace('+', "%2B"));
    let list: Value = agent()
        .get(&url)
        .set("Accept", "application/json")
        .call()
        .map_err(|e| http_err("Compiler Explorer", e))?
        .into_json()
        .map_err(|e| format!("Bad compiler list from Compiler Explorer: {e}"))?;
    let items = list.as_array().cloned().unwrap_or_default();
    let bad = ["trunk", "nightly", "snapshot", "assert", "arm", "risc", "mips", "power", "avr", "msp", "wasm", "beta", "dev", "preview", "cross", "mrustc", "gccrs", "pypy", "graal", "native", "ilspy", "ilverify", "crossgen", "aot", "rc", "alpha", "ea"];
    let mut cands: Vec<(String, String)> = items
        .iter()
        .filter(|c| c.get("supportsExecute").and_then(|v| v.as_bool()).unwrap_or(false))
        .filter_map(|c| {
            let id = c.get("id")?.as_str()?.to_string();
            let name = c.get("name")?.as_str()?.to_string();
            let low = format!("{} {}", name, id).to_lowercase();
            // Match whole words only, so "rc" doesn't knock out "gcc"-style names by accident.
            let words: Vec<&str> = low.split(|c: char| !c.is_ascii_alphanumeric()).collect();
            if bad.iter().any(|b| if b.len() <= 3 { words.contains(b) } else { low.contains(b) }) { return None; }
            Some((id, name))
        })
        .collect();
    if ce_lang == "csharp" {
        // Only CoreCLR (or Mono) compilers can actually execute C#; the rest are decompilers.
        let run: Vec<_> = cands.iter().filter(|(id, n)| format!("{id} {n}").to_lowercase().contains("coreclr")).cloned().collect();
        let mono: Vec<_> = cands.iter().filter(|(id, n)| format!("{id} {n}").to_lowercase().contains("mono")).cloned().collect();
        cands = if !run.is_empty() { run } else { mono };
    }
    if ce_lang == "c" || ce_lang == "c++" {
        let gcc: Vec<_> = cands.iter().filter(|(_, n)| n.to_lowercase().contains("x86-64 gcc")).cloned().collect();
        if !gcc.is_empty() { cands = gcc; }
    }
    cands.sort_by(|a, b| version_key(&a.1).cmp(&version_key(&b.1)));
    let id = cands.last().map(|c| c.0.clone()).ok_or_else(|| format!("Compiler Explorer has no runner for {lang} right now"))?;
    COMPILER_CACHE.lock().unwrap().get_or_insert_with(HashMap::new).insert(lang.to_string(), id.clone());
    Ok(id)
}

/// Compiler Explorer compiles Java from a file that isn't called Main.java, so a
/// `public class Main` is rejected. Dropping `public` from top-level classes fixes it
/// without changing line numbers.
fn java_for_compiler_explorer(code: &str) -> String {
    code.lines()
        .map(|l| {
            let t = l.trim_start();
            if let Some(rest) = t.strip_prefix("public ") {
                let r = rest.trim_start();
                if r.starts_with("class ") || r.starts_with("final class ") || r.starts_with("interface ") || r.starts_with("enum ") || r.starts_with("record ") {
                    return format!("{}{}", &l[..l.len() - t.len()], r);
                }
            }
            l.to_string()
        })
        .collect::<Vec<_>>()
        .join("\n")
}

pub fn run_godbolt(lang: &str, code: &str, stdin: &str) -> Result<RunOutput, String> {
    let ce_lang = godbolt_lang(lang).ok_or("Language not supported online")?;
    let java_src;
    let code = if lang == "java" { java_src = java_for_compiler_explorer(code); java_src.as_str() } else { code };
    let id = pick_compiler(lang)?;
    let user_args = match lang {
        "cpp" => "-std=c++17",
        "c" => "-lm",
        "rust" => "--edition 2021",
        _ => "",
    };
    let body = json!({
        "source": code,
        "options": {
            "userArguments": user_args,
            "executeParameters": { "args": [], "stdin": stdin },
            "compilerOptions": { "executorRequest": true },
            "filters": { "execute": true },
            "tools": [],
            "libraries": []
        },
        "lang": ce_lang,
        "allowStoreCodeDebug": true
    });
    let resp: Value = agent()
        .post(&format!("https://godbolt.org/api/compiler/{id}/compile"))
        .set("Accept", "application/json")
        .send_json(body)
        .map_err(|e| http_err("Compiler Explorer", e))?
        .into_json()
        .map_err(|e| format!("Bad response from Compiler Explorer: {e}"))?;

    let via = format!("online: Compiler Explorer ({id})");
    // Execution results may be top-level or under "execResult".
    let exec = resp.get("execResult").cloned().unwrap_or_else(|| resp.clone());
    let build = exec.get("buildResult").or_else(|| resp.get("buildResult")).cloned();
    let did_run = exec.get("didExecute").and_then(|v| v.as_bool()).unwrap_or(true);

    let mut stderr = String::new();
    if let Some(b) = &build {
        let bcode = b.get("code").and_then(|c| c.as_i64()).unwrap_or(0);
        let berr = with_newline(format!("{}{}", with_newline(b.get("stdout").map(text_of).unwrap_or_default()), b.get("stderr").map(text_of).unwrap_or_default()));
        if bcode != 0 || !did_run {
            return Ok(RunOutput {
                stdout: String::new(),
                stderr: if berr.trim().is_empty() { "Build failed.".into() } else { berr },
                exit_code: Some(if bcode == 0 { 1 } else { bcode as i32 }),
                timed_out: false,
                via,
            });
        }
        stderr.push_str(&berr);
    }
    stderr.push_str(&exec.get("stderr").map(text_of).unwrap_or_default());
    let timed_out = exec.get("timedOut").and_then(|v| v.as_bool()).unwrap_or(false);
    Ok(RunOutput {
        stdout: with_newline(exec.get("stdout").map(text_of).unwrap_or_default()),
        stderr,
        exit_code: if timed_out { None } else { exec.get("code").and_then(|c| c.as_i64()).map(|c| c as i32) },
        timed_out,
        via,
    })
}

pub fn run_online(lang: &str, code: &str, stdin: &str) -> Result<RunOutput, String> {
    if lang == "rust" && stdin.trim().is_empty() {
        // The playground can't take input; fall back to Compiler Explorer if it's down.
        return run_rust_playground(code).or_else(|e| run_godbolt(lang, code, stdin).map_err(|e2| format!("{e}\n{e2}")));
    }
    run_godbolt(lang, code, stdin)
}

/// Latest published release on GitHub, if it's newer than `current`. Returns (version, page url).
pub fn newer_release(current: &str) -> Option<(String, String)> {
    let resp: Value = agent()
        .get("https://api.github.com/repos/noahhuston87-rgb/code-forge/releases/latest")
        .set("Accept", "application/vnd.github+json")
        .timeout(Duration::from_secs(8))
        .call()
        .ok()?
        .into_json()
        .ok()?;
    let tag = resp.get("tag_name")?.as_str()?.to_string();
    let url = resp.get("html_url")?.as_str()?.to_string();
    if crate::is_newer(&tag, current) && url.starts_with("https://github.com/") {
        Some((tag.trim_start_matches('v').to_string(), url))
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn java_public_class_is_relaxed() {
        let src = "public class Main {\n    public static void main(String[] a) {}\n}\n\nclass Robot {}";
        let out = super::java_for_compiler_explorer(src);
        assert!(out.starts_with("class Main {"));
        assert!(out.contains("    public static void main")); // methods untouched
        assert_eq!(out.lines().count(), src.lines().count());
    }
}
