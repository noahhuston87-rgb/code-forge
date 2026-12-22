// CodeForge — app shell: tracks, lessons, code editor, running, progress.
(function () {
  const $ = (s) => document.querySelector(s);
  const TRACKS = window.TRACKS;
  const invoke = window.__TAURI__ && window.__TAURI__.core ? window.__TAURI__.core.invoke : null;

  // ---------- persistent state ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem("cf." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("cf." + k, JSON.stringify(v)); } catch {} },
  };
  let progress = store.get("progress", {});
  let mode = store.get("mode", "auto");
  let cur = store.get("cur", { t: 0, l: 0 });
  if (!TRACKS[cur.t] || !TRACKS[cur.t].lessons[cur.l]) cur = { t: 0, l: 0 };
  let openTracks = new Set(store.get("open", [cur.t]));

  const RANKS = [[0, "Scrap"], [100, "Iron"], [280, "Steel"], [550, "Damascus"], [900, "Titanium"], [1300, "Forgemaster"]];
  const xpFor = (ti) => 10 + 2 * ti;
  function totalXP() {
    let xp = 0;
    TRACKS.forEach((t, ti) => t.lessons.forEach((l) => { if (progress[l.id]) xp += xpFor(ti); }));
    return xp;
  }
  function renderRank() {
    const xp = totalXP();
    let i = 0;
    while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
    const lo = RANKS[i][0], hi = RANKS[i + 1] ? RANKS[i + 1][0] : lo;
    $("#rankName").textContent = RANKS[i][1];
    $("#xpFill").style.width = (hi > lo ? ((xp - lo) / (hi - lo)) * 100 : 100) + "%";
    $("#xpText").textContent = RANKS[i + 1] ? `${xp} / ${hi} XP` : `${xp} XP · MAX`;
  }

  // ---------- mini markdown ----------
  function md(src) {
    const esc = window.Highlight.esc;
    const blocks = src.trim().split(/```|~~~/);
    return blocks.map((chunk, i) => {
      if (i % 2) {
        const nl = chunk.indexOf("\n");
        return `<pre><code>${esc(chunk.slice(nl + 1).replace(/\n$/, ""))}</code></pre>`;
      }
      const inline = (t) => esc(t)
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*\s][^*]*)\*/g, "<em>$1</em>");
      return chunk.trim().split(/\n\s*\n/).filter(Boolean).map((p) => {
        const lines = p.trim().split("\n");
        if (lines.every((x) => /^\s*- /.test(x))) return "<ul>" + lines.map((x) => "<li>" + inline(x.replace(/^\s*- /, "")) + "</li>").join("") + "</ul>";
        return "<p>" + lines.map(inline).join("<br>") + "</p>";
      }).join("");
    }).join("");
  }

  // ---------- code editor ----------
  class CodeEditor {
    constructor(host) {
      host.innerHTML = `<div class="editor"><div class="gutter"></div><pre><code></code></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div>`;
      this.root = host.firstChild;
      this.ta = host.querySelector("textarea");
      this.pre = host.querySelector("pre");
      this.code = host.querySelector("code");
      this.gutter = host.querySelector(".gutter");
      this.lang = "rust";
      this.onChange = () => {};
      this.ta.addEventListener("input", () => { this.paint(); this.onChange(); });
      this.ta.addEventListener("scroll", () => this.sync());
      this.ta.addEventListener("keydown", (e) => this.keys(e));
      this.errors = new Set();
    }
    /** Mark lines (1-based) that the compiler complained about. */
    setErrors(lines) { this.errors = new Set(lines); this.paintGutter(); }
    get value() { return this.ta.value; }
    set value(v) { this.ta.value = v; this.paint(); this.ta.scrollTop = 0; }
    paint() {
      this.code.innerHTML = window.Highlight.highlight(this.ta.value, this.lang);
      this.paintGutter();
      this.sync();
    }
    paintGutter() {
      const n = this.ta.value.split("\n").length;
      let g = "";
      for (let i = 1; i <= n; i++) g += this.errors.has(i) ? `<span class="gl-err" title="error here">${i}</span>\n` : i + "\n";
      this.gutter.innerHTML = g;
    }
    lineComment() { return this.lang === "python" ? "# " : this.lang === "html" ? null : "// "; }
    sync() { this.pre.scrollTop = this.ta.scrollTop; this.pre.scrollLeft = this.ta.scrollLeft; this.gutter.scrollTop = this.ta.scrollTop; }
    insert(text) {
      const ta = this.ta;
      ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end");
      this.paint(); this.onChange();
    }
    keys(e) {
      const ta = this.ta;
      const PAIRS = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "`": "`" };
      const s0 = ta.selectionStart, e0 = ta.selectionEnd;
      const next = ta.value[s0];
      if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        // Toggle line comments on the current line or selection.
        e.preventDefault();
        const c = this.lineComment();
        if (!c) return;
        const start = ta.value.lastIndexOf("\n", s0 - 1) + 1;
        const end = ta.value.indexOf("\n", e0 > s0 && ta.value[e0 - 1] === "\n" ? e0 - 1 : e0);
        const stop = end === -1 ? ta.value.length : end;
        const lines = ta.value.slice(start, stop).split("\n");
        const bare = c.trim();
        const allCommented = lines.filter((l) => l.trim()).every((l) => l.trim().startsWith(bare));
        const outLines = lines.map((l) => {
          if (!l.trim()) return l;
          if (allCommented) return l.replace(new RegExp("^(\\s*)" + bare.replace(/[/]/g, "\\/") + " ?"), "$1");
          const ind = l.match(/^\s*/)[0];
          return ind + c + l.slice(ind.length);
        });
        ta.setRangeText(outLines.join("\n"), start, stop, "select");
        this.paint(); this.onChange();
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        // Typing a closing char that's already there: just step over it.
        if (s0 === e0 && [")", "]", "}", '"', "'", "`"].includes(e.key) && next === e.key) {
          e.preventDefault(); ta.selectionStart = ta.selectionEnd = s0 + 1; return;
        }
        // Auto-close brackets and quotes (quotes only when not touching a word, so "don't" still works).
        if (PAIRS[e.key]) {
          const prev = ta.value[s0 - 1] || "";
          const isQuote = e.key === '"' || e.key === "'" || e.key === "`";
          const okQuote = !isQuote || (!/\w/.test(prev) && (!next || /[\s)\]};,]/.test(next)));
          const okBracket = isQuote || !next || /[\s)\]};,]/.test(next);
          if (s0 !== e0 || (okQuote && okBracket)) {
            e.preventDefault();
            const sel = ta.value.slice(s0, e0);
            ta.setRangeText(e.key + sel + PAIRS[e.key], s0, e0, "end");
            ta.selectionStart = s0 + 1; ta.selectionEnd = s0 + 1 + sel.length;
            this.paint(); this.onChange();
            return;
          }
        }
        // Backspace between an empty pair deletes both halves.
        if (e.key === "Backspace" && s0 === e0 && PAIRS[ta.value[s0 - 1]] && PAIRS[ta.value[s0 - 1]] === next) {
          e.preventDefault();
          ta.setRangeText("", s0 - 1, s0 + 1, "end");
          this.paint(); this.onChange();
          return;
        }
      }
      if (e.key === "Tab") {
        e.preventDefault();
        const s = ta.selectionStart, en = ta.selectionEnd;
        if (s === en && !e.shiftKey) return this.insert("    ");
        // indent / outdent selected lines
        const start = ta.value.lastIndexOf("\n", s - 1) + 1;
        const block = ta.value.slice(start, en);
        const out = e.shiftKey ? block.replace(/^ {1,4}/gm, "") : block.replace(/^/gm, "    ");
        ta.setRangeText(out, start, en, "select");
        this.paint(); this.onChange();
      } else if (e.key === "Enter" && !e.ctrlKey) {
        e.preventDefault();
        const s = ta.selectionStart;
        const lineStart = ta.value.lastIndexOf("\n", s - 1) + 1;
        const line = ta.value.slice(lineStart, s);
        let indent = line.match(/^\s*/)[0];
        const opens = /[{\[(:]\s*$/.test(line);
        const closer = ta.value[s];
        if (opens && /[}\])]/.test(closer || "")) {
          // Enter between {} puts the cursor on an indented middle line.
          this.insert("\n" + indent + "    " + "\n" + indent);
          ta.selectionStart = ta.selectionEnd = s + 1 + indent.length + 4;
          return;
        }
        if (opens) indent += "    ";
        this.insert("\n" + indent);
      } else if (e.key === "}" ) {
        const s = ta.selectionStart;
        const lineStart = ta.value.lastIndexOf("\n", s - 1) + 1;
        const before = ta.value.slice(lineStart, s);
        if (/^\s{4,}$/.test(before)) { ta.setRangeText(before.slice(4), lineStart, s, "end"); }
      }
    }
  }

  // ---------- runners ----------
  function runJS(code, stdin = "", timeout = 4000) {
    return new Promise((resolve) => {
      const src = `
        const out = [];
        let __input = [];
        prompt = (q) => { if (q) out.push({ k: "o", t: String(q) }); return __input.length ? __input.shift() : null; };
        const fmt = (v) => typeof v === "string" ? v : (() => { try { return JSON.stringify(v); } catch { return String(v); } })();
        console.log = (...a) => out.push({ k: "o", t: a.map(fmt).join(" ") });
        console.error = console.warn = (...a) => out.push({ k: "e", t: a.map(fmt).join(" ") });
        onmessage = (e) => {
          __input = e.data.stdin ? e.data.stdin.split(String.fromCharCode(10)).map((x) => x.split(String.fromCharCode(13)).join("")) : [];
          try { (new Function(e.data.code))(); postMessage({ out }); }
          catch (err) { out.push({ k: "e", t: String(err && err.name ? err.name + ": " + err.message : err) }); postMessage({ out }); }
        };`;
      const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      const w = new Worker(url);
      const timer = setTimeout(() => { w.terminate(); resolve({ stdout: "", stderr: "Stopped: your code ran longer than 4 seconds (infinite loop?)", timed_out: true, via: "built-in JavaScript" }); }, timeout);
      w.onmessage = (e) => {
        clearTimeout(timer); w.terminate(); URL.revokeObjectURL(url);
        const o = e.data.out;
        resolve({ stdout: o.filter((x) => x.k === "o").map((x) => x.t).join("\n"), stderr: o.filter((x) => x.k === "e").map((x) => x.t).join("\n"), via: "built-in JavaScript" });
      };
      w.postMessage({ code, stdin });
    });
  }

  async function runNative(lang, code, stdin) {
    if (!invoke) {
      return { stdout: "", stderr: "Running " + lang + " needs the CodeForge desktop app (this looks like a plain browser).", via: "", exit_code: 1 };
    }
    try {
      return await invoke("run_code", { lang, code, mode, stdin });
    } catch (e) {
      return { stdout: "", stderr: String(e), via: "", exit_code: 1 };
    }
  }

  /** Line numbers mentioned in compiler/runtime errors, for the gutter markers. */
  function errorLines(lang, text) {
    const pats = {
      rust: /-->\s*\S*?main\.rs:(\d+):\d+/g,
      python: /File "[^"]*main\.py", line (\d+)/g,
      java: /Main\.java:(\d+)/g,
      go: /main\.go:(\d+):\d+/g,
      c: /main\.c:(\d+):\d+/g,
      cpp: /main\.cpp:(\d+):\d+/g,
      csharp: /\((\d+),\d+\): error/g,
      javascript: /<anonymous>:(\d+):\d+/g,
    };
    const re = pats[lang];
    const lines = new Set();
    if (!re || !text) return [];
    let m;
    while ((m = re.exec(text))) {
      // JS's new Function() adds 2 wrapper lines before the learner's code.
      lines.add(lang === "javascript" ? +m[1] - 2 : +m[1]);
    }
    // Compiler Explorer compiles from <source>, e.g. <source>:3:5
    if (lang !== "javascript" && lang !== "python") {
      const ce = /<source>:(\d+)(?::\d+)?/g;
      while ((m = ce.exec(text))) lines.add(+m[1]);
    }
    return [...lines].filter((n) => n > 0);
  }

  // ---------- UI state ----------
  let editor = null, blockEd = null, previewFrame = null;
  const work = $("#work"), workArea = $("#workArea"), out = $("#out"), banner = $("#banner");
  const track = () => TRACKS[cur.t];
  const lesson = () => track().lessons[cur.l];
  const codeKey = (l) => "code." + l.id;
  const inputKey = (l) => "stdin." + l.id;
  const stdinBox = $("#stdin"), inputWrap = $("#inputWrap"), inputBtn = $("#inputBtn");
  function showInput(show) {
    inputWrap.classList.toggle("show", show);
    inputBtn.classList.toggle("on", show);
  }
  inputBtn.onclick = () => { showInput(!inputWrap.classList.contains("show")); if (inputWrap.classList.contains("show")) stdinBox.focus(); };
  stdinBox.addEventListener("input", () => store.set(inputKey(lesson()), stdinBox.value));

  function renderTracks() {
    const host = $("#tracks");
    host.innerHTML = "";
    TRACKS.forEach((t, ti) => {
      const done = t.lessons.filter((l) => progress[l.id]).length;
      const el = document.createElement("div");
      el.className = "track" + (openTracks.has(ti) ? " open" : "");
      el.innerHTML = `<div class="track-head"><div class="lvl">L${ti}</div><div><div class="track-title">${t.name}</div><div class="track-sub">${t.sub}</div></div><div class="track-prog">${done}/${t.lessons.length}</div></div><div class="lessons"></div>`;
      el.querySelector(".track-head").onclick = () => {
        openTracks.has(ti) ? openTracks.delete(ti) : openTracks.add(ti);
        store.set("open", [...openTracks]);
        renderTracks();
      };
      const ls = el.querySelector(".lessons");
      t.lessons.forEach((l, li) => {
        const it = document.createElement("div");
        it.className = "lesson-item" + (progress[l.id] ? " done" : "") + (ti === cur.t && li === cur.l ? " active" : "");
        it.innerHTML = `<span class="dot"></span><span>${li + 1}. ${l.title}</span>`;
        it.onclick = () => openLesson(ti, li);
        ls.appendChild(it);
      });
      host.appendChild(el);
    });
  }

  function setStatus(text, busy) {
    $("#statusText").textContent = text;
    $("#led").classList.toggle("busy", !!busy);
  }

  function clearOutput() { out.innerHTML = ""; banner.className = "result-banner"; banner.textContent = ""; $("#via").textContent = ""; }
  function print(text, cls) {
    const span = document.createElement("span");
    if (cls) span.className = cls;
    span.textContent = text.endsWith("\n") ? text : text + "\n";
    out.appendChild(span);
    out.scrollTop = out.scrollHeight;
  }

  function openLesson(ti, li) {
    saveCode();
    cur = { t: ti, l: li };
    store.set("cur", cur);
    openTracks.add(ti);
    const t = track(), l = lesson();
    $("#lessonBody").innerHTML =
      `<div class="crumb">Level ${ti} · ${t.name} · Lesson ${li + 1}</div><h1>${l.title}</h1>${md(l.text)}` +
      `<div class="task"><div class="task-label">◆ Your task</div>${md(l.task)}</div>` +
      `<div class="hint" id="hint">💡 ${md(l.hint || "Look closely at the example above.")}</div>`;
    $("#lessonCount").textContent = `${li + 1} / ${t.lessons.length}`;
    $("#langTag").textContent = t.file;
    $("#nextBtn").textContent = li + 1 < t.lessons.length ? "Next ▸" : ti + 1 < TRACKS.length ? "Next level ▸" : "Done";
    $("#nextBtn").classList.remove("glow");
    const codeTrack = t.kind === "code";
    inputBtn.style.display = codeTrack ? "" : "none";
    stdinBox.value = store.get(inputKey(l), l.stdin || "");
    showInput(codeTrack && (!!l.stdin || !!stdinBox.value));
    buildWorkspace(t, l);
    clearOutput();
    print(t.kind === "blocks" ? "Drag blocks into the script, then press Run." : "Press Run (Ctrl+Enter) to try your code.", "sys");
    renderTracks();
  }

  function buildWorkspace(t, l) {
    work.classList.toggle("html-mode", t.kind === "html");
    $("#outLabel").textContent = t.kind === "html" ? (t.scripts ? "Your app — click around!" : "Preview") : "Output";
    editor = blockEd = null;
    const cw = $("#consoleWrap");
    cw.querySelectorAll("iframe").forEach((f) => f.remove());
    out.style.display = "";
    if (t.kind === "blocks") {
      blockEd = new window.Blocks.BlockEditor(workArea, { onChange: () => store.set(codeKey(l), blockEd ? blockEd.getScript() : []) });
      blockEd.setScript(store.get(codeKey(l), l.starter || []));
    } else {
      editor = new CodeEditor(workArea);
      editor.lang = t.lang;
      editor.value = store.get(codeKey(l), l.starter);
      editor.onChange = debounce(saveCode, 400);
      if (t.kind === "html") {
        previewFrame = document.createElement("iframe");
        previewFrame.className = "preview";
        previewFrame.setAttribute("sandbox", t.scripts ? "allow-scripts allow-same-origin allow-forms" : "allow-same-origin");
        out.style.display = "none";
        cw.insertBefore(previewFrame, banner);
        editor.onChange = debounce(() => { saveCode(); renderPreview(); }, 300);
        renderPreview();
      }
    }
  }

  function renderPreview() {
    if (!previewFrame || !editor) return Promise.resolve();
    return new Promise((res) => {
      previewFrame.onload = () => res();
      previewFrame.srcdoc = editor.value;
    });
  }

  function saveCode() {
    const l = lesson();
    if (editor) store.set(codeKey(l), editor.value);
    if (blockEd) store.set(codeKey(l), blockEd.getScript());
  }
  function debounce(fn, ms) { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; }

  // ---------- checking ----------
  function checkOutput(l, stdout) {
    const got = stdout.replace(/\r\n/g, "\n");
    if (l.exact !== undefined) {
      const norm = (s) => s.trim().split("\n").map((x) => x.trimEnd()).join("\n");
      if (norm(got) === norm(l.exact)) return true;
      return "Expected output:\n" + l.exact.trim();
    }
    for (const e of l.expect || []) {
      if (!got.includes(e)) return `Your output should include: "${e}"`;
    }
    if (l.mustUse) {
      for (const m of l.mustUse) {
        const re = m instanceof RegExp ? m : new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        if (!re.test(editor.value)) return `Try using ${m instanceof RegExp ? m.source.replace(/\\/g, "") : m} in your code.`;
      }
    }
    return true;
  }

  function pass() {
    const l = lesson();
    const first = !progress[l.id];
    progress[l.id] = true;
    store.set("progress", progress);
    banner.className = "result-banner pass";
    banner.textContent = first ? `✔ LESSON COMPLETE  +${xpFor(cur.t)} XP` : "✔ PASSED";
    $("#nextBtn").classList.add("glow");
    if (first) toast(`+${xpFor(cur.t)} XP`);
    renderRank();
    renderTracks();
  }
  function fail(msg) {
    banner.className = "result-banner fail";
    banner.textContent = "✖ NOT YET — " + msg.split("\n")[0];
    if (msg.includes("\n")) print(msg, "sys");
  }

  let running = false;
  async function run() {
    if (running) return;
    running = true;
    $("#runBtn").disabled = true;
    const t = track(), l = lesson();
    clearOutput();
    setStatus("Running…", true);
    try {
      if (t.kind === "blocks") {
        const res = blockEd.run();
        res.output.forEach((line) => print(line));
        if (res.error) print(res.error, "err");
        if (!res.output.length && !res.segments.length) print("(nothing happened — add some blocks under “when Run is clicked”)", "sys");
        const r = l.check(res);
        r === true ? pass() : fail(r);
      } else if (t.kind === "html") {
        await renderPreview();
        if (t.scripts) await new Promise((res) => setTimeout(res, 120)); // let the page's script start
        const doc = previewFrame.contentDocument, win = previewFrame.contentWindow;
        let r;
        try { r = await l.check(doc, win); } catch (e) { r = "Check failed: " + e.message; }
        if (t.scripts) renderPreview(); // reset the app after the automatic test clicks
        r === true ? pass() : fail(r);
      } else {
        saveCode();
        editor.setErrors([]);
        const stdin = inputWrap.classList.contains("show") ? stdinBox.value : "";
        if (t.lang !== "javascript") print(mode === "online" ? "Compiling & running online…" : "Compiling & running…", "sys");
        const t0 = performance.now();
        const res = t.lang === "javascript" ? await runJS(editor.value, stdin) : await runNative(t.lang, editor.value, stdin);
        if (t.lang !== "javascript") out.innerHTML = "";
        const secs = ((performance.now() - t0) / 1000).toFixed(1);
        $("#via").textContent = res.via ? `${res.via} · ${secs}s` : "";
        const bad = errorLines(t.lang, res.stderr || "");
        editor.setErrors(bad);
        if (res.stdout) print(res.stdout);
        if (res.stderr && res.stderr.trim()) print(res.stderr, res.exit_code === 0 ? "sys" : "err");
        if (res.timed_out) print("⏱ Timed out.", "err");
        if (!res.stdout && !(res.stderr || "").trim()) print("(no output)", "sys");
        const failed = res.timed_out || (res.exit_code !== undefined && res.exit_code !== null && res.exit_code !== 0);
        if (failed && !res.stdout) fail(bad.length ? `there's an error on line ${bad[0]} — read the red message above.` : "your program didn't run successfully — read the red error above.");
        else { const r = checkOutput(l, res.stdout || ""); r === true ? pass() : fail(r); }
      }
    } catch (e) {
      print(String(e), "err");
      fail("something went wrong running your code.");
    } finally {
      running = false;
      $("#runBtn").disabled = false;
      setStatus("Ready");
    }
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 1600);
  }

  // ---------- buttons ----------
  $("#runBtn").onclick = run;
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); run(); }
    if (e.key === "Escape") $("#settings").classList.remove("show");
    if ((e.ctrlKey || e.metaKey) && (e.key === "=" || e.key === "+" || e.key === "-" || e.key === "0")) {
      e.preventDefault();
      zoom = e.key === "0" ? 13 : Math.max(10, Math.min(22, zoom + (e.key === "-" ? -1 : 1)));
      applyZoom();
    }
  });
  let zoom = store.get("zoom", 13);
  function applyZoom() {
    document.documentElement.style.setProperty("--code-size", zoom + "px");
    document.documentElement.style.setProperty("--code-line", Math.round(zoom * 1.55) + "px");
    store.set("zoom", zoom);
  }
  applyZoom();
  $("#hintBtn").onclick = () => $("#hint") && $("#hint").classList.toggle("show");
  $("#resetBtn").onclick = () => {
    const l = lesson();
    if (!confirmInline("#resetBtn")) return;
    if (editor) { editor.value = l.starter; saveCode(); if (previewFrame) renderPreview(); }
    if (blockEd) { blockEd.setScript(l.starter || []); }
    clearOutput();
  };
  $("#solutionBtn").onclick = () => {
    const l = lesson();
    if (!confirmInline("#solutionBtn")) return;
    if (editor) { editor.value = l.solution; saveCode(); if (previewFrame) renderPreview(); }
    if (blockEd) blockEd.setScript(l.solution);
    print("Solution loaded. Read it line by line, then press Run.", "sys");
  };
  $("#nextBtn").onclick = () => {
    if (cur.l + 1 < track().lessons.length) openLesson(cur.t, cur.l + 1);
    else if (cur.t + 1 < TRACKS.length) openLesson(cur.t + 1, 0);
  };
  // Two-click confirm without browser dialogs.
  function confirmInline(sel) {
    const b = $(sel);
    if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; return true; }
    b.dataset.label = b.textContent;
    b.dataset.armed = "1";
    b.textContent = "Sure? click again";
    setTimeout(() => { if (b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; } }, 2500);
    return false;
  }

  // splitter
  (() => {
    const split = $("#split");
    split.addEventListener("pointerdown", (e) => {
      const startY = e.clientY;
      const rows = getComputedStyle(work).gridTemplateRows.split(" ");
      const startH = parseFloat(rows[3]);
      const mv = (ev) => {
        const h = Math.max(90, Math.min(window.innerHeight - 260, startH - (ev.clientY - startY)));
        work.style.gridTemplateRows = `34px 1fr 6px ${h}px`;
      };
      const up = () => { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); };
      document.addEventListener("pointermove", mv);
      document.addEventListener("pointerup", up);
    });
  })();

  // settings
  function renderMode() {
    document.querySelectorAll('input[name="mode"]').forEach((r) => (r.checked = r.value === mode));
    $("#modeText").textContent = "Run mode: " + { auto: "Auto", online: "Online", local: "Local" }[mode];
  }
  document.querySelectorAll('input[name="mode"]').forEach((r) =>
    r.addEventListener("change", () => { mode = r.value; store.set("mode", mode); renderMode(); }));
  $("#settingsBtn").onclick = async () => {
    $("#settings").classList.add("show");
    const list = $("#toolList");
    if (!invoke) { list.innerHTML = `<span class="sys">Toolchain scan is available in the desktop app.</span>`; return; }
    list.innerHTML = `<span class="sys">Scanning…</span>`;
    const tools = await invoke("detect_toolchains");
    list.innerHTML = "";
    tools.forEach((t) => {
      const row = document.createElement("div");
      row.className = "tool-row";
      row.innerHTML = `<span>${t.name}${!t.found && t.note ? `<small class="tool-note">${t.note}</small>` : ""}</span><span class="st ${t.found ? "ok" : ""}">${t.found ? "✔ installed (" + t.found + ")" : "not found · "}</span>`;
      if (!t.found) {
        const a = document.createElement("a");
        a.textContent = "get it";
        a.onclick = () => invoke("open_link", { url: t.install_url });
        row.querySelector(".st").appendChild(a);
      }
      list.appendChild(row);
    });
    const note = document.createElement("div");
    note.className = "sys";
    note.style.marginTop = "8px";
    note.textContent = "Not installed? No problem — Auto mode runs it online. C# always runs online. JavaScript, HTML and Blocks always run inside the app.";
    list.appendChild(note);
  };
  $("#closeSettings").onclick = () => $("#settings").classList.remove("show");
  $("#settings").addEventListener("click", (e) => { if (e.target.id === "settings") $("#settings").classList.remove("show"); });
  $("#resetProgress").onclick = () => {
    if (!confirmInline("#resetProgress")) return;
    progress = {};
    store.set("progress", progress);
    renderRank(); renderTracks();
    toast("Progress reset");
  };

  renderMode();
  renderRank();
  openLesson(cur.t, cur.l);
  window.CodeForge = { run, openLesson, runJS, errorLines };

  if (invoke) {
    invoke("app_version").then((v) => ($("#versionText").textContent = "CodeForge v" + v)).catch(() => {});
    invoke("smoke_config").then((p) => (p ? smokeTest() : checkForUpdate())).catch(() => {});
  }

  async function checkForUpdate() {
    try {
      const u = await invoke("check_update");
      if (!u) return;
      const link = $("#updateLink");
      link.textContent = `⬆ Update available: v${u.version}`;
      link.style.display = "";
      link.onclick = () => invoke("open_link", { url: u.url });
    } catch {}
  }

  // CI self-test: exercises the real Rust backend and every track's UI, then reports and quits.
  async function smokeTest() {
    const report = { ok: false, steps: [], errors: [] };
    const step = (name, ok, detail) => report.steps.push({ name, ok: !!ok, detail: String(detail ?? "").slice(0, 300) });
    window.addEventListener("error", (e) => report.errors.push(String(e.message)));
    try {
      const tools = await invoke("detect_toolchains");
      step("detect_toolchains", Array.isArray(tools) && tools.length > 0, tools.map((t) => t.lang + "=" + (t.found || "-")).join(" "));
      const r1 = await invoke("run_code", { lang: "rust", code: 'fn main(){ let mut s = String::new(); std::io::stdin().read_line(&mut s).unwrap(); println!("smoke {}", s.trim()); }', mode: "local", stdin: "ok" });
      step("rust local + stdin", r1.stdout.includes("smoke ok"), r1.stdout + r1.stderr);
      const r2 = await invoke("run_code", { lang: "python", code: "print('py', input())", mode: "local", stdin: "ok" });
      step("python local + stdin", r2.stdout.includes("py ok"), r2.stdout + r2.stderr);
      const r3 = await invoke("run_code", { lang: "rust", code: "fn main(){ loop {} }", mode: "local", stdin: "" });
      step("timeout kills runaway program", r3.timed_out, JSON.stringify(r3).slice(0, 200));
      const j = await runJS('console.log(prompt("name?") + "!")', "Rook");
      step("javascript worker + prompt", j.stdout.includes("Rook!"), j.stdout + j.stderr);
      for (let ti = 0; ti < TRACKS.length; ti++) { openLesson(ti, 0); }
      step("every track opens", document.querySelector("#lessonBody h1") !== null, TRACKS.length + " tracks");
      openLesson(0, 0);
      const b = window.Blocks.execute(TRACKS[0].lessons[3].solution);
      step("blocks interpreter", b.segments.length === 4, b.segments.length);
      const u = await invoke("check_update");
      step("update check returns", true, JSON.stringify(u));
      report.ok = report.steps.every((s) => s.ok) && report.errors.length === 0;
    } catch (e) {
      report.errors.push(String(e));
    }
    await invoke("smoke_report", { report: JSON.stringify(report, null, 2) });
  }
})();
