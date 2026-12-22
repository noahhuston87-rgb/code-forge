// Verifies the curriculum: every solution must pass its own check,
// and every non-broken starter must run but NOT pass yet.
// Usage: node tools/check-lessons.js   (needs python3, java, go, gcc, g++, rustc on PATH; skips missing ones)
const fs = require("fs");
const path = require("path");
const os = require("os");
const vm = require("vm");
const { spawnSync } = require("child_process");

const ui = path.join(__dirname, "..", "ui");
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ui, "lessons.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(ui, "blocks.js"), "utf8"), ctx);
const TRACKS = ctx.window.TRACKS;
const Blocks = ctx.window.Blocks;

function have(cmd, args) { const r = spawnSync(cmd, args, { encoding: "utf8" }); return r.status === 0; }
const tools = {
  python: have("python3", ["--version"]), java: have("java", ["-version"]), go: have("go", ["version"]),
  c: have("gcc", ["--version"]), cpp: have("g++", ["--version"]), rust: have("rustc", ["--version"]),
};

function runNative(lang, code, stdin = "") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cf-"));
  const sh = (cmd, args, input) => spawnSync(cmd, args, { cwd: dir, encoding: "utf8", timeout: 60000, input: input || "" });
  let r;
  const files = { python: "main.py", java: "Main.java", go: "main.go", c: "main.c", cpp: "main.cpp", rust: "main.rs" };
  fs.writeFileSync(path.join(dir, files[lang]), code);
  if (lang === "python") r = sh("python3", ["main.py"], stdin);
  if (lang === "java") r = sh("java", ["Main.java"], stdin);
  if (lang === "go") r = sh("go", ["run", "main.go"], stdin);
  const build = { c: ["gcc", ["main.c", "-o", "main", "-lm"]], cpp: ["g++", ["main.cpp", "-std=c++17", "-o", "main"]], rust: ["rustc", ["--edition", "2021", "main.rs", "-o", "main"]] }[lang];
  if (build) {
    r = sh(build[0], build[1]);
    if (r.status === 0) r = sh("./main", [], stdin);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  return { stdout: r.stdout || "", stderr: r.stderr || "", code: r.status };
}

function runJS(code, stdin = "") {
  const out = [];
  const input = stdin ? stdin.split("\n") : [];
  const sandbox = { prompt: () => (input.length ? input.shift() : null), console: { log: (...a) => out.push(a.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(" ")) } };
  try { vm.runInNewContext(code, sandbox, { timeout: 2000 }); return { stdout: out.join("\n"), code: 0 }; }
  catch (e) { return { stdout: out.join("\n"), stderr: String(e), code: 1 }; }
}

function checkOutput(l, stdout, code) {
  const got = stdout.replace(/\r\n/g, "\n");
  if (l.exact !== undefined) {
    const norm = (s) => s.trim().split("\n").map((x) => x.trimEnd()).join("\n");
    if (norm(got) !== norm(l.exact)) return "exact mismatch: " + JSON.stringify(got);
  }
  for (const e of l.expect || []) if (!got.includes(e)) return "missing " + JSON.stringify(e) + " in " + JSON.stringify(got);
  for (const m of l.mustUse || []) {
    const re = m instanceof RegExp ? m : new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!re.test(code)) return "mustUse " + m;
  }
  return true;
}

let fails = 0, passes = 0, skipped = 0;
const ids = new Set();
for (const t of TRACKS) {
  for (const l of t.lessons) {
    if (ids.has(l.id)) { console.log("DUPLICATE id", l.id); fails++; }
    ids.add(l.id);
    for (const k of ["title", "text", "task", "starter", "solution"]) if (l[k] === undefined) { console.log(`${l.id}: missing ${k}`); fails++; }
    let sol, start;
    if (t.kind === "blocks") {
      sol = l.check(Blocks.execute(l.solution));
      start = l.check(Blocks.execute(l.starter));
    } else if (t.kind === "html") {
      continue; // checked in the browser test
    } else if (t.lang === "javascript") {
      const r = runJS(l.solution, l.stdin); sol = checkOutput(l, r.stdout, l.solution);
      const s = runJS(l.starter); start = s.code !== 0 ? "starter crashed: " + s.stderr : checkOutput(l, s.stdout, l.starter);
      if (s.code !== 0 && !l.starterBroken) { console.log(`✖ ${l.id} starter crashes: ${s.stderr}`); fails++; }
    } else if (t.lang === "csharp" || !tools[t.lang]) {
      skipped++; continue;
    } else {
      const r = runNative(t.lang, l.solution, l.stdin);
      sol = r.code !== 0 ? "solution failed: " + r.stderr.slice(0, 400) : checkOutput(l, r.stdout, l.solution);
      if (!l.starterBroken) {
        const s = runNative(t.lang, l.starter, l.stdin);
        if (s.code !== 0) { console.log(`✖ ${l.id} starter doesn't run (mark starterBroken if intended):\n${s.stderr.slice(0, 400)}`); fails++; }
        start = checkOutput(l, s.stdout, l.starter);
      } else {
        const s = runNative(t.lang, l.starter, l.stdin);
        if (s.code === 0) console.log(`  note: ${l.id} starter marked broken but it runs`);
        start = "broken";
      }
    }
    if (sol !== true) { console.log(`✖ ${l.id} solution: ${sol}`); fails++; } else passes++;
    if (start === true) { console.log(`✖ ${l.id} starter already passes!`); fails++; }
  }
}
console.log(`\n${passes} solutions pass, ${fails} problems, ${skipped} skipped (no local toolchain / C#).`);
process.exit(fails ? 1 : 0);
