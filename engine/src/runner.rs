//! Runs learner code with toolchains installed on this computer.
//! Pure std so it compiles and tests without any crates.

use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

const MAX_OUTPUT: usize = 64 * 1024;
const RUN_TIMEOUT: Duration = Duration::from_secs(10);
const BUILD_TIMEOUT: Duration = Duration::from_secs(90);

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
    pub note: &'static str,
}

fn exe(name: &str) -> String {
    if cfg!(windows) { format!("{name}.exe") } else { name.to_string() }
}

fn command(program: &str) -> Command {
    let mut c = Command::new(program);
    // Make Python / Java print emoji and accents correctly instead of crashing on Windows code pages.
    c.env("PYTHONUTF8", "1").env("PYTHONIOENCODING", "utf-8");
    #[cfg(windows)]
    c.creation_flags(0x0800_0000); // CREATE_NO_WINDOW: no console window flashing up
    c
}

/// True if `program args` runs and prints something that looks like a version.
fn probe(program: &str, args: &[&str], must_contain: &str) -> bool {
    match command(program).args(args).stdin(Stdio::null()).output() {
        Ok(o) => {
            let text = format!("{}{}", String::from_utf8_lossy(&o.stdout), String::from_utf8_lossy(&o.stderr)).to_lowercase();
            // The Windows Store "python" stub exits non-zero and prints no version, so it's skipped.
            o.status.success() && text.contains(must_contain)
        }
        Err(_) => false,
    }
}

type Candidate = (&'static str, &'static [&'static str], &'static str);

fn first_found(cands: &[Candidate]) -> Option<String> {
    cands.iter().find(|(p, a, m)| probe(p, a, m)).map(|(p, _, _)| p.to_string())
}

/// The local toolchain for `lang`, if one is installed. C# always runs online.
pub fn find(lang: &str) -> Option<String> {
    match lang {
        "python" => first_found(&[
            ("python", &["--version"], "python 3"),
            ("py", &["-3", "--version"], "python 3"),
            ("python3", &["--version"], "python 3"),
        ]),
        "java" => first_found(&[("java", &["-version"], "version")]),
        "go" => first_found(&[("go", &["version"], "go version")]),
        "c" => first_found(&[("gcc", &["--version"], "gcc"), ("clang", &["--version"], "clang")]),
        "cpp" => first_found(&[("g++", &["--version"], "g++"), ("clang++", &["--version"], "clang")]),
        "rust" => first_found(&[("rustc", &["--version"], "rustc")]),
        _ => None,
    }
}

pub fn detect_all() -> Vec<Tool> {
    let list: [(&'static str, &'static str, &'static str, &'static str); 6] = [
        ("python", "Python 3", "https://www.python.org/downloads/windows/", ""),
        ("java", "Java (JDK 17+)", "https://adoptium.net/", ""),
        ("go", "Go", "https://go.dev/dl/", ""),
        ("c", "C compiler (gcc / clang)", "https://www.msys2.org/", "MSYS2: then run  pacman -S mingw-w64-ucrt-x86_64-gcc"),
        ("cpp", "C++ compiler (g++ / clang++)", "https://www.msys2.org/", "comes with gcc in MSYS2"),
        ("rust", "Rust (rustup)", "https://rustup.rs/", ""),
    ];
    list.iter()
        .map(|(lang, name, url, note)| Tool { lang, name, found: find(lang), install_url: url, note })
        .collect()
}

fn scratch_dir() -> std::io::Result<PathBuf> {
    let n = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    let dir = std::env::temp_dir().join("codeforge").join(format!("run-{n}-{}", std::process::id()));
    std::fs::create_dir_all(&dir)?;
    Ok(dir)
}

fn read_capped<R: Read + Send + 'static>(r: Option<R>) -> std::thread::JoinHandle<String> {
    std::thread::spawn(move || {
        let mut buf = Vec::new();
        let mut truncated = false;
        if let Some(mut r) = r {
            let mut chunk = [0u8; 8192];
            while let Ok(n) = r.read(&mut chunk) {
                if n == 0 { break; }
                if buf.len() < MAX_OUTPUT { buf.extend_from_slice(&chunk[..n]); } else { truncated = true; }
            }
        }
        let mut s = String::from_utf8_lossy(&buf).replace("\r\n", "\n");
        if truncated { s.push_str("\n[output truncated]"); }
        s
    })
}

