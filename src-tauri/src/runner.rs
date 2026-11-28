//! Runs student code with toolchains installed on this computer.
//! Pure std so it compiles and tests without any crates.

use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

const MAX_OUTPUT: usize = 64 * 1024;

#[derive(Debug, Clone, Default)]
pub struct RunOutput {
    pub stdout: String,
    pub stderr: String,
    pub exit_code: Option<i32>,
    pub timed_out: bool,
    /// Where the code ran, e.g. "local: rustc" or "online: Rust Playground".
    pub via: String,
}

/// A toolchain the app looks for.
#[derive(Debug, Clone)]
pub struct Tool {
    pub lang: &'static str,
    pub name: &'static str,
    pub found: Option<String>,
    pub install_url: &'static str,
}

fn exe(name: &str) -> String {
    if cfg!(windows) { format!("{name}.exe") } else { name.to_string() }
}

fn command(program: &str) -> Command {
    let mut c = Command::new(program);
    #[cfg(windows)]
    c.creation_flags(0x0800_0000); // CREATE_NO_WINDOW: no console flashing
    c
}

/// Returns true if `program args` runs and prints something that looks like a version.
fn probe(program: &str, args: &[&str], must_contain: &str) -> bool {
    let out = command(program).args(args).stdin(Stdio::null()).output();
    match out {
        Ok(o) => {
            let text = format!(
                "{}{}",
                String::from_utf8_lossy(&o.stdout),
                String::from_utf8_lossy(&o.stderr)
            )
            .to_lowercase();
            // The Windows Store "python" stub exits non-zero and prints no version.
            o.status.success() && text.contains(must_contain)
        }
        Err(_) => false,
    }
}

