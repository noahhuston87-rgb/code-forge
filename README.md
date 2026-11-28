<p align="center"><img src="app-icon.png" width="110" alt="CodeForge icon"></p>

<h1 align="center">CODE//FORGE</h1>
<p align="center"><b>Learn to code on Windows — from drag-and-drop blocks all the way up to Rust.</b><br>
A black-and-steel desktop app written in Rust (Tauri).</p>

---

## Download

Grab the latest **`CodeForge_x.x.x_x64-setup.exe`** from the [**Releases**](../../releases) page and run it.

> Windows might say *"Windows protected your PC"* because the app isn't code-signed. Click **More info → Run anyway**.

## What's inside

11 levels, easiest first — ending with real apps and games you build yourself. Each lesson explains one idea, gives you a task, and checks your answer when you press **Run** (`Ctrl+Enter`).

| Level | Track | Lessons | Runs |
|---|---|---|---|
| L0 | **Blocks** – drag & drop, draw with a turtle | 7 | inside the app |
| L1 | **HTML & CSS** – build web pages with live preview | 6 | inside the app |
| L2 | **JavaScript** (+ shopping-cart project) | 8 | inside the app |
| L3 | **Python** (+ unit converter & text adventure projects) | 9 | your PC or online |
| L4 | **Java** | 4 | your PC or online |
| L5 | **C#** | 4 | online (or your PC) |
| L6 | **Go** | 4 | your PC or online |
| L7 | **C** | 4 | your PC or online |
| L8 | **C++** | 4 | your PC or online |
| L9 | **Rust** – ownership, borrowing, structs, enums, Option/Result, iterators, traits… plus inventory tracker, dice battle game & word-counter tool projects | 17 | your PC or online |
| L10 | **Projects** – build real apps & games: counter, tip calculator, to-do list, Guess the Number, Rock Paper Scissors, bouncing-ball canvas game | 6 | inside the app (playable!) |

Also: XP and ranks (Scrap → Iron → Steel → Damascus → Titanium → Forgemaster), hints, show-solution, auto-saved code, and a **"As JavaScript"** panel that shows your block programs as real code.

## How code runs

You don't have to install anything. In **Settings → Run mode**:

- **Auto** (default): uses compilers already on your PC, and if a language isn't installed, runs it online.
- **Online only**: Rust goes to the official [Rust Playground](https://play.rust-lang.org); other languages go to [Compiler Explorer](https://godbolt.org).
- **Local only**: works offline. Settings shows which toolchains it found and links to install the rest (e.g. [rustup](https://rustup.rs)).

Blocks, HTML/CSS and JavaScript always run inside the app.

## Build it yourself

You need [Rust](https://rustup.rs), [Node.js](https://nodejs.org), and on Windows the WebView2 runtime (already on Windows 10/11).

```bash
npm install
npm run dev      # run in development
npm run build    # make the installer (src-tauri/target/release/bundle/)
```

Every push to `main` builds the Windows installer on GitHub Actions and publishes it to the Release for the current version. To ship a new version, bump `version` in `src-tauri/tauri.conf.json` and push.

## Project layout

```
src-tauri/src/main.rs     Tauri commands (run_code, detect_toolchains, open_link)
src-tauri/src/runner.rs   runs code with local compilers (timeouts, no console flashes)
src-tauri/src/online.rs   Rust Playground + Compiler Explorer runners
ui/index.html, style.css  the black & steel interface
ui/app.js                 lessons, editor, progress, XP
ui/blocks.js              block editor, interpreter and turtle
ui/lessons.js             the whole curriculum — add your own lessons here
tools/check-lessons.js    verifies every lesson's solution actually passes
```

### Adding a lesson

Add an object to a track in `ui/lessons.js`:

```js
{
  id: "rs-15", title: "Loops with labels",
  text: `Explanation, with \`code\` and ~~~ code blocks ~~~`,
  task: `What the learner must do`,
  hint: `A nudge`,
  starter: `fn main() {\n}\n`,
  solution: `fn main() {\n    println!("done");\n}\n`,
  expect: ["done"],          // or exact: "full output"
}
```

Then run `npm run check-lessons` to prove the solution passes.

## License

MIT