/// Run a process with a timeout, feeding it `stdin` and capturing its output.
pub fn run_process(program: &str, args: &[&str], dir: &Path, stdin: &str, timeout: Duration) -> RunOutput {
    let child = command(program)
        .args(args)
        .current_dir(dir)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn();
    let mut child = match child {
        Ok(c) => c,
        Err(e) => return RunOutput { stderr: format!("Could not start {program}: {e}"), ..Default::default() },
    };
    // Write input on its own thread so a program that never reads can't block us.
    if let Some(mut pipe) = child.stdin.take() {
        let input = stdin.to_string();
        std::thread::spawn(move || {
            let _ = pipe.write_all(input.as_bytes());
            if !input.is_empty() && !input.ends_with('\n') { let _ = pipe.write_all(b"\n"); }
        });
    }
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
            Ok(None) => std::thread::sleep(Duration::from_millis(10)),
            Err(_) => break None,
        }
    };
    RunOutput {
        stdout: out_h.join().unwrap_or_default(),
        stderr: err_h.join().unwrap_or_default(),
        exit_code: if timed_out { None } else { status.and_then(|s| s.code()) },
        timed_out,
        via: String::new(),
    }
}

/// Compile (if needed) and run `code` with the local toolchain for `lang`.
/// Returns None when no toolchain is installed (or the language always runs online).
pub fn run_local(lang: &str, code: &str, stdin: &str) -> Option<RunOutput> {
    let tool = find(lang)?;
    let dir = scratch_dir().ok()?;
    let bin = exe("main");
    let bin_path = dir.join(&bin).to_string_lossy().to_string();
    let write = |name: &str| std::fs::write(dir.join(name), code).is_ok();

    // Build with `tool args`, then run the produced binary directly. Running the binary
    // ourselves (instead of e.g. `go run`) means a timeout kills the learner's program,
    // not just a wrapper process that leaves it running.
    let build_then_run = |args: &[&str]| -> RunOutput {
        let build = run_process(&tool, args, &dir, "", BUILD_TIMEOUT);
        if build.exit_code != Some(0) {
            return RunOutput {
                stderr: format!("{}{}", build.stdout, build.stderr),
                exit_code: build.exit_code.or(Some(1)),
                timed_out: build.timed_out,
                ..Default::default()
            };
        }
        let mut r = run_process(&bin_path, &[], &dir, stdin, RUN_TIMEOUT);
        // Keep compiler warnings: they're useful when learning.
        if !build.stderr.trim().is_empty() {
            r.stderr = format!("{}{}", build.stderr, r.stderr);
        }
        r
    };

    let out = match lang {
        "python" => {
            write("main.py");
            let mut args = vec!["-u", "main.py"];
            if tool == "py" { args.insert(0, "-3"); }
            Some(run_process(&tool, &args, &dir, stdin, RUN_TIMEOUT))
        }
        "java" => {
            write("Main.java");
            // Single-file launch compiles and runs in one process, so the timeout covers both.
            Some(run_process(
                &tool,
                &["-Dfile.encoding=UTF-8", "-Dstdout.encoding=UTF-8", "-Dstderr.encoding=UTF-8", "Main.java"],
                &dir,
                stdin,
                BUILD_TIMEOUT,
            ))
        }
        "go" => {
            write("main.go");
            Some(build_then_run(&["build", "-o", &bin, "main.go"]))
        }
        "c" => {
            write("main.c");
            Some(build_then_run(&["main.c", "-o", &bin, "-lm"]))
        }
        "cpp" => {
            write("main.cpp");
            Some(build_then_run(&["main.cpp", "-std=c++17", "-o", &bin]))
        }
        "rust" => {
            write("main.rs");
            Some(build_then_run(&["--edition", "2021", "main.rs", "-o", &bin]))
        }
        _ => None,
    };
    let _ = std::fs::remove_dir_all(&dir);
    out.map(|mut o| {
        o.via = format!("local: {tool}");
        o
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rust_runs_locally() {
        if find("rust").is_none() { return; }
        let r = run_local("rust", "fn main(){ println!(\"hi {}\", 2+2); }", "").unwrap();
        assert!(r.stdout.contains("hi 4"), "{r:?}");
    }

    #[test]
    fn stdin_reaches_python() {
        if find("python").is_none() { return; }
        let r = run_local("python", "name = input()\nprint('hey', name)", "Noah").unwrap();
        assert_eq!(r.stdout.trim(), "hey Noah", "{r:?}");
    }

    #[test]
    fn infinite_go_loop_is_killed() {
        if find("go").is_none() { return; }
        let t = Instant::now();
        let r = run_local("go", "package main\nfunc main(){ for {} }", "").unwrap();
        assert!(r.timed_out, "{r:?}");
        assert!(t.elapsed() < Duration::from_secs(60));
    }
}