fn first_found(cands: &[(&'static str, &'static [&'static str], &'static str)]) -> Option<String> {
    cands
        .iter()
        .find(|(p, a, m)| probe(p, a, m))
        .map(|(p, _, _)| p.to_string())
}

pub fn find(lang: &str) -> Option<String> {
    match lang {
        "python" => first_found(&[
            ("python", &["--version"], "python 3"),
            ("py", &["-3", "--version"], "python 3"),
            ("python3", &["--version"], "python 3"),
        ]),
        "java" => first_found(&[("java", &["-version"], "version")]),
        "go" => first_found(&[("go", &["version"], "go version")]),
        "c" => first_found(&[
            ("gcc", &["--version"], "gcc"),
            ("clang", &["--version"], "clang"),
        ]),
        "cpp" => first_found(&[
            ("g++", &["--version"], "g++"),
            ("clang++", &["--version"], "clang"),
        ]),
        "rust" => first_found(&[("rustc", &["--version"], "rustc")]),
        "csharp" => first_found(&[("dotnet", &["--version"], ".")]),
        _ => None,
    }
}

pub fn detect_all() -> Vec<Tool> {
    let list: [(&'static str, &'static str, &'static str); 7] = [
        ("python", "Python 3", "https://www.python.org/downloads/windows/"),
        ("java", "Java (JDK 17+)", "https://adoptium.net/"),
        ("csharp", ".NET SDK", "https://dotnet.microsoft.com/download"),
        ("go", "Go", "https://go.dev/dl/"),
        ("c", "C compiler (gcc / clang)", "https://www.msys2.org/"),
        ("cpp", "C++ compiler (g++ / clang++)", "https://www.msys2.org/"),
        ("rust", "Rust (rustup)", "https://rustup.rs/"),
    ];
    list.iter()
        .map(|(lang, name, url)| Tool { lang, name, found: find(lang), install_url: url })
        .collect()
}

fn scratch_dir() -> std::io::Result<PathBuf> {
    let n = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    let dir = std::env::temp_dir().join("codeforge").join(format!("run-{n}"));
    std::fs::create_dir_all(&dir)?;
    Ok(dir)
}

fn read_capped<R: Read + Send + 'static>(r: Option<R>) -> std::thread::JoinHandle<String> {
    std::thread::spawn(move || {
        let mut buf = Vec::new();
        if let Some(mut r) = r {
            let mut chunk = [0u8; 4096];
            while let Ok(n) = r.read(&mut chunk) {
                if n == 0 { break; }
                if buf.len() < MAX_OUTPUT { buf.extend_from_slice(&chunk[..n]); }
            }
        }
        let mut s = String::from_utf8_lossy(&buf).to_string();
        if buf.len() >= MAX_OUTPUT { s.push_str("\n[output truncated]"); }
        s
    })
}

/// Run a process with a timeout, capturing output.
pub fn run_process(program: &str, args: &[&str], dir: &Path, timeout: Duration) -> RunOutput {
    let child = command(program)
        .args(args)
        .current_dir(dir)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn();
    let mut child = match child {
        Ok(c) => c,
        Err(e) => {
            return RunOutput { stderr: format!("Could not start {program}: {e}"), ..Default::default() }
        }
    };
    let out_h = read_capped(child.stdout.take());
    let err_h = read_capped(child.stderr.take());
    let start = Instant::now();
    let mut timed_out = false;
    let status = loop {
        match child.try_wait() {
            Ok(Some(s)) => break Some(s),
            Ok(None) if start.elapsed() > timeout => {
                let _ = child.kill();
                timed_out = true;
                break child.wait().ok();
            }
            Ok(None) => std::thread::sleep(Duration::from_millis(15)),
            Err(_) => break None,
        }
    };
    RunOutput {
        stdout: out_h.join().unwrap_or_default(),
        stderr: err_h.join().unwrap_or_default(),
        exit_code: status.and_then(|s| s.code()),
        timed_out,
        via: String::new(),
    }
}

/// Compile (if needed) and run `code` with the local toolchain for `lang`.
/// Returns None when no toolchain is installed.
pub fn run_local(lang: &str, code: &str) -> Option<RunOutput> {
    let tool = find(lang)?;
    let dir = scratch_dir().ok()?;
    let run_t = Duration::from_secs(10);
    let build_t = Duration::from_secs(60);
    let write = |name: &str| std::fs::write(dir.join(name), code).is_ok();
    let bin = exe("main");
    let bin_path = dir.join(&bin);
    let bin_str = bin_path.to_string_lossy().to_string();

    let compile_then_run = |args: Vec<&str>| -> RunOutput {
        let build = run_process(&tool, &args, &dir, build_t);
        if build.exit_code != Some(0) || build.timed_out {
            return RunOutput {
                stderr: format!("{}{}", build.stdout, build.stderr),
                exit_code: build.exit_code,
                timed_out: build.timed_out,
                ..Default::default()
            };
        }
        let mut r = run_process(&bin_str, &[], &dir, run_t);
        // Show compiler warnings too; they're useful when learning.
        if !build.stderr.trim().is_empty() {
            r.stderr = format!("{}{}", build.stderr, r.stderr);
        }
        r
    };

    let mut out = match lang {
        "python" => {
            write("main.py");
            let mut args = vec!["-u", "main.py"];
            if tool == "py" { args.insert(0, "-3"); }
            run_process(&tool, &args, &dir, run_t)
        }
        "java" => {
            write("Main.java");
            run_process(&tool, &["Main.java"], &dir, build_t)
        }
        "go" => {
            write("main.go");
            run_process(&tool, &["run", "main.go"], &dir, build_t)
        }
        "c" => {
            write("main.c");
            compile_then_run(vec!["main.c", "-o", &bin, "-lm"])
        }
        "cpp" => {
            write("main.cpp");
            compile_then_run(vec!["main.cpp", "-std=c++17", "-o", &bin])
        }
        "rust" => {
            write("main.rs");
            compile_then_run(vec!["--edition", "2021", "main.rs", "-o", &bin])
        }
        _ => return None,
    };
    let _ = std::fs::remove_dir_all(&dir);
    out.via = format!("local: {tool}");
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn runs_rust_locally() {
        if find("rust").is_none() { return; }
        let r = run_local("rust", "fn main(){ println!(\"hi {}\", 2+2); }").unwrap();
        assert!(r.stdout.contains("hi 4"), "{r:?}");
    }
}
