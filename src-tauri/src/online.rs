//! Runs code online when the toolchain isn't installed locally.
//! Rust -> the official Rust Playground. Everything else -> Compiler Explorer (godbolt.org).

use crate::runner::RunOutput;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Mutex;
use std::time::Duration;

static COMPILER_CACHE: Mutex<Option<HashMap<String, String>>> = Mutex::new(None);

fn agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout(Duration::from_secs(45))
        .user_agent("CodeForge-learning-app")
        .build()
}

fn text_of(v: &Value) -> String {
    // Compiler Explorer returns [{ "text": "..." }, ...]; the playground returns plain strings.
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
        .set("Content-Type", "application/json")
        .send_json(body)
        .map_err(|e| format!("Rust Playground unreachable: {e}"))?
        .into_json()
        .map_err(|e| format!("Bad response from Rust Playground: {e}"))?;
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
    name.split(|c: char| !c.is_ascii_digit())
        .filter(|s| !s.is_empty())
        .filter_map(|s| s.parse().ok())
        .collect()
}

fn pick_compiler(lang: &str, ce_lang: &str) -> Result<String, String> {
    if let Some(id) = COMPILER_CACHE.lock().unwrap().as_ref().and_then(|m| m.get(lang).cloned()) {
        return Ok(id);
    }
    let url = format!("https://godbolt.org/api/compilers/{ce_lang}?fields=id,name,supportsExecute");
    let list: Value = agent()
        .get(&url)
        .set("Accept", "application/json")
        .call()
        .map_err(|e| format!("Compiler Explorer unreachable: {e}"))?
        .into_json()
        .map_err(|e| format!("Bad compiler list: {e}"))?;
    let items = list.as_array().cloned().unwrap_or_default();
    let bad = ["trunk", "nightly", "snapshot", "assert", "arm", "risc", "mips", "power", "avr", "msp", "wasm", "beta", "dev", "preview"];
    let mut cands: Vec<(String, String)> = items
        .iter()
        .filter(|c| c.get("supportsExecute").and_then(|v| v.as_bool()).unwrap_or(false))
        .filter_map(|c| {
            let id = c.get("id")?.as_str()?.to_string();
            let name = c.get("name")?.as_str()?.to_string();
            let low = name.to_lowercase();
            if bad.iter().any(|b| low.contains(b)) { return None; }
            Some((id, name))
        })
        .collect();
    if ce_lang == "c" || ce_lang == "c++" {
        let gcc: Vec<_> = cands.iter().filter(|(_, n)| n.to_lowercase().contains("x86-64 gcc")).cloned().collect();
        if !gcc.is_empty() { cands = gcc; }
    }
    cands.sort_by(|a, b| version_key(&a.1).cmp(&version_key(&b.1)));
    let id = cands.last().map(|c| c.0.clone()).ok_or_else(|| format!("No online runner found for {lang}"))?;
    COMPILER_CACHE.lock().unwrap().get_or_insert_with(HashMap::new).insert(lang.to_string(), id.clone());
    Ok(id)
}

pub fn run_godbolt(lang: &str, code: &str) -> Result<RunOutput, String> {
    let ce_lang = godbolt_lang(lang).ok_or("Language not supported online")?;
    let id = pick_compiler(lang, ce_lang)?;
    let user_args = match lang { "cpp" => "-std=c++17", "c" => "-lm", _ => "" };
    let body = json!({
        "source": code,
        "options": {
            "userArguments": user_args,
            "executeParameters": { "args": [], "stdin": "" },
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
        .map_err(|e| format!("Compiler Explorer unreachable: {e}"))?
        .into_json()
        .map_err(|e| format!("Bad response from Compiler Explorer: {e}"))?;

    // Execution results may be top-level or under "execResult".
    let exec = resp.get("execResult").cloned().unwrap_or_else(|| resp.clone());
    let build = exec.get("buildResult").or_else(|| resp.get("buildResult")).cloned();
    let did_run = exec.get("didExecute").and_then(|v| v.as_bool()).unwrap_or(true);

    let mut stderr = String::new();
    if let Some(b) = &build {
        let bcode = b.get("code").and_then(|c| c.as_i64()).unwrap_or(0);
        let berr = b.get("stderr").map(text_of).unwrap_or_default();
        if bcode != 0 || !did_run {
            return Ok(RunOutput {
                stdout: String::new(),
                stderr: if berr.trim().is_empty() { "Build failed.".into() } else { berr },
                exit_code: Some(bcode as i32),
                timed_out: false,
                via: format!("online: Compiler Explorer ({id})"),
            });
        }
        if !berr.trim().is_empty() { stderr.push_str(&berr); stderr.push('\n'); }
    }
    stderr.push_str(&exec.get("stderr").map(text_of).unwrap_or_default());
    let timed_out = exec.get("timedOut").and_then(|v| v.as_bool()).unwrap_or(false);
    Ok(RunOutput {
        stdout: exec.get("stdout").map(text_of).unwrap_or_default(),
        stderr,
        exit_code: exec.get("code").and_then(|c| c.as_i64()).map(|c| c as i32),
        timed_out,
        via: format!("online: Compiler Explorer ({id})"),
    })
}

pub fn run_online(lang: &str, code: &str) -> Result<RunOutput, String> {
    if lang == "rust" {
        // Fall back to Compiler Explorer if the playground is down.
        return run_rust_playground(code).or_else(|e| run_godbolt(lang, code).map_err(|e2| format!("{e}\n{e2}")));
    }
    run_godbolt(lang, code)
}
