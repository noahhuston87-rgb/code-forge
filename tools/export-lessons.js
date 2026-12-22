// Prints every code lesson (the ones the Rust engine runs) as JSON, for engine/tests/lessons.rs.
// Usage: node tools/export-lessons.js > lessons.json
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "ui", "lessons.js"), "utf8"), ctx);

const ENGINE_LANGS = ["python", "java", "csharp", "go", "c", "cpp", "rust"];
const out = [];
for (const t of ctx.window.TRACKS) {
  if (!ENGINE_LANGS.includes(t.lang)) continue;
  for (const l of t.lessons) {
    out.push({ id: l.id, lang: t.lang, solution: l.solution, stdin: l.stdin || "", expect: l.expect || [], exact: l.exact });
  }
}
process.stdout.write(JSON.stringify(out, null, 1));
