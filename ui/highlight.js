// Tiny syntax highlighter: comments, strings, numbers, keywords, function calls.
(function () {
  const KW = {
    javascript: "let const var function return if else for while do break continue new class extends this true false null undefined of in typeof switch case default try catch throw async await import export",
    python: "def return if elif else for while in not and or is None True False class import from as with try except finally raise pass break continue lambda global print range len",
    java: "public private protected static final void class int double float long boolean char String new return if else for while do break continue true false null this import package extends implements interface var",
    csharp: "using namespace class static void public private protected int double float long bool char string var new return if else for foreach in while do break continue true false null this List Console",
    go: "package import func return if else for range var const type struct map chan go defer break continue true false nil int string float64 bool",
    c: "include define int float double char void return if else for while do break continue struct typedef sizeof unsigned long short const static printf",
    cpp: "include define int float double char void return if else for while do break continue struct class public private protected new delete const auto bool true false namespace using std string vector cout endl",
    rust: "fn let mut const static return if else match for while loop in break continue struct enum impl trait pub use mod as where ref self Self true false Some None Ok Err String Vec Option Result Box i32 i64 u32 u64 usize f64 f32 bool char str",
    html: "",
  };
  const sets = {};
  for (const k in KW) sets[k] = new Set(KW[k].split(/\s+/).filter(Boolean));

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  function lineComment(lang) {
    return lang === "python" ? "#[^\\n]*" : "\\/\\/[^\\n]*";
  }

  function highlight(code, lang) {
    if (lang === "html") return highlightHtml(code);
    const parts = [
      "(" + lineComment(lang) + "|\\/\\*[\\s\\S]*?\\*\\/" + (lang === "c" || lang === "cpp" ? "|#\\w+" : "") + ")",
      "(\"(?:\\\\.|[^\"\\\\\\n])*\"|" + (lang === "rust" ? "'(?:\\\\.|[^'\\\\\\n])'(?!\\w)" : "'(?:\\\\.|[^'\\\\\\n])*'") + "|`(?:\\\\.|[^`\\\\])*`)",
      "(\\b\\d+(?:\\.\\d+)?\\b)",
      "([A-Za-z_]\\w*!?)",
    ];
    const re = new RegExp(parts.join("|"), "g");
    const kw = sets[lang] || new Set();
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      last = re.lastIndex;
      const t = m[0];
      if (m[1]) {
        // in Rust/Python a lone ' is a char/lifetime, handled by string branch; # in Python is a comment
        out += `<span class="tok-com">${esc(t)}</span>`;
      } else if (m[2]) out += `<span class="tok-str">${esc(t)}</span>`;
      else if (m[3]) out += `<span class="tok-num">${t}</span>`;
      else if (m[4]) {
        if (t.endsWith("!")) out += `<span class="tok-mac">${esc(t)}</span>`;
        else if (kw.has(t)) out += `<span class="tok-kw">${t}</span>`;
        else if (code[re.lastIndex] === "(") out += `<span class="tok-fn">${t}</span>`;
        else out += t;
      }
    }
    out += esc(code.slice(last));
    return out + "\n";
  }

  function highlightHtml(code) {
    const re = /(<!--[\s\S]*?-->)|(<\/?[a-zA-Z][\w-]*)|("[^"]*"|'[^']*')|(\/?>)/g;
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      last = re.lastIndex;
      if (m[1]) out += `<span class="tok-com">${esc(m[1])}</span>`;
      else if (m[2]) out += `<span class="tok-tag">${esc(m[2])}</span>`;
      else if (m[3]) out += `<span class="tok-str">${esc(m[3])}</span>`;
      else out += `<span class="tok-tag">${esc(m[4])}</span>`;
    }
    return out + esc(code.slice(last)) + "\n";
  }

  window.Highlight = { highlight, esc };
})();
