// Browser test for the whole interface (no Rust backend: it's mocked here).
// Checks every Blocks / HTML / Projects / JavaScript lesson (starter fails, solution passes),
// drag-and-drop, editor helpers, the input box, error markers and the update notice.
// Usage: npx playwright install chromium && node tools/ui-test.js   (screenshots → ui-test-shots/)
const path = require("path");
const fs = require("fs");
let playwright;
try { playwright = require("playwright"); } catch { playwright = require("/opt/npm-tools/node_modules/playwright"); }

const SHOTS = path.join(__dirname, "..", "ui-test-shots");
fs.mkdirSync(SHOTS, { recursive: true });
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? "  ✔ " : "  ✖ ") + msg); if (!cond) failures++; };

(async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  // Fake Rust backend.
  await page.addInitScript(() => {
    window.__calls = [];
    window.__TAURI__ = { core: { invoke: async (cmd, a) => {
      window.__calls.push([cmd, a]);
      if (cmd === "run_code") {
        if (a.code.includes("BROKEN")) return { stdout: "", stderr: "error[E0425]: cannot find value `x`\n --> main.rs:3:5\n", exit_code: 1, timed_out: false, via: "local: rustc" };
        return { stdout: "echo:" + (a.stdin || "") + "\n", stderr: "", exit_code: 0, timed_out: false, via: "local: mock" };
      }
      if (cmd === "detect_toolchains") return [{ lang: "rust", name: "Rust (rustup)", found: "rustc", install_url: "https://rustup.rs/", note: "" },
                                              { lang: "c", name: "C compiler", found: null, install_url: "https://www.msys2.org/", note: "MSYS2 note" }];
      if (cmd === "check_update") return { version: "9.9.9", url: "https://github.com/noahhuston87-rgb/code-forge/releases" };
      if (cmd === "app_version") return "0.2.0";
      if (cmd === "smoke_config") return null;
      return null;
    } } };
  });
  await page.goto("file://" + path.join(__dirname, "..", "ui", "index.html"));
  await page.waitForTimeout(400);

  const tracks = await page.evaluate(() => TRACKS.map((t) => ({ name: t.name, kind: t.kind, lang: t.lang, n: t.lessons.length })));
  const banner = () => page.textContent("#banner");
  const setSolution = (ti, li) => page.evaluate(([ti, li]) => {
    const l = TRACKS[ti].lessons[li];
    document.querySelector("#solutionBtn").click(); document.querySelector("#solutionBtn").click();
    return l.id;
  }, [ti, li]);

  console.log("Lessons run inside the app:");
  for (let ti = 0; ti < tracks.length; ti++) {
    const t = tracks[ti];
    if (!(t.kind === "blocks" || t.kind === "html" || t.lang === "javascript")) continue;
    for (let li = 0; li < t.n; li++) {
      await page.evaluate(([ti, li]) => { localStorage.clear(); CodeForge.openLesson(ti, li); }, [ti, li]);
      await page.waitForTimeout(150);
      const id = await page.evaluate(([ti, li]) => TRACKS[ti].lessons[li].id, [ti, li]);
      const slow = id === "pj-6" ? 1400 : t.kind === "blocks" ? 300 : 450;
      await page.click("#runBtn"); await page.waitForTimeout(slow);
      const starter = await banner();
      await setSolution(ti, li); await page.waitForTimeout(200);
      await page.click("#runBtn"); await page.waitForTimeout(slow);
      const sol = await banner();
      ok(!starter.includes("✔") && sol.includes("✔"), `${t.name} › ${id}: starter "${starter.slice(0, 45)}" · solution "${sol.slice(0, 30)}"`);
    }
  }

  console.log("Drag & drop:");
  await page.evaluate(() => { localStorage.clear(); CodeForge.openLesson(0, 0); });
  await page.waitForTimeout(200);
  const say = await page.locator(".palette .blk").first().boundingBox();
  const root = await page.locator(".script-root").boundingBox();
  await page.mouse.move(say.x + 20, say.y + 12); await page.mouse.down();
  await page.mouse.move(root.x + 40, root.y + 20, { steps: 8 }); await page.mouse.up();
  ok(await page.locator(".script-root .blk").count() === 1, "palette block drops into the script");
  await page.evaluate(() => CodeForge.openLesson(0, 3));
  await setSolution(0, 3); await page.waitForTimeout(150);
  const mv = await page.locator(".palette .blk.c-pen").first().boundingBox();
  const body = await page.locator(".script-root .blk .body .drop-list").first().boundingBox();
  await page.mouse.move(mv.x + 20, mv.y + 12); await page.mouse.down();
  await page.mouse.move(body.x + 30, body.y + body.height - 4, { steps: 8 }); await page.mouse.up();
  ok(await page.locator(".script-root .blk .body .drop-list").first().locator(":scope > .blk").count() === 3, "block drops inside a repeat");
  const first = await page.locator(".script-root .blk").first().boundingBox();
  await page.mouse.move(first.x + 8, first.y + 8); await page.mouse.down();
  await page.mouse.move(40, 400, { steps: 6 }); await page.mouse.up();
  ok(await page.locator(".script-root .blk").count() === 0, "dragging a block out deletes it");

  console.log("Editor:");
  const rsTrack = tracks.findIndex((t) => t.lang === "rust");
  await page.evaluate((t) => { localStorage.clear(); CodeForge.openLesson(t, 0); }, rsTrack);
  await page.waitForTimeout(150);
  const ta = page.locator(".editor textarea");
  await ta.fill(""); await ta.focus(); await page.keyboard.type("fn main(");
  ok((await ta.inputValue()) === "fn main()", "brackets auto-close");
  await page.keyboard.type(") {"); await page.keyboard.press("Enter");
  ok((await ta.inputValue()) === "fn main() {\n    \n}", "Enter inside {} indents and closes");
  await page.keyboard.type('println!("hi");');
  ok((await ta.inputValue()).includes('println!("hi");\n}'), "typing over auto-closed quote/paren works");
  await page.keyboard.press("Control+/");
  ok((await ta.inputValue()).includes('    // println!("hi");'), "Ctrl+/ comments the line");
  await page.keyboard.press("Control+/");
  ok(!(await ta.inputValue()).includes("//"), "Ctrl+/ again uncomments");

  console.log("Running native code (mocked backend):");
  await ta.fill('fn main() {\n    let a = 1;\n    BROKEN\n}\n');
  await page.click("#runBtn"); await page.waitForTimeout(300);
  ok(await page.locator(".gutter .gl-err").count() === 1 && (await page.textContent(".gutter .gl-err")) === "3", "error line 3 is marked in the gutter");
  ok((await banner()).includes("line 3"), "failure banner points at the line");
  const inputLesson = await page.evaluate(() => { const ti = TRACKS.findIndex((t) => t.lang === "rust"); return [ti, TRACKS[ti].lessons.findIndex((l) => l.stdin)]; });
  await page.evaluate(([t, l]) => CodeForge.openLesson(t, l), inputLesson);
  await page.waitForTimeout(150);
  ok(await page.isVisible("#stdin"), "input box opens for lessons that read input");
  await page.fill("#stdin", "Rook\n9");
  await page.click("#runBtn"); await page.waitForTimeout(300);
  const lastRun = await page.evaluate(() => window.__calls.filter((c) => c[0] === "run_code").pop()[1]);
  ok(lastRun.stdin === "Rook\n9" && lastRun.lang === "rust", "input box text is sent to the program");
  await page.screenshot({ path: path.join(SHOTS, "rust-input.png") });

  console.log("App chrome:");
  ok(await page.isVisible("#updateLink") && (await page.textContent("#updateLink")).includes("9.9.9"), "update notice appears when a newer release exists");
  ok((await page.textContent("#versionText")).includes("0.2.0"), "status bar shows the app version");
  await page.click("#settingsBtn"); await page.waitForTimeout(250);
  ok((await page.textContent("#toolList")).includes("MSYS2 note"), "settings lists toolchains with install notes");
  await page.screenshot({ path: path.join(SHOTS, "settings.png") });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+=");
  ok((await page.evaluate(() => getComputedStyle(document.querySelector(".editor textarea")).fontSize)) === "14px", "Ctrl+= makes code bigger");
  await page.keyboard.press("Control+0");

  for (const [ti, li, name] of [[0, 4, "blocks"], [tracks.length - 1, 4, "project-game"]]) {
    await page.evaluate(([ti, li]) => CodeForge.openLesson(ti, li), [ti, li]);
    await setSolution(ti, li); await page.waitForTimeout(250);
    await page.click("#runBtn"); await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(SHOTS, name + ".png") });
  }

  ok(errors.length === 0, "no JavaScript errors" + (errors.length ? ": " + errors.join(" | ") : ""));
  await browser.close();
  console.log(failures ? `\n${failures} UI check(s) FAILED` : "\nAll UI checks passed");
  process.exit(failures ? 1 : 0);
})();
