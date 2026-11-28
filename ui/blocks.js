// CodeForge block editor: drag blocks into a script, run them, draw with a turtle.
// Pointer-based dragging (no HTML5 drag-and-drop) so it works the same in every webview.
(function () {
  const DEFS = {
    say:        { cat: "c-out", label: "say", args: [["text", "Hello!", "wide"]] },
    set:        { cat: "c-var", label: "set", args: [["var", "score"], ["to", "0"]], words: ["", "to"] },
    change:     { cat: "c-var", label: "change", args: [["var", "score"], ["by", "1"]], words: ["", "by"] },
    repeat:     { cat: "c-ctl", label: "repeat", args: [["times", "4"]], words: [""], tail: "times", body: true },
    if:         { cat: "c-ctl", label: "if", args: [["a", "score"], ["op", ">", ["=", "<", ">"]], ["b", "5"]], words: ["", "", ""], body: true },
    move:       { cat: "c-pen", label: "move", args: [["steps", "100"]], tail: "steps" },
    turn_right: { cat: "c-pen", label: "turn right ↻", args: [["deg", "90"]], tail: "°" },
    turn_left:  { cat: "c-pen", label: "turn left ↺", args: [["deg", "90"]], tail: "°" },
    pen_color:  { cat: "c-pen", label: "pen color", args: [["color", "steel", ["steel", "red", "orange", "yellow", "green", "blue", "purple", "black"]]] },
  };
  const PALETTE = [
    ["Output", ["say"]],
    ["Variables", ["set", "change"]],
    ["Control", ["repeat", "if"]],
    ["Turtle", ["move", "turn_right", "turn_left", "pen_color"]],
  ];
  const COLORS = { steel: "#5b6b7d", red: "#d64545", orange: "#e8862a", yellow: "#d9b520", green: "#2e9e5b", blue: "#2f6fd6", purple: "#8a4fd6", black: "#111111" };

  function newBlock(type) {
    const d = DEFS[type];
    const b = { type, args: {} };
    d.args.forEach(([k, v]) => (b.args[k] = v));
    if (d.body) b.body = [];
    return b;
  }

  // ---------------- editor ----------------
  class BlockEditor {
    constructor(host, opts) {
      this.host = host;
      this.onChange = opts.onChange || (() => {});
      this.script = [];
      host.innerHTML = `
        <div class="blocks">
          <div class="palette"></div>
          <div class="script"><div class="hat">▶ when Run is clicked</div><div class="script-root"></div><div class="trash-hint">drag a block back to the left to delete it</div></div>
          <div class="stage">
            <canvas width="320" height="260"></canvas>
            <div class="panel-head"><span class="rivet"></span>As JavaScript</div>
            <pre class="js-view"></pre>
          </div>
        </div>`;
      this.paletteEl = host.querySelector(".palette");
      this.scriptEl = host.querySelector(".script");
      this.rootEl = host.querySelector(".script-root");
      this.canvas = host.querySelector("canvas");
      this.jsView = host.querySelector(".js-view");
      this.buildPalette();
      this.render();
      this.turtle = new Turtle(this.canvas);
      this.turtle.reset();
    }

    buildPalette() {
      for (const [cat, types] of PALETTE) {
        const h = document.createElement("div");
        h.className = "pal-cat";
        h.textContent = cat;
        this.paletteEl.appendChild(h);
        for (const t of types) {
          const el = this.blockEl(newBlock(t), null, true);
          this.paletteEl.appendChild(el);
        }
      }
    }

    setScript(s) {
      this.script = JSON.parse(JSON.stringify(s || []));
      this.render();
    }
    getScript() { return JSON.parse(JSON.stringify(this.script)); }

    render() {
      this.rootEl.innerHTML = "";
      this.rootEl.appendChild(this.listEl(this.script, "root"));
      this.jsView.textContent = toJS(this.script) || "// drag blocks into the script";
      this.onChange();
    }

    listEl(list, path) {
      const wrap = document.createElement("div");
      wrap.className = "drop-list" + (list.length ? "" : " empty");
      wrap.dataset.path = path;
      list.forEach((b, i) => wrap.appendChild(this.blockEl(b, path + "." + i)));
      return wrap;
    }

    blockEl(b, path, inPalette) {
      const d = DEFS[b.type];
      const el = document.createElement("div");
      el.className = "blk " + d.cat;
      if (path) el.dataset.path = path;
      const row = document.createElement("div");
      row.className = "blk-row";
      const label = document.createElement("span");
      label.textContent = d.label;
      row.appendChild(label);
      d.args.forEach(([k, def, extra], idx) => {
        if (d.words && d.words[idx]) {
          const w = document.createElement("span");
          w.textContent = d.words[idx];
          row.appendChild(w);
        }
        let input;
        if (Array.isArray(extra)) {
          input = document.createElement("select");
          extra.forEach((o) => { const op = document.createElement("option"); op.value = op.textContent = o; input.appendChild(op); });
          input.value = b.args[k];
        } else {
          input = document.createElement("input");
          input.value = b.args[k];
          if (extra === "wide") input.className = "wide";
        }
        if (inPalette) input.tabIndex = -1;
        const commit = () => { b.args[k] = input.value; if (!inPalette) { this.jsView.textContent = toJS(this.script); this.onChange(); } };
        input.addEventListener("input", commit);
        input.addEventListener("change", commit);
        input.addEventListener("pointerdown", (e) => e.stopPropagation());
        row.appendChild(input);
      });
      if (d.tail) { const t = document.createElement("span"); t.textContent = d.tail; row.appendChild(t); }
      el.appendChild(row);
      if (d.body) {
        const body = document.createElement("div");
        body.className = "body";
        body.appendChild(inPalette ? document.createElement("div") : this.listEl(b.body, path + ".body"));
        el.appendChild(body);
        const foot = document.createElement("div");
        foot.className = "foot";
        el.appendChild(foot);
      }
      el.addEventListener("pointerdown", (e) => this.startDrag(e, el, b, path, inPalette));
      return el;
    }

    // --- model helpers ---
    listAt(path) {
      // "root" | "root.2.body" | "root.2.body.0.body"
      const parts = path.split(".");
      let list = this.script;
      for (let i = 1; i < parts.length; i += 2) list = list[+parts[i]][parts[i + 1]];
      return list;
    }
    splitPath(blockPath) {
      const i = blockPath.lastIndexOf(".");
      return [blockPath.slice(0, i), +blockPath.slice(i + 1)];
    }

    // --- dragging ---
    startDrag(e, el, block, path, inPalette) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const offX = e.clientX - rect.left, offY = e.clientY - rect.top;
      const ghost = el.cloneNode(true);
      ghost.classList.add("ghost");
      ghost.style.width = rect.width + "px";
      document.body.appendChild(ghost);
      if (!inPalette) el.style.display = "none";
      const marker = document.createElement("div");
      marker.className = "drop-marker";
      let target = null;

      const move = (ev) => {
        ghost.style.left = ev.clientX - offX + "px";
        ghost.style.top = ev.clientY - offY + "px";
        target = this.findDrop(ev.clientX, ev.clientY, path);
        marker.remove();
        if (target) {
          const kids = [...target.list.children].filter((c) => c.classList.contains("blk") && c.style.display !== "none");
          const before = kids[target.domIndex];
          target.list.insertBefore(marker, before || null);
        }
      };
      const up = () => {
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
        ghost.remove();
        marker.remove();
        let item = inPalette ? newBlock(block.type) : block;
        if (inPalette) Object.assign(item.args, block.args);
        if (!inPalette) {
          const [lp, idx] = this.splitPath(path);
          // Remove from old spot first. Target indices were computed with this block hidden, so they still line up.
          if (target) {
            const tList = this.listAt(target.path);
            this.listAt(lp).splice(idx, 1);
            tList.splice(target.index, 0, item);
          } else {
            this.listAt(lp).splice(idx, 1); // dropped outside: delete
          }
        } else if (target) {
          this.listAt(target.path).splice(target.index, 0, item);
        }
        this.render();
      };
      move(e);
      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", up);
    }

    findDrop(x, y, dragPath) {
      const sr = this.scriptEl.getBoundingClientRect();
      if (x < sr.left || x > sr.right || y < sr.top || y > sr.bottom) return null;
      // deepest drop-list whose box contains the point; fall back to root
      const lists = [...this.rootEl.querySelectorAll(".drop-list")].filter((l) => {
        if (dragPath && (l.dataset.path + ".").startsWith(dragPath + ".")) return false; // can't drop into itself
        const r = l.getBoundingClientRect();
        return x >= r.left - 4 && x <= r.right + 40 && y >= r.top - 6 && y <= r.bottom + 6;
      });
      let list = lists.length ? lists.sort((a, b) => b.dataset.path.length - a.dataset.path.length)[0] : this.rootEl.querySelector(".drop-list");
      if (!list) return null;
      const kids = [...list.children].filter((c) => c.classList.contains("blk") && c.style.display !== "none");
      let domIndex = kids.length;
      for (let i = 0; i < kids.length; i++) {
        const r = kids[i].getBoundingClientRect();
        if (y < r.top + Math.min(r.height / 2, 18)) { domIndex = i; break; }
      }
      // The dragged block is hidden and gets removed before inserting, so visible index == model index.
      return { list, path: list.dataset.path, domIndex, index: domIndex };
    }

    // --- running ---
    run() {
      const res = execute(this.script);
      this.turtle.play(res.ops);
      return res;
    }
  }

  // ---------------- interpreter ----------------
  function value(raw, vars) {
    const s = String(raw).trim();
    if (s in vars) return vars[s];
    if (s !== "" && !isNaN(Number(s))) return Number(s);
    return String(raw);
  }

  function execute(script) {
    const vars = {}, output = [], ops = [];
    let steps = 0, error = null;
    const t = { x: 0, y: 0, heading: 0, color: "steel" };
    const segs = [];
    function runList(list) {
      for (const b of list) {
        if (++steps > 20000) throw new Error("Too many steps — is a repeat block too big?");
        const a = b.args;
        switch (b.type) {
          case "say": output.push(String(value(a.text, vars))); break;
          case "set": vars[a.var.trim()] = value(a.to, vars); break;
          case "change": {
            const k = a.var.trim();
            vars[k] = Number(vars[k] || 0) + Number(value(a.by, vars));
            break;
          }
          case "repeat": {
            const n = Math.min(Number(value(a.times, vars)) || 0, 1000);
            for (let i = 0; i < n; i++) runList(b.body);
            break;
          }
          case "if": {
            const x = value(a.a, vars), y = value(a.b, vars);
            const ok = a.op === "=" ? x == y : a.op === "<" ? x < y : x > y;
            if (ok) runList(b.body);
            break;
          }
          case "move": {
            const d = Number(value(a.steps, vars)) || 0;
            const rad = (t.heading * Math.PI) / 180;
            const nx = t.x + Math.sin(rad) * d, ny = t.y - Math.cos(rad) * d;
            const seg = { x1: t.x, y1: t.y, x2: nx, y2: ny, color: t.color };
            segs.push(seg); ops.push({ seg });
            t.x = nx; t.y = ny;
            break;
          }
          case "turn_right": t.heading += Number(value(a.deg, vars)) || 0; ops.push({ turn: t.heading }); break;
          case "turn_left": t.heading -= Number(value(a.deg, vars)) || 0; ops.push({ turn: t.heading }); break;
          case "pen_color": t.color = a.color; break;
        }
      }
    }
    try { runList(script); } catch (e) { error = e.message; }
    return { output, vars, segments: segs, turtle: { ...t }, ops, error, blockCount: countBlocks(script), types: blockTypes(script) };
  }
  function countBlocks(list) { return list.reduce((n, b) => n + 1 + (b.body ? countBlocks(b.body) : 0), 0); }
  function blockTypes(list, set = new Set()) { list.forEach((b) => { set.add(b.type); if (b.body) blockTypes(b.body, set); }); return set; }

  // ---------------- turtle ----------------
  class Turtle {
    constructor(canvas) { this.c = canvas; this.ctx = canvas.getContext("2d"); this.anim = null; }
    reset() {
      cancelAnimationFrame(this.anim);
      const { ctx, c } = this;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#f4f6f8"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = "#e3e7eb"; ctx.lineWidth = 1;
      for (let i = 0; i <= c.width; i += 20) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, c.height); ctx.stroke(); }
      for (let i = 0; i <= c.height; i += 20) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(c.width, i); ctx.stroke(); }
      this.segsDrawn = [];
      this.drawTurtle(0, 0, 0);
    }
    drawScene(segs, tx, ty, th) {
      this.reset();
      const { ctx, c } = this;
      ctx.lineWidth = 3; ctx.lineCap = "round";
      for (const s of segs) {
        ctx.strokeStyle = COLORS[s.color] || "#5b6b7d";
        ctx.beginPath(); ctx.moveTo(c.width / 2 + s.x1, c.height / 2 + s.y1); ctx.lineTo(c.width / 2 + s.x2, c.height / 2 + s.y2); ctx.stroke();
      }
      this.drawTurtle(tx, ty, th);
    }
    drawTurtle(x, y, h) {
      const { ctx, c } = this;
      ctx.save();
      ctx.translate(c.width / 2 + x, c.height / 2 + y);
      ctx.rotate((h * Math.PI) / 180);
      ctx.fillStyle = "#1a1f25"; ctx.strokeStyle = "#9fb4c9"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    play(ops) {
      cancelAnimationFrame(this.anim);
      const segs = [];
      let i = 0, x = 0, y = 0, h = 0;
      const per = Math.max(1, Math.ceil(ops.length / 90)); // finish in ~1.5s
      const step = () => {
        for (let k = 0; k < per && i < ops.length; k++, i++) {
          const op = ops[i];
          if (op.seg) { segs.push(op.seg); x = op.seg.x2; y = op.seg.y2; }
          if (op.turn !== undefined) h = op.turn;
        }
        this.drawScene(segs, x, y, h);
        if (i < ops.length) this.anim = requestAnimationFrame(step);
      };
      step();
    }
  }

  // ---------------- blocks → JavaScript ----------------
  function jsVal(raw, declared) {
    const s = String(raw).trim();
    if (declared.has(s)) return s;
    if (s !== "" && !isNaN(Number(s))) return s;
    return JSON.stringify(String(raw));
  }
  function toJS(list, ind = "", declared = new Set()) {
    let out = "";
    for (const b of list) {
      const a = b.args;
      switch (b.type) {
        case "say": out += `${ind}console.log(${jsVal(a.text, declared)});\n`; break;
        case "set": {
          const k = a.var.trim();
          out += `${ind}${declared.has(k) ? "" : "let "}${k} = ${jsVal(a.to, declared)};\n`;
          declared.add(k);
          break;
        }
        case "change": out += `${ind}${a.var.trim()} += ${jsVal(a.by, declared)};\n`; break;
        case "repeat": out += `${ind}for (let i = 0; i < ${jsVal(a.times, declared)}; i++) {\n${toJS(b.body, ind + "  ", declared)}${ind}}\n`; break;
        case "if": out += `${ind}if (${jsVal(a.a, declared)} ${a.op === "=" ? "===" : a.op} ${jsVal(a.b, declared)}) {\n${toJS(b.body, ind + "  ", declared)}${ind}}\n`; break;
        case "move": out += `${ind}turtle.move(${jsVal(a.steps, declared)});\n`; break;
        case "turn_right": out += `${ind}turtle.right(${jsVal(a.deg, declared)});\n`; break;
        case "turn_left": out += `${ind}turtle.left(${jsVal(a.deg, declared)});\n`; break;
        case "pen_color": out += `${ind}turtle.color("${a.color}");\n`; break;
      }
    }
    return out;
  }

  window.Blocks = { BlockEditor, execute, toJS, newBlock };
})();
