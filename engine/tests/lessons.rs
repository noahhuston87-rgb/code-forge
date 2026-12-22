//! Runs every code lesson's solution through the real engine and checks its output.
//!
//!   node tools/export-lessons.js > lessons.json
//!   CF_LESSONS=../lessons.json CF_MODE=online cargo test --test lessons -- --ignored --nocapture
//!
//! CF_MODE=local skips languages with no toolchain installed (and C#, which always runs online).
#![cfg(feature = "online")]

use serde_json::Value;
use std::time::Duration;

fn norm(s: &str) -> String {
    s.replace("\r\n", "\n").trim().lines().map(|l| l.trim_end()).collect::<Vec<_>>().join("\n")
}

fn check(lesson: &Value, stdout: &str) -> Result<(), String> {
    if let Some(exact) = lesson.get("exact").and_then(|e| e.as_str()) {
        if norm(stdout) != norm(exact) {
            return Err(format!("expected exactly:\n{exact}\n--- got:\n{stdout}"));
        }
    }
    for e in lesson.get("expect").and_then(|e| e.as_array()).cloned().unwrap_or_default() {
        let e = e.as_str().unwrap_or_default();
        if !stdout.contains(e) {
            return Err(format!("missing {e:?} in output:\n{stdout}"));
        }
    }
    Ok(())
}

#[test]
#[ignore = "needs CF_LESSONS; run in CI"]
fn every_lesson_solution_passes() {
    let path = std::env::var("CF_LESSONS").expect("set CF_LESSONS to the exported lessons JSON");
    let mode = std::env::var("CF_MODE").unwrap_or_else(|_| "online".into());
    let lessons: Vec<Value> = serde_json::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
    let (mut passed, mut skipped, mut failures) = (0, 0, Vec::new());

    for l in &lessons {
        let id = l["id"].as_str().unwrap();
        let lang = l["lang"].as_str().unwrap();
        let code = l["solution"].as_str().unwrap();
        let stdin = l.get("stdin").and_then(|s| s.as_str()).unwrap_or("");
        if mode == "local" && codeforge_engine::runner::find(lang).is_none() {
            println!("SKIP {id} ({lang}: no local toolchain)");
            skipped += 1;
            continue;
        }
        // Online services can hiccup: one retry on a network error or rate limit.
        let mut result = codeforge_engine::run(lang, code, stdin, &mode);
        if result.is_err() {
            std::thread::sleep(Duration::from_secs(5));
            result = codeforge_engine::run(lang, code, stdin, &mode);
        }
        match result {
            Err(e) => failures.push(format!("{id}: could not run: {e}")),
            Ok(out) => {
                let verdict = if out.timed_out {
                    Err("timed out".to_string())
                } else if out.exit_code.unwrap_or(1) != 0 && out.stdout.trim().is_empty() {
                    Err(format!("exit code {:?}\n{}", out.exit_code, out.stderr))
                } else {
                    check(l, &out.stdout)
                };
                match verdict {
                    Ok(()) => { println!("PASS {id} via {}", out.via); passed += 1; }
                    Err(e) => failures.push(format!("{id} via {}: {e}\nstderr: {}", out.via, out.stderr)),
                }
            }
        }
        if mode == "online" { std::thread::sleep(Duration::from_millis(700)); } // be polite to free services
    }
    println!("\n{passed} passed, {skipped} skipped, {} failed", failures.len());
    for f in &failures { println!("\n✖ {f}"); }
    assert!(failures.is_empty(), "{} lesson(s) failed", failures.len());
    assert!(passed > 0, "nothing ran");
}

#[test]
#[ignore = "network; run in CI"]
fn update_check_does_not_crash() {
    // 0.0.1 is older than any release, so this should find one (or None if GitHub is unreachable).
    let r = codeforge_engine::online::newer_release("0.0.1");
    println!("latest release: {r:?}");
}
