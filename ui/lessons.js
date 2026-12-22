// CodeForge curriculum. Levels go from easiest (Blocks) to hardest (Rust).
// Each lesson: id, title, text, task, hint, starter, solution, and a check:
//   expect: [...]  -> every string must appear in the program output
//   exact: "..."   -> output must match exactly (ignoring trailing spaces)
//   mustUse: [...] -> code must contain these (strings or regexes)
//   check(res)     -> custom check for Blocks / HTML lessons; return true or a message
(function () {
  const B = (type, args, body) => (body || type === "repeat" || type === "if" ? { type, args, body: body || [] } : { type, args });
  const atStart = (r) => Math.abs(r.turtle.x) < 1 && Math.abs(r.turtle.y) < 1;
  const css = (doc, sel, prop) => { const el = doc.querySelector(sel); return el ? doc.defaultView.getComputedStyle(el)[prop] : null; };

  const TRACKS = [
    // ───────────────────────────── LEVEL 0 · BLOCKS ─────────────────────────────
    {
      name: "Blocks", sub: "Drag & drop · no typing", kind: "blocks", lang: "blocks", file: "blocks",
      lessons: [
        {
          id: "bk-1", title: "Say hello",
          text: `Every program is a list of **instructions** the computer follows from top to bottom.

On the left are blocks. Drag a block into the script under **▶ when Run is clicked**, then press **Run**.`,
          task: `Make the computer say \`Hello, world!\` — drag a **say** block into the script and type the message.`,
          hint: `Drag the grey-blue **say** block under the "when Run is clicked" cap, click its text box, and type Hello, world!`,
          starter: [],
          solution: [B("say", { text: "Hello, world!" })],
          check: (r) => r.output.some((l) => l.trim().toLowerCase() === "hello, world!") || 'Say exactly "Hello, world!"',
        },
        {
          id: "bk-2", title: "Variables are boxes",
          text: `A **variable** is a labelled box that holds a value. \`set score to 10\` puts 10 in the box called *score*.

\`change score by 5\` adds 5 to whatever is already inside. If you type a variable's name into a **say** block, it says what's in the box.

Watch the **As JavaScript** panel on the right: it shows the same program written as real code. That's where you're heading.`,
          task: `Set \`score\` to 10, change it by 5, then **say** \`score\`. The computer should say **15**.`,
          hint: `Three blocks: set score to 10 → change score by 5 → say score`,
          starter: [B("set", { var: "score", to: "10" })],
          solution: [B("set", { var: "score", to: "10" }), B("change", { var: "score", by: "5" }), B("say", { text: "score" })],
          check: (r) => !r.types.has("change") ? "Use a change block" : r.output.includes("15") || "The computer should say 15",
        },
        {
          id: "bk-3", title: "Repeat yourself",
          text: `Programmers hate doing the same thing twice. A **repeat** block runs everything inside it again and again.

Drop blocks *inside* the repeat's mouth to loop them. In real code this is called a **loop**.`,
          task: `Use one **repeat** block to say \`Forge!\` exactly **3** times.`,
          hint: `Put a say block *inside* a repeat block and set it to 3 times.`,
          starter: [],
          solution: [B("repeat", { times: "3" }, [B("say", { text: "Forge!" })])],
          check: (r) => !r.types.has("repeat") ? "Use a repeat block" : r.output.filter((l) => l === "Forge!").length === 3 || "Say Forge! exactly 3 times",
        },
        {
          id: "bk-4", title: "Draw a square",
          text: `Meet the **turtle** — the arrow on the drawing board. **move** walks forward and draws a line. **turn right** spins it.

A square has 4 equal sides and 4 turns of 90°.`,
          task: `Draw a square with sides of 100. Bonus points for using **repeat** instead of 8 blocks.`,
          hint: `repeat 4 times: move 100, turn right 90`,
          starter: [],
          solution: [B("repeat", { times: "4" }, [B("move", { steps: "100" }), B("turn_right", { deg: "90" })])],
          check: (r) => (r.segments.length === 4 && atStart(r)) || "The turtle should draw 4 lines and end where it started",
        },
        {
          id: "bk-5", title: "Any shape you like",
          text: `For any regular shape, the turtle turns a total of **360°**. So each turn is \`360 ÷ number of sides\`.

Triangle: 3 sides, turn 120. Hexagon: 6 sides, turn 60.`,
          task: `Draw a **hexagon** (6 sides) using a repeat block. Pick any pen color you like.`,
          hint: `repeat 6: move 60, turn right 60`,
          starter: [B("pen_color", { color: "blue" })],
          solution: [B("pen_color", { color: "blue" }), B("repeat", { times: "6" }, [B("move", { steps: "60" }), B("turn_right", { deg: "60" })])],
          check: (r) => !r.types.has("repeat") ? "Use a repeat block" : (r.segments.length === 6 && atStart(r)) || "Draw 6 sides and end back at the start",
        },
        {
          id: "bk-6", title: "Making decisions",
          text: `An **if** block only runs what's inside when its condition is true.

Here's a counter that goes 1, 2, 3 … 10. Right now it says every number. Use an **if** so it only speaks when the number is **bigger than 7**.`,
          task: `Make the program say only \`8\`, \`9\`, \`10\`.`,
          hint: `Inside the repeat, after "change n by 1", put: if n > 7 → say n`,
          starter: [B("set", { var: "n", to: "0" }), B("repeat", { times: "10" }, [B("change", { var: "n", by: "1" }), B("say", { text: "n" })])],
          solution: [B("set", { var: "n", to: "0" }), B("repeat", { times: "10" }, [B("change", { var: "n", by: "1" }), B("if", { a: "n", op: ">", b: "7" }, [B("say", { text: "n" })])])],
          check: (r) => !r.types.has("if") ? "Use an if block" : r.output.join(",") === "8,9,10" || "Say only 8, 9 and 10",
        },
        {
          id: "bk-7", title: "Boss level: star",
          text: `A 5-pointed star is a "shape" where the turtle turns **144°** at each point. That adds up to 720° — it goes around twice!

You now know everything blocks can teach: **instructions, variables, loops and decisions**. Every language ahead uses those same four ideas, just typed out.`,
          task: `Draw a 5-pointed star with sides of 150.`,
          hint: `repeat 5: move 150, turn right 144`,
          starter: [B("pen_color", { color: "purple" })],
          solution: [B("pen_color", { color: "purple" }), B("repeat", { times: "5" }, [B("move", { steps: "150" }), B("turn_right", { deg: "144" })])],
          check: (r) => (r.segments.length === 5 && atStart(r)) || "Draw 5 lines that end back at the start (turn 144° each time)",
        },
      ],
    },

    // ───────────────────────────── LEVEL 1 · HTML & CSS ─────────────────────────────
    {
      name: "HTML & CSS", sub: "Build web pages", kind: "html", lang: "html", file: "index.html",
      lessons: [
        {
          id: "ht-1", title: "Your first tag",
          text: `Web pages are written in **HTML**. You wrap text in **tags** to say what it is:

~~~
<h1>This is a big heading</h1>
~~~

\`<h1>\` opens the tag, \`</h1>\` closes it. The preview updates live as you type.`,
          task: `Add an \`<h1>\` heading with any title you like.`,
          hint: `Type <h1>My Forge</h1> on a new line.`,
          starter: `<!-- Write your HTML below -->\n`,
          solution: `<!-- Write your HTML below -->\n<h1>My Forge</h1>\n`,
          check: (d) => (d.querySelector("h1") && d.querySelector("h1").textContent.trim().length > 0) || "Add an <h1> with some text inside",
        },
        {
          id: "ht-2", title: "Paragraphs & lists",
          text: `\`<p>\` is a paragraph. \`<ul>\` is a bullet list, and each item is an \`<li>\`:

~~~
<ul>
  <li>Iron</li>
  <li>Steel</li>
</ul>
~~~`,
          task: `Under the heading, add a paragraph and a list with **at least 3** items.`,
          hint: `One <p>…</p>, then <ul> with three <li>…</li> lines inside, then </ul>.`,
          starter: `<h1>Things I want to learn</h1>\n`,
          solution: `<h1>Things I want to learn</h1>\n<p>My coding goals:</p>\n<ul>\n  <li>Python</li>\n  <li>JavaScript</li>\n  <li>Rust</li>\n</ul>\n`,
          check: (d) => !d.querySelector("p") ? "Add a <p> paragraph" : d.querySelectorAll("ul li").length >= 3 || "Your <ul> needs at least 3 <li> items",
        },
        {
          id: "ht-3", title: "Links",
          text: `Links use the \`<a>\` tag. The **attribute** \`href\` says where it goes:

~~~
<a href="https://www.rust-lang.org">Rust homepage</a>
~~~

Attributes go inside the opening tag as \`name="value"\`.`,
          task: `Add a link to any website that starts with \`https://\`.`,
          hint: `<a href="https://www.rust-lang.org">Learn Rust</a>`,
          starter: `<h1>Cool sites</h1>\n<p>Check this out:</p>\n`,
          solution: `<h1>Cool sites</h1>\n<p>Check this out:</p>\n<a href="https://www.rust-lang.org">Learn Rust</a>\n`,
          check: (d) => { const a = d.querySelector("a[href]"); return (a && /^https?:\/\//.test(a.getAttribute("href")) && a.textContent.trim().length > 0) || "Add an <a href=\"https://…\">text</a> link"; },
        },
        {
          id: "ht-4", title: "Style it with CSS",
          text: `**CSS** controls how things look. Put it in a \`<style>\` tag. A **rule** picks elements and sets properties:

~~~
<style>
  body { background: black; }
  h1   { color: silver; }
</style>
~~~`,
          task: `Make the page background **black** and the \`h1\` any light color.`,
          hint: `body { background: black; } and h1 { color: silver; }`,
          starter: `<style>\n  /* your CSS here */\n</style>\n<h1>Black &amp; Steel</h1>\n`,
          solution: `<style>\n  body { background: black; }\n  h1 { color: silver; }\n</style>\n<h1>Black &amp; Steel</h1>\n`,
          check: (d) => css(d, "body", "backgroundColor") !== "rgb(0, 0, 0)" ? "Make the body background black" : (css(d, "h1", "color") || "") !== "rgb(0, 0, 0)" || "Give the h1 a light color so you can read it",
        },
        {
          id: "ht-5", title: "Boxes",
          text: `Every element is a **box**. \`padding\` is space inside the border, \`border\` draws the edge, \`margin\` is space outside.

You can name elements with \`class\` and style them with a dot: \`.card { … }\`.`,
          task: `Give the \`.card\` some **padding** and a **border**.`,
          hint: `.card { padding: 16px; border: 2px solid gray; }`,
          starter: `<style>\n  body { background: #111; color: #ddd; font-family: monospace; }\n  .card {\n\n  }\n</style>\n<div class="card">I am a card.</div>\n`,
          solution: `<style>\n  body { background: #111; color: #ddd; font-family: monospace; }\n  .card {\n    padding: 16px;\n    border: 2px solid gray;\n  }\n</style>\n<div class="card">I am a card.</div>\n`,
          check: (d) => parseFloat(css(d, ".card", "paddingTop")) <= 0 ? "Add padding to .card" : parseFloat(css(d, ".card", "borderTopWidth")) > 0 || "Add a border to .card",
        },
        {
          id: "ht-6", title: "Side by side (flexbox)",
          text: `\`display: flex\` lines children up in a row. \`gap\` spaces them out. This is how most modern layouts are built.`,
          task: `Make \`.row\` a flex container with a gap so the three boxes sit side by side.`,
          hint: `.row { display: flex; gap: 10px; }`,
          starter: `<style>\n  body { background: #111; color: #ddd; font-family: monospace; }\n  .box { padding: 20px; border: 1px solid #888; }\n  .row {\n\n  }\n</style>\n<div class="row">\n  <div class="box">Iron</div>\n  <div class="box">Steel</div>\n  <div class="box">Titanium</div>\n</div>\n`,
          solution: `<style>\n  body { background: #111; color: #ddd; font-family: monospace; }\n  .box { padding: 20px; border: 1px solid #888; }\n  .row {\n    display: flex;\n    gap: 10px;\n  }\n</style>\n<div class="row">\n  <div class="box">Iron</div>\n  <div class="box">Steel</div>\n  <div class="box">Titanium</div>\n</div>\n`,
          check: (d) => css(d, ".row", "display") !== "flex" ? "Set display: flex on .row" : parseFloat(css(d, ".row", "columnGap")) > 0 || "Add a gap",
        },
      ],
    },

    // ───────────────────────────── LEVEL 2 · JAVASCRIPT ─────────────────────────────
    {
      name: "JavaScript", sub: "The language of the web", kind: "code", lang: "javascript", file: "main.js",
      lessons: [
        {
          id: "js-1", title: "Hello, JavaScript",
          text: `Remember the **say** block? In JavaScript it's \`console.log\`:

~~~
console.log("Hi!");
~~~

Text goes in quotes — that's called a **string**. Statements end with \`;\`.`,
          task: `Print \`Hello, world!\``,
          hint: `console.log("Hello, world!");`,
          starter: `// print something below\n`,
          solution: `// print something below\nconsole.log("Hello, world!");\n`,
          expect: ["Hello, world!"],
        },
        {
          id: "js-2", title: "Variables: let & const",
          text: `\`const\` makes a box you can't change. \`let\` makes one you can:

~~~
const name = "Ada";
let level = 1;
level = level + 1;
~~~

Join strings with **template literals** — backticks and \`\${...}\`:

~~~
console.log(\`\${name} is level \${level}\`);
~~~`,
          task: `Level the player up from 1 to **2**, then print \`Ada is level 2\`.`,
          hint: `Add 1 to level before the console.log line: level = level + 1;`,
          starter: `const name = "Ada";\nlet level = 1;\n\n// level up here\n\nconsole.log(\`\${name} is level \${level}\`);\n`,
          solution: `const name = "Ada";\nlet level = 1;\n\nlevel = level + 1;\n\nconsole.log(\`\${name} is level \${level}\`);\n`,
          expect: ["Ada is level 2"],
        },
        {
          id: "js-3", title: "If / else",
          text: `\`if\` picks a path. \`else if\` adds more choices, \`else\` catches the rest:

~~~
if (hp > 50) {
  console.log("Healthy");
} else if (hp > 0) {
  console.log("Hurt");
} else {
  console.log("Down");
}
~~~

Compare with \`>\`, \`<\`, \`>=\`, \`<=\`, \`===\` (equal) and \`!==\` (not equal).`,
          task: `Grades: 90+ is A, 80+ is B, otherwise C. With \`score = 85\` it should print \`Grade: B\`.`,
          hint: `if (score >= 90) { grade = "A"; } else if (score >= 80) { grade = "B"; } else { grade = "C"; }`,
          starter: `const score = 85;\nlet grade = "?";\n\n// pick the grade here\n\nconsole.log("Grade: " + grade);\n`,
          solution: `const score = 85;\nlet grade = "?";\n\nif (score >= 90) {\n    grade = "A";\n} else if (score >= 80) {\n    grade = "B";\n} else {\n    grade = "C";\n}\n\nconsole.log("Grade: " + grade);\n`,
          expect: ["Grade: B"], mustUse: ["if"],
        },
        {
          id: "js-4", title: "Loops",
          text: `The **repeat** block is a \`for\` loop:

~~~
for (let i = 1; i <= 3; i++) {
  console.log(i);
}
~~~

Read it as: start i at 1; keep going while i <= 3; add 1 each time.`,
          task: `Count down: print \`5\`, \`4\`, \`3\`, \`2\`, \`1\` on separate lines, then \`Liftoff!\``,
          hint: `for (let i = 5; i >= 1; i--) { console.log(i); } then console.log("Liftoff!");`,
          starter: `// countdown here\n`,
          solution: `for (let i = 5; i >= 1; i--) {\n    console.log(i);\n}\nconsole.log("Liftoff!");\n`,
          exact: "5\n4\n3\n2\n1\nLiftoff!",
        },
        {
          id: "js-5", title: "Arrays",
          text: `An **array** is a list in square brackets. Count from **0**:

~~~
const metals = ["iron", "steel"];
metals.push("titanium");   // add to the end
metals.length;             // 3
metals[0];                 // "iron"
metals.join(", ");         // "iron, steel, titanium"
~~~`,
          task: `Push \`"copper"\` onto the list and print \`4 metals: iron, steel, titanium, copper\``,
          hint: `metals.push("copper"); then use metals.length and metals.join(", ")`,
          starter: `const metals = ["iron", "steel", "titanium"];\n\n// add copper\n\nconsole.log(\`\${metals.length} metals: \${metals.join(", ")}\`);\n`,
          solution: `const metals = ["iron", "steel", "titanium"];\n\nmetals.push("copper");\n\nconsole.log(\`\${metals.length} metals: \${metals.join(", ")}\`);\n`,
          expect: ["4 metals: iron, steel, titanium, copper"],
        },
        {
          id: "js-6", title: "Functions",
          text: `A **function** is a named, reusable chunk of code. It takes **parameters** and can **return** a result:

~~~
function double(n) {
  return n * 2;
}
// arrow-function version:
const triple = (n) => n * 3;
~~~`,
          task: `Write \`area(w, h)\` that returns \`w * h\`, so the program prints \`Area: 20\`.`,
          hint: `function area(w, h) { return w * h; }`,
          starter: `// write area() here\n\nconsole.log("Area: " + area(5, 4));\n`,
          solution: `function area(w, h) {\n    return w * h;\n}\n\nconsole.log("Area: " + area(5, 4));\n`,
          expect: ["Area: 20"], mustUse: ["return"], starterBroken: true,
        },
        {
          id: "js-7", title: "Objects",
          text: `An **object** groups named values together:

~~~
const player = { name: "Rook", hp: 100 };
player.hp = player.hp - 10;
console.log(player.name);
~~~`,
          task: `The player takes 10 damage. Print \`Rook has 90 HP\`.`,
          hint: `player.hp -= 10; then build the string from player.name and player.hp`,
          starter: `const player = { name: "Rook", hp: 100 };\n\n// take damage, then print\n`,
          solution: `const player = { name: "Rook", hp: 100 };\n\nplayer.hp -= 10;\nconsole.log(\`\${player.name} has \${player.hp} HP\`);\n`,
          expect: ["Rook has 90 HP"], mustUse: ["player.hp"],
        },
      ],
    },

    // ───────────────────────────── LEVEL 3 · PYTHON ─────────────────────────────
    {
      name: "Python", sub: "Clean & beginner-friendly", kind: "code", lang: "python", file: "main.py",
      lessons: [
        {
          id: "py-1", title: "Hello, Python",
          text: `Python is famous for being easy to read. No semicolons, no curly braces:

~~~
print("Hi!")
~~~`,
          task: `Print \`Hello, world!\``,
          hint: `print("Hello, world!")`,
          starter: `# print something below\n`,
          solution: `# print something below\nprint("Hello, world!")\n`,
          expect: ["Hello, world!"],
        },
        {
          id: "py-2", title: "Variables & f-strings",
          text: `No \`let\` needed. Just name it:

~~~
name = "Ada"
age = 21
print(f"{name} is {age}")
~~~

Put an \`f\` before the quotes and you can drop variables in with \`{ }\`.`,
          task: `Print \`Ada is 21 years old\` using an f-string.`,
          hint: `print(f"{name} is {age} years old")`,
          starter: `name = "Ada"\nage = 21\n\n# print with an f-string\n`,
          solution: `name = "Ada"\nage = 21\n\nprint(f"{name} is {age} years old")\n`,
          expect: ["Ada is 21 years old"], mustUse: ['f"'],
        },
        {
          id: "py-3", title: "If / elif / else",
          text: `Python uses a colon and **indentation** (4 spaces) instead of braces:

~~~
if hp > 50:
    print("Healthy")
elif hp > 0:
    print("Hurt")
else:
    print("Down")
~~~`,
          task: `90+ is A, 80+ is B, otherwise C. With \`score = 85\`, print \`Grade: B\`.`,
          hint: `if score >= 90: … elif score >= 80: … else: …`,
          starter: `score = 85\n\n# decide the grade here\n`,
          solution: `score = 85\n\nif score >= 90:\n    grade = "A"\nelif score >= 80:\n    grade = "B"\nelse:\n    grade = "C"\n\nprint(f"Grade: {grade}")\n`,
          expect: ["Grade: B"], mustUse: ["elif"],
        },
        {
          id: "py-4", title: "for & range",
          text: `\`range(1, 6)\` gives 1, 2, 3, 4, 5 (it stops *before* the end number):

~~~
total = 0
for n in range(1, 6):
    total += n
print(total)   # 15
~~~`,
          task: `Add up every number from 1 to 100 and print \`Sum: 5050\`.`,
          hint: `for n in range(1, 101): total += n`,
          starter: `total = 0\n\n# loop here\n\nprint(f"Sum: {total}")\n`,
          solution: `total = 0\n\nfor n in range(1, 101):\n    total += n\n\nprint(f"Sum: {total}")\n`,
          expect: ["Sum: 5050"], mustUse: ["for"],
        },
        {
          id: "py-5", title: "Lists",
          text: `Lists work like JavaScript arrays:

~~~
metals = ["iron", "steel"]
metals.append("titanium")
print(len(metals))      # 3
for m in metals:
    print(m.upper())
~~~`,
          task: `Append \`"copper"\`, print \`4 metals\`, then print each metal in UPPERCASE on its own line.`,
          hint: `metals.append("copper"), print(f"{len(metals)} metals"), then a for loop with m.upper()`,
          starter: `metals = ["iron", "steel", "titanium"]\n`,
          solution: `metals = ["iron", "steel", "titanium"]\nmetals.append("copper")\nprint(f"{len(metals)} metals")\nfor m in metals:\n    print(m.upper())\n`,
          exact: "4 metals\nIRON\nSTEEL\nTITANIUM\nCOPPER",
        },
        {
          id: "py-6", title: "Functions",
          text: `Define functions with \`def\`:

~~~
def greet(name):
    return f"Hey {name}!"

print(greet("Noah"))
~~~`,
          task: `Write \`square(n)\` and print \`7 squared is 49\`.`,
          hint: `def square(n): return n * n`,
          starter: `# write square() here\n\nprint(f"7 squared is {square(7)}")\n`,
          solution: `def square(n):\n    return n * n\n\nprint(f"7 squared is {square(7)}")\n`,
          expect: ["7 squared is 49"], mustUse: ["def"], starterBroken: true,
        },
        {
          id: "py-7", title: "Dictionaries",
          text: `A **dict** maps keys to values:

~~~
inventory = {"iron": 3, "steel": 5}
inventory["gold"] = 1
for item, count in inventory.items():
    print(f"{item}: {count}")
~~~

\`sum(inventory.values())\` adds up all the values.`,
          task: `Add \`gold: 1\`, print every item as \`name: count\`, then \`Total items: 9\`.`,
          hint: `Use inventory.items() in a for loop, then sum(inventory.values())`,
          starter: `inventory = {"iron": 3, "steel": 5}\n`,
          solution: `inventory = {"iron": 3, "steel": 5}\ninventory["gold"] = 1\nfor item, count in inventory.items():\n    print(f"{item}: {count}")\nprint(f"Total items: {sum(inventory.values())}")\n`,
          expect: ["iron: 3", "steel: 5", "gold: 1", "Total items: 9"],
        },
      ],
    },

    // ───────────────────────────── LEVEL 4 · JAVA ─────────────────────────────
    {
      name: "Java", sub: "Classes & types", kind: "code", lang: "java", file: "Main.java",
      lessons: [
        {
          id: "jv-1", title: "Hello, Java",
          text: `Java is **statically typed** and everything lives inside a **class**. Programs start in \`main\`:

~~~
public class Main {
    public static void main(String[] args) {
        System.out.println("Hi!");
    }
}
~~~

It's wordy, but that structure is the same in C#, C++ and more.`,
          task: `Print \`Hello, world!\``,
          hint: `System.out.println("Hello, world!");`,
          starter: `public class Main {\n    public static void main(String[] args) {\n        // print here\n    }\n}\n`,
          solution: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, world!");\n    }\n}\n`,
          expect: ["Hello, world!"],
        },
        {
          id: "jv-2", title: "Types",
          text: `In Java you say what **type** each variable holds:

~~~
int age = 21;          // whole number
double score = 92.5;   // decimal
String name = "Ada";   // text
boolean ready = true;  // true/false
~~~

Join with \`+\`: \`name + " is " + age\`.`,
          task: `Print \`Ada scored 92.5\` using the variables.`,
          hint: `System.out.println(name + " scored " + score);`,
          starter: `public class Main {\n    public static void main(String[] args) {\n        String name = "Ada";\n        double score = 92.5;\n        // print here\n    }\n}\n`,
          solution: `public class Main {\n    public static void main(String[] args) {\n        String name = "Ada";\n        double score = 92.5;\n        System.out.println(name + " scored " + score);\n    }\n}\n`,
          expect: ["Ada scored 92.5"],
        },
        {
          id: "jv-3", title: "FizzBuzz",
          text: `The classic interview question. Loops look just like JavaScript, and \`%\` gives the remainder:

~~~
for (int i = 1; i <= 15; i++) {
    if (i % 3 == 0) { ... }
}
~~~

\`i % 3 == 0\` means "i divides evenly by 3".`,
          task: `For 1 to 15: print \`FizzBuzz\` if divisible by 3 **and** 5, \`Fizz\` if by 3, \`Buzz\` if by 5, else the number.`,
          hint: `Check 15 (both) first, then 3, then 5, else print i.`,
          starter: `public class Main {\n    public static void main(String[] args) {\n        for (int i = 1; i <= 15; i++) {\n            // your logic\n        }\n    }\n}\n`,
          solution: `public class Main {\n    public static void main(String[] args) {\n        for (int i = 1; i <= 15; i++) {\n            if (i % 15 == 0) {\n                System.out.println("FizzBuzz");\n            } else if (i % 3 == 0) {\n                System.out.println("Fizz");\n            } else if (i % 5 == 0) {\n                System.out.println("Buzz");\n            } else {\n                System.out.println(i);\n            }\n        }\n    }\n}\n`,
          exact: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz",
        },
        {
          id: "jv-4", title: "Your own class",
          text: `A **class** is a blueprint. Each **object** made from it has its own **fields**, and **methods** that use them:

~~~
class Dog {
    String name;
    Dog(String name) { this.name = name; }   // constructor
    String bark() { return name + " says woof"; }
}
~~~

Make one with \`new Dog("Rex")\`.`,
          task: `Finish the \`Robot\` class so the program prints \`Unit-7 says beep boop\`.`,
          hint: `return name + " says beep boop";`,
          starter: `public class Main {\n    public static void main(String[] args) {\n        Robot r = new Robot("Unit-7");\n        System.out.println(r.speak());\n    }\n}\n\nclass Robot {\n    String name;\n\n    Robot(String name) {\n        this.name = name;\n    }\n\n    String speak() {\n        return ""; // fix me\n    }\n}\n`,
          solution: `public class Main {\n    public static void main(String[] args) {\n        Robot r = new Robot("Unit-7");\n        System.out.println(r.speak());\n    }\n}\n\nclass Robot {\n    String name;\n\n    Robot(String name) {\n        this.name = name;\n    }\n\n    String speak() {\n        return name + " says beep boop";\n    }\n}\n`,
          expect: ["Unit-7 says beep boop"],
        },
      ],
    },

    // ───────────────────────────── LEVEL 5 · C# ─────────────────────────────
    {
      name: "C#", sub: "Games (Unity) & Windows apps", kind: "code", lang: "csharp", file: "Program.cs",
      lessons: [
        {
          id: "cs-1", title: "Hello, C#",
          text: `C# looks a lot like Java. It powers Unity games and loads of Windows software.

~~~
class Program {
    static void Main() {
        System.Console.WriteLine("Hi!");
    }
}
~~~`,
          task: `Print \`Hello, world!\``,
          hint: `System.Console.WriteLine("Hello, world!");`,
          starter: `using System;\n\nclass Program {\n    static void Main() {\n        // print here\n    }\n}\n`,
          solution: `using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, world!");\n    }\n}\n`,
          expect: ["Hello, world!"],
        },
        {
          id: "cs-2", title: "String interpolation",
          text: `C# uses \`var\` to guess types, and \`$"..."\` strings to drop variables in:

~~~
var name = "Ada";
var age = 21;
Console.WriteLine($"{name} is {age}");
~~~`,
          task: `Print \`Ada is 21\` with a \`$\` string.`,
          hint: `Console.WriteLine($"{name} is {age}");`,
          starter: `using System;\n\nclass Program {\n    static void Main() {\n        var name = "Ada";\n        var age = 21;\n        // print here\n    }\n}\n`,
          solution: `using System;\n\nclass Program {\n    static void Main() {\n        var name = "Ada";\n        var age = 21;\n        Console.WriteLine($"{name} is {age}");\n    }\n}\n`,
          expect: ["Ada is 21"], mustUse: ['$"'],
        },
        {
          id: "cs-3", title: "Loops",
          text: `Same \`for\` loop as Java and JavaScript:

~~~
int total = 0;
for (int i = 1; i <= 10; i++) {
    total += i;
}
~~~`,
          task: `Add up the **even** numbers from 1 to 20 and print \`Sum of evens: 110\`.`,
          hint: `Inside the loop: if (i % 2 == 0) total += i;  — or count by 2s: i += 2`,
          starter: `using System;\n\nclass Program {\n    static void Main() {\n        int total = 0;\n        // loop here\n        Console.WriteLine($"Sum of evens: {total}");\n    }\n}\n`,
          solution: `using System;\n\nclass Program {\n    static void Main() {\n        int total = 0;\n        for (int i = 1; i <= 20; i++) {\n            if (i % 2 == 0) total += i;\n        }\n        Console.WriteLine($"Sum of evens: {total}");\n    }\n}\n`,
          expect: ["Sum of evens: 110"],
        },
        {
          id: "cs-4", title: "Lists & foreach",
          text: `\`List<T>\` is a growable list of type T. \`foreach\` walks through it:

~~~
using System.Collections.Generic;
var tools = new List<string> { "hammer" };
tools.Add("anvil");
foreach (var t in tools) Console.WriteLine(t);
Console.WriteLine(tools.Count);
~~~`,
          task: `Add \`"tongs"\`, print each tool on its own line, then \`Total: 3\`.`,
          hint: `tools.Add("tongs"); foreach (var t in tools) Console.WriteLine(t); then print tools.Count`,
          starter: `using System;\nusing System.Collections.Generic;\n\nclass Program {\n    static void Main() {\n        var tools = new List<string> { "hammer", "anvil" };\n        // your code\n    }\n}\n`,
          solution: `using System;\nusing System.Collections.Generic;\n\nclass Program {\n    static void Main() {\n        var tools = new List<string> { "hammer", "anvil" };\n        tools.Add("tongs");\n        foreach (var t in tools) {\n            Console.WriteLine(t);\n        }\n        Console.WriteLine($"Total: {tools.Count}");\n    }\n}\n`,
          exact: "hammer\nanvil\ntongs\nTotal: 3",
        },
      ],
    },

    // ───────────────────────────── LEVEL 6 · GO ─────────────────────────────
    {
      name: "Go", sub: "Simple & fast servers", kind: "code", lang: "go", file: "main.go",
      lessons: [
        {
          id: "go-1", title: "Hello, Go",
          text: `Go (made at Google) is small and fast. Every program starts in \`package main\`, \`func main\`:

~~~
package main

import "fmt"

func main() {
    fmt.Println("Hi!")
}
~~~`,
          task: `Print \`Hello, world!\``,
          hint: `fmt.Println("Hello, world!")`,
          starter: `package main\n\nimport "fmt"\n\nfunc main() {\n\t// print here\n\tfmt.Print("")\n}\n`,
          solution: `package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("Hello, world!")\n}\n`,
          expect: ["Hello, world!"],
        },
        {
          id: "go-2", title: "Variables & Printf",
          text: `\`:=\` declares and sets a variable in one go — Go figures out the type:

~~~
name := "Ada"
age := 21
fmt.Printf("%s is %d\\n", name, age)
~~~

\`%s\` = string, \`%d\` = whole number, \`\\n\` = new line.`,
          task: `Print \`Ada is 21\` using \`fmt.Printf\`.`,
          hint: `fmt.Printf("%s is %d\\n", name, age)`,
          starter: `package main\n\nimport "fmt"\n\nfunc main() {\n\tname := "Ada"\n\tage := 21\n\t// replace this line with fmt.Printf\n\tfmt.Println(name, age)\n}\n`,
          solution: `package main\n\nimport "fmt"\n\nfunc main() {\n\tname := "Ada"\n\tage := 21\n\tfmt.Printf("%s is %d\\n", name, age)\n}\n`,
          expect: ["Ada is 21"], mustUse: ["Printf"],
        },
        {
          id: "go-3", title: "The only loop",
          text: `Go has just one loop keyword: \`for\`. No parentheses:

~~~
for i := 1; i <= 5; i++ {
    fmt.Println(i)
}
~~~`,
          task: `Add 1 through 10 and print \`Sum: 55\`.`,
          hint: `for i := 1; i <= 10; i++ { sum += i }`,
          starter: `package main\n\nimport "fmt"\n\nfunc main() {\n\tsum := 0\n\t// loop here\n\tfmt.Printf("Sum: %d\\n", sum)\n}\n`,
          solution: `package main\n\nimport "fmt"\n\nfunc main() {\n\tsum := 0\n\tfor i := 1; i <= 10; i++ {\n\t\tsum += i\n\t}\n\tfmt.Printf("Sum: %d\\n", sum)\n}\n`,
          expect: ["Sum: 55"],
        },
        {
          id: "go-4", title: "Slices & functions",
          text: `A **slice** is Go's list: \`[]int{3, 7, 2}\`. Loop with \`range\`:

~~~
func total(nums []int) int {
    t := 0
    for _, n := range nums {
        t += n
    }
    return t
}
~~~

The type comes **after** the name: \`nums []int\`, and the return type after the brackets.`,
          task: `Write \`biggest(nums []int) int\` and print \`Biggest: 42\`.`,
          hint: `Start with best := nums[0], loop with range, and replace best when n > best.`,
          starter: `package main\n\nimport "fmt"\n\n// write biggest() here\n\nfunc main() {\n\tnums := []int{8, 42, 15, 4, 23}\n\tfmt.Printf("Biggest: %d\\n", biggest(nums))\n}\n`,
          solution: `package main\n\nimport "fmt"\n\nfunc biggest(nums []int) int {\n\tbest := nums[0]\n\tfor _, n := range nums {\n\t\tif n > best {\n\t\t\tbest = n\n\t\t}\n\t}\n\treturn best\n}\n\nfunc main() {\n\tnums := []int{8, 42, 15, 4, 23}\n\tfmt.Printf("Biggest: %d\\n", biggest(nums))\n}\n`,
          expect: ["Biggest: 42"], starterBroken: true,
        },
      ],
    },

    // ───────────────────────────── LEVEL 7 · C ─────────────────────────────
    {
      name: "C", sub: "Close to the metal", kind: "code", lang: "c", file: "main.c",
      lessons: [
        {
          id: "c-1", title: "Hello, C",
          text: `C is from 1972 and still runs the world — operating systems, games consoles, microcontrollers.

~~~
#include <stdio.h>

int main(void) {
    printf("Hi!\\n");
    return 0;
}
~~~

\`#include\` pulls in a library. \`printf\` doesn't add a new line for you — use \`\\n\`.`,
          task: `Print \`Hello, world!\``,
          hint: `printf("Hello, world!\\n");`,
          starter: `#include <stdio.h>\n\nint main(void) {\n    // print here\n    return 0;\n}\n`,
          solution: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello, world!\\n");\n    return 0;\n}\n`,
          expect: ["Hello, world!"],
        },
        {
          id: "c-2", title: "Types & printf",
          text: `C needs exact types. \`printf\` uses placeholders:

~~~
int age = 21;          // %d
float height = 1.8f;   // %.1f  (1 decimal place)
char grade = 'A';      // %c
printf("%d %.1f %c\\n", age, height, grade);
~~~`,
          task: `Print \`Age: 21, Height: 1.8\``,
          hint: `printf("Age: %d, Height: %.1f\\n", age, height);`,
          starter: `#include <stdio.h>\n\nint main(void) {\n    int age = 21;\n    float height = 1.8f;\n    // print here\n    return 0;\n}\n`,
          solution: `#include <stdio.h>\n\nint main(void) {\n    int age = 21;\n    float height = 1.8f;\n    printf("Age: %d, Height: %.1f\\n", age, height);\n    return 0;\n}\n`,
          expect: ["Age: 21, Height: 1.8"],
        },
        {
          id: "c-3", title: "Loops",
          text: `C's \`for\` loop is the one Java, JavaScript and C# copied:

~~~
for (int i = 1; i <= 3; i++) {
    printf("%d\\n", i);
}
~~~`,
          task: `Print the 7 times table from 1 to 10, like \`7 x 1 = 7\` … \`7 x 10 = 70\`.`,
          hint: `printf("7 x %d = %d\\n", i, 7 * i);`,
          starter: `#include <stdio.h>\n\nint main(void) {\n    // loop here\n    return 0;\n}\n`,
          solution: `#include <stdio.h>\n\nint main(void) {\n    for (int i = 1; i <= 10; i++) {\n        printf("7 x %d = %d\\n", i, 7 * i);\n    }\n    return 0;\n}\n`,
          expect: ["7 x 1 = 7", "7 x 5 = 35", "7 x 10 = 70"],
        },
        {
          id: "c-4", title: "Arrays & functions",
          text: `An array has a fixed size. C doesn't know an array's length, so you pass it along:

~~~
double average(int nums[], int len) {
    int sum = 0;
    for (int i = 0; i < len; i++) sum += nums[i];
    return (double)sum / len;
}
~~~

\`(double)\` converts so the division keeps its decimals.`,
          task: `Finish \`average\` so the program prints \`Average: 18.0\`.`,
          hint: `Loop over nums adding to sum, then return (double)sum / len;`,
          starter: `#include <stdio.h>\n\ndouble average(int nums[], int len) {\n    int sum = 0;\n    // add them up\n    return 0.0; // fix me\n}\n\nint main(void) {\n    int nums[] = {4, 8, 15, 16, 23, 42};\n    printf("Average: %.1f\\n", average(nums, 6));\n    return 0;\n}\n`,
          solution: `#include <stdio.h>\n\ndouble average(int nums[], int len) {\n    int sum = 0;\n    for (int i = 0; i < len; i++) {\n        sum += nums[i];\n    }\n    return (double)sum / len;\n}\n\nint main(void) {\n    int nums[] = {4, 8, 15, 16, 23, 42};\n    printf("Average: %.1f\\n", average(nums, 6));\n    return 0;\n}\n`,
          expect: ["Average: 18.0"],
        },
      ],
    },

    // ───────────────────────────── LEVEL 8 · C++ ─────────────────────────────
    {
      name: "C++", sub: "Game engines & speed", kind: "code", lang: "cpp", file: "main.cpp",
      lessons: [
        {
          id: "cpp-1", title: "Hello, C++",
          text: `C++ is C plus classes and a huge standard library. Unreal Engine is written in it.

~~~
#include <iostream>

int main() {
    std::cout << "Hi!" << std::endl;
}
~~~

\`<<\` pushes things into the output stream.`,
          task: `Print \`Hello, world!\``,
          hint: `std::cout << "Hello, world!" << std::endl;`,
          starter: `#include <iostream>\n\nint main() {\n    // print here\n    return 0;\n}\n`,
          solution: `#include <iostream>\n\nint main() {\n    std::cout << "Hello, world!" << std::endl;\n    return 0;\n}\n`,
          expect: ["Hello, world!"],
        },
        {
          id: "cpp-2", title: "std::string",
          text: `Unlike C, C++ has a real string type:

~~~
std::string name = "Ada";
std::string msg = "Hi, " + name;
msg.length();   // number of characters
~~~`,
          task: `Print \`Hello, Ada! Your name has 3 letters.\``,
          hint: `std::cout << "Hello, " << name << "! Your name has " << name.length() << " letters." << std::endl;`,
          starter: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string name = "Ada";\n    // print here\n    return 0;\n}\n`,
          solution: `#include <iostream>\n#include <string>\n\nint main() {\n    std::string name = "Ada";\n    std::cout << "Hello, " << name << "! Your name has " << name.length() << " letters." << std::endl;\n    return 0;\n}\n`,
          expect: ["Hello, Ada! Your name has 3 letters."],
        },
        {
          id: "cpp-3", title: "Vectors",
          text: `\`std::vector\` is a growable array. The **range-for** loop visits each item:

~~~
std::vector<int> nums = {3, 1, 4};
nums.push_back(1);
for (int n : nums) {
    std::cout << n << std::endl;
}
~~~`,
          task: `Add up every number in the vector and print \`Sum: 23\`.`,
          hint: `for (int n : nums) sum += n;`,
          starter: `#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> nums = {3, 1, 4, 1, 5, 9};\n    int sum = 0;\n    // loop here\n    std::cout << "Sum: " << sum << std::endl;\n    return 0;\n}\n`,
          solution: `#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> nums = {3, 1, 4, 1, 5, 9};\n    int sum = 0;\n    for (int n : nums) {\n        sum += n;\n    }\n    std::cout << "Sum: " << sum << std::endl;\n    return 0;\n}\n`,
          expect: ["Sum: 23"],
        },
        {
          id: "cpp-4", title: "Classes",
          text: `C++ classes keep data **private** and expose **public** methods:

~~~
class Counter {
    int count = 0;          // private by default
public:
    void add(int n) { count += n; }
    int get() const { return count; }
};
~~~`,
          task: `Finish \`deposit\` and \`withdraw\`. Starting at 0: deposit 100, withdraw 25 → \`Balance: 75\`.`,
          hint: `deposit: balance += amount;  withdraw: balance -= amount;`,
          starter: `#include <iostream>\n\nclass BankAccount {\n    int balance = 0;\npublic:\n    void deposit(int amount) {\n        // fix me\n    }\n    void withdraw(int amount) {\n        // fix me\n    }\n    int getBalance() const { return balance; }\n};\n\nint main() {\n    BankAccount acct;\n    acct.deposit(100);\n    acct.withdraw(25);\n    std::cout << "Balance: " << acct.getBalance() << std::endl;\n    return 0;\n}\n`,
          solution: `#include <iostream>\n\nclass BankAccount {\n    int balance = 0;\npublic:\n    void deposit(int amount) {\n        balance += amount;\n    }\n    void withdraw(int amount) {\n        balance -= amount;\n    }\n    int getBalance() const { return balance; }\n};\n\nint main() {\n    BankAccount acct;\n    acct.deposit(100);\n    acct.withdraw(25);\n    std::cout << "Balance: " << acct.getBalance() << std::endl;\n    return 0;\n}\n`,
          expect: ["Balance: 75"],
        },
      ],
    },

    // ───────────────────────────── LEVEL 9 · RUST ─────────────────────────────
    {
      name: "Rust", sub: "Safe, fast, modern · this app is written in it", kind: "code", lang: "rust", file: "main.rs",
      lessons: [
        {
          id: "rs-1", title: "Hello, Rust",
          text: `Rust is as fast as C++ but the compiler stops whole classes of bugs before your program even runs. It has a reputation for being hard — we'll take it one step at a time. (Fun fact: this app's engine is written in Rust.)

~~~
fn main() {
    println!("Hi!");
}
~~~

\`fn\` declares a function. \`println!\` has a \`!\` because it's a **macro** — code that writes code. For now, just remember the \`!\`.`,
          task: `Print \`Hello, Rust!\``,
          hint: `println!("Hello, Rust!");`,
          starter: `fn main() {\n    // print here\n}\n`,
          solution: `fn main() {\n    println!("Hello, Rust!");\n}\n`,
          expect: ["Hello, Rust!"],
        },
        {
          id: "rs-2", title: "let & mut",
          text: `In Rust, variables **can't change** by default. That's on purpose — fewer surprises.

~~~
let x = 5;
x = 6;        // ERROR: cannot assign twice to immutable variable
let mut y = 5;
y = 6;        // fine
~~~

\`{}\` in \`println!\` is a placeholder: \`println!("y is {}", y);\` (or \`println!("y is {y}");\`).`,
          task: `The starter won't compile. Fix it so it prints \`Score: 10\`. Read the compiler's error first — Rust's errors are famously helpful.`,
          hint: `Change let score = 0; to let mut score = 0;`,
          starter: `fn main() {\n    let score = 0;\n    score += 10;\n    println!("Score: {}", score);\n}\n`,
          solution: `fn main() {\n    let mut score = 0;\n    score += 10;\n    println!("Score: {}", score);\n}\n`,
          expect: ["Score: 10"], mustUse: ["mut"], starterBroken: true,
        },
        {
          id: "rs-3", title: "Types & shadowing",
          text: `Common types: \`i32\` (whole numbers), \`f64\` (decimals), \`bool\`, \`char\`, \`&str\` / \`String\` (text).

**Shadowing** lets you re-use a name with a new \`let\` — even a new type:

~~~
let input = "42";                         // &str
let input: i32 = input.parse().unwrap();  // now an i32
~~~

\`.parse()\` turns text into a number. \`.unwrap()\` says "I'm sure this worked" (we'll do proper error handling later).`,
          task: `Turn the text \`"21"\` into an \`i32\` and print \`Double: 42\`.`,
          hint: `let age: i32 = age.parse().unwrap(); then println!("Double: {}", age * 2);`,
          starter: `fn main() {\n    let age = "21";\n    // shadow age as an i32 here\n\n    println!("Double: {}", age);\n}\n`,
          solution: `fn main() {\n    let age = "21";\n    let age: i32 = age.parse().unwrap();\n\n    println!("Double: {}", age * 2);\n}\n`,
          expect: ["Double: 42"], mustUse: ["parse"],
        },
        {
          id: "rs-4", title: "Functions",
          text: `Parameters need types, and \`-> Type\` gives the return type:

~~~
fn add(a: i32, b: i32) -> i32 {
    a + b      // no semicolon = this is the return value
}
~~~

The last line **without** a semicolon is returned automatically. You can also write \`return a + b;\`.`,
          task: `Write \`square(n: i32) -> i32\` so the program prints \`7 squared is 49\`.`,
          hint: `fn square(n: i32) -> i32 { n * n }`,
          starter: `// write square here\n\nfn main() {\n    println!("7 squared is {}", square(7));\n}\n`,
          solution: `fn square(n: i32) -> i32 {\n    n * n\n}\n\nfn main() {\n    println!("7 squared is {}", square(7));\n}\n`,
          expect: ["7 squared is 49"], starterBroken: true,
        },
        {
          id: "rs-5", title: "if, loops & ranges",
          text: `\`if\` needs no parentheses. Ranges: \`1..5\` is 1–4, \`1..=5\` is 1–5.

~~~
for i in 1..=3 {
    if i % 2 == 0 {
        println!("{} is even", i);
    } else {
        println!("{} is odd", i);
    }
}
~~~

There's also \`while cond { }\` and \`loop { }\` (forever, until \`break\`).`,
          task: `FizzBuzz from 1 to 15: \`FizzBuzz\` for multiples of 15, \`Fizz\` for 3, \`Buzz\` for 5, otherwise the number.`,
          hint: `for i in 1..=15 { if i % 15 == 0 { … } else if i % 3 == 0 { … } else if i % 5 == 0 { … } else { println!("{}", i); } }`,
          starter: `fn main() {\n    for i in 1..=15 {\n        // your logic\n    }\n}\n`,
          solution: `fn main() {\n    for i in 1..=15 {\n        if i % 15 == 0 {\n            println!("FizzBuzz");\n        } else if i % 3 == 0 {\n            println!("Fizz");\n        } else if i % 5 == 0 {\n            println!("Buzz");\n        } else {\n            println!("{}", i);\n        }\n    }\n}\n`,
          exact: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz",
        },
        {
          id: "rs-6", title: "Ownership",
          text: `This is **the** big Rust idea. Every value has exactly **one owner**. When you assign a \`String\` to another variable, ownership **moves** — the old name can't be used anymore:

~~~
let a = String::from("forge");
let b = a;            // a MOVED into b
println!("{}", a);    // ERROR: borrow of moved value: \`a\`
~~~

Why? So two variables never free the same memory. No garbage collector needed, no crashes.

To get a real second copy, \`.clone()\` it: \`let b = a.clone();\``,
          task: `Fix the starter so it prints \`forge forge\`.`,
          hint: `let s2 = s1.clone();`,
          starter: `fn main() {\n    let s1 = String::from("forge");\n    let s2 = s1;\n    println!("{} {}", s1, s2);\n}\n`,
          solution: `fn main() {\n    let s1 = String::from("forge");\n    let s2 = s1.clone();\n    println!("{} {}", s1, s2);\n}\n`,
          expect: ["forge forge"], starterBroken: true,
        },
        {
          id: "rs-7", title: "Borrowing: & and &mut",
          text: `Cloning everything is wasteful. Instead you can **borrow** with \`&\` — look but don't take:

~~~
fn len(s: &String) -> usize { s.len() }
let word = String::from("steel");
println!("{}", len(&word));   // word is still yours
~~~

Need to change it? Borrow **mutably** with \`&mut\`:

~~~
fn shout(s: &mut String) { s.push_str("!"); }
let mut word = String::from("steel");
shout(&mut word);
~~~

The rule: **many \`&\` readers OR one \`&mut\` writer** at a time — never both.`,
          task: `Finish \`shout\` (add a \`!\`) and \`count\` (return the length) so it prints \`steel! has 6 chars\`.`,
          hint: `shout: s.push_str("!");   count: s.len()`,
          starter: `fn shout(s: &mut String) {\n    // add "!" to the end\n}\n\nfn count(s: &String) -> usize {\n    0 // fix me\n}\n\nfn main() {\n    let mut word = String::from("steel");\n    shout(&mut word);\n    let n = count(&word);\n    println!("{} has {} chars", word, n);\n}\n`,
          solution: `fn shout(s: &mut String) {\n    s.push_str("!");\n}\n\nfn count(s: &String) -> usize {\n    s.len()\n}\n\nfn main() {\n    let mut word = String::from("steel");\n    shout(&mut word);\n    let n = count(&word);\n    println!("{} has {} chars", word, n);\n}\n`,
          expect: ["steel! has 6 chars"],
        },
        {
          id: "rs-8", title: "Structs & impl",
          text: `A **struct** bundles data. \`impl\` adds methods. \`&self\` means the method borrows the struct:

~~~
struct Player { name: String, hp: i32 }

impl Player {
    fn is_alive(&self) -> bool { self.hp > 0 }
    fn hit(&mut self, dmg: i32) { self.hp -= dmg; }
}

let mut p = Player { name: String::from("Rook"), hp: 100 };
p.hit(30);
~~~`,
          task: `Add an \`area\` method to \`Rect\` so it prints \`Area: 50\`.`,
          hint: `fn area(&self) -> u32 { self.width * self.height }`,
          starter: `struct Rect {\n    width: u32,\n    height: u32,\n}\n\nimpl Rect {\n    // add area() here\n}\n\nfn main() {\n    let r = Rect { width: 10, height: 5 };\n    println!("Area: {}", r.area());\n}\n`,
          solution: `struct Rect {\n    width: u32,\n    height: u32,\n}\n\nimpl Rect {\n    fn area(&self) -> u32 {\n        self.width * self.height\n    }\n}\n\nfn main() {\n    let r = Rect { width: 10, height: 5 };\n    println!("Area: {}", r.area());\n}\n`,
          expect: ["Area: 50"], starterBroken: true,
        },
        {
          id: "rs-9", title: "Enums & match",
          text: `An **enum** is a value that's one of several **variants**. \`match\` handles each one — and the compiler makes sure you didn't forget any:

~~~
enum Light { Red, Yellow, Green }

fn action(l: Light) -> &'static str {
    match l {
        Light::Red => "stop",
        Light::Yellow => "slow",
        Light::Green => "go",
    }
}
~~~`,
          task: `Finish \`value\` (Penny 1, Nickel 5, Dime 10, Quarter 25) so it prints \`Total: 41 cents\`.`,
          hint: `match coin { Coin::Penny => 1, Coin::Nickel => 5, Coin::Dime => 10, Coin::Quarter => 25 }`,
          starter: `enum Coin {\n    Penny,\n    Nickel,\n    Dime,\n    Quarter,\n}\n\nfn value(coin: &Coin) -> u32 {\n    match coin {\n        Coin::Penny => 1,\n        // finish the other arms\n        _ => 0,\n    }\n}\n\nfn main() {\n    let purse = [Coin::Quarter, Coin::Dime, Coin::Nickel, Coin::Penny];\n    let total: u32 = purse.iter().map(value).sum();\n    println!("Total: {} cents", total);\n}\n`,
          solution: `enum Coin {\n    Penny,\n    Nickel,\n    Dime,\n    Quarter,\n}\n\nfn value(coin: &Coin) -> u32 {\n    match coin {\n        Coin::Penny => 1,\n        Coin::Nickel => 5,\n        Coin::Dime => 10,\n        Coin::Quarter => 25,\n    }\n}\n\nfn main() {\n    let purse = [Coin::Quarter, Coin::Dime, Coin::Nickel, Coin::Penny];\n    let total: u32 = purse.iter().map(value).sum();\n    println!("Total: {} cents", total);\n}\n`,
          expect: ["Total: 41 cents"],
        },
        {
          id: "rs-10", title: "Option: no more null",
          text: `Rust has **no null**. A value that might be missing is an \`Option\`:

~~~
enum Option<T> { Some(T), None }   // built in
~~~

You *must* handle the \`None\` case, so "null crashes" can't happen:

~~~
match find_user(7) {
    Some(name) => println!("Hi {}", name),
    None => println!("No such user"),
}
~~~`,
          task: `Finish \`find\` to return \`Some(index)\` when the target is in the list, else \`None\`. It should print \`Found at 2\` then \`Not found\`.`,
          hint: `for (i, &n) in list.iter().enumerate() { if n == target { return Some(i); } }  then  None  at the end`,
          starter: `fn find(list: &[i32], target: i32) -> Option<usize> {\n    // loop and return Some(i) when found\n    None\n}\n\nfn report(r: Option<usize>) {\n    match r {\n        Some(i) => println!("Found at {}", i),\n        None => println!("Not found"),\n    }\n}\n\nfn main() {\n    let nums = [4, 8, 15, 16, 23];\n    report(find(&nums, 15));\n    report(find(&nums, 99));\n}\n`,
          solution: `fn find(list: &[i32], target: i32) -> Option<usize> {\n    for (i, &n) in list.iter().enumerate() {\n        if n == target {\n            return Some(i);\n        }\n    }\n    None\n}\n\nfn report(r: Option<usize>) {\n    match r {\n        Some(i) => println!("Found at {}", i),\n        None => println!("Not found"),\n    }\n}\n\nfn main() {\n    let nums = [4, 8, 15, 16, 23];\n    report(find(&nums, 15));\n    report(find(&nums, 99));\n}\n`,
          exact: "Found at 2\nNot found",
        },
        {
          id: "rs-11", title: "Vec & iterators",
          text: `\`Vec<T>\` is Rust's growable list. **Iterators** let you chain steps instead of writing loops:

~~~
let nums = vec![1, 2, 3, 4];
let doubled: Vec<i32> = nums.iter().map(|n| n * 2).collect();
let evens = nums.iter().filter(|n| *n % 2 == 0).count();
~~~

\`|n| n * 2\` is a **closure** — a tiny inline function.`,
          task: `Using \`filter\`, \`map\` and \`sum\`: square every **even** number from 1 to 10 and add them up → \`Sum: 220\`.`,
          hint: `nums.iter().filter(|n| *n % 2 == 0).map(|n| n * n).sum()`,
          starter: `fn main() {\n    let nums: Vec<i32> = (1..=10).collect();\n    let total: i32 = 0; // replace with an iterator chain\n    println!("Sum: {}", total);\n}\n`,
          solution: `fn main() {\n    let nums: Vec<i32> = (1..=10).collect();\n    let total: i32 = nums.iter().filter(|n| *n % 2 == 0).map(|n| n * n).sum();\n    println!("Sum: {}", total);\n}\n`,
          expect: ["Sum: 220"], mustUse: ["filter", "map"],
        },
        {
          id: "rs-12", title: "Result & the ? operator",
          text: `Things that can fail return \`Result<T, E>\`: either \`Ok(value)\` or \`Err(problem)\`.

~~~
fn parse_num(s: &str) -> Result<i32, String> {
    s.parse::<i32>().map_err(|_| format!("'{}' is not a number", s))
}
~~~

Inside a function that returns \`Result\`, \`?\` means "if this is an error, return it right now; otherwise give me the value":

~~~
let n = parse_num(s)?;
~~~`,
          task: `Finish \`parse_age\`: use \`?\` on \`parse_num\`, and return an \`Err\` if the age is over 150. Expected: \`Age: 21\`, then \`Error: 'abc' is not a number\`, then \`Error: 200 is too old\`.`,
          hint: `let n = parse_num(s)?; if n > 150 { return Err(format!("{} is too old", n)); } Ok(n)`,
          starter: `fn parse_num(s: &str) -> Result<i32, String> {\n    s.parse::<i32>().map_err(|_| format!("'{}' is not a number", s))\n}\n\nfn parse_age(s: &str) -> Result<i32, String> {\n    // use ? here\n    Ok(0)\n}\n\nfn main() {\n    for input in ["21", "abc", "200"] {\n        match parse_age(input) {\n            Ok(a) => println!("Age: {}", a),\n            Err(e) => println!("Error: {}", e),\n        }\n    }\n}\n`,
          solution: `fn parse_num(s: &str) -> Result<i32, String> {\n    s.parse::<i32>().map_err(|_| format!("'{}' is not a number", s))\n}\n\nfn parse_age(s: &str) -> Result<i32, String> {\n    let n = parse_num(s)?;\n    if n > 150 {\n        return Err(format!("{} is too old", n));\n    }\n    Ok(n)\n}\n\nfn main() {\n    for input in ["21", "abc", "200"] {\n        match parse_age(input) {\n            Ok(a) => println!("Age: {}", a),\n            Err(e) => println!("Error: {}", e),\n        }\n    }\n}\n`,
          exact: "Age: 21\nError: 'abc' is not a number\nError: 200 is too old", mustUse: ["?"],
        },
        {
          id: "rs-13", title: "HashMap",
          text: `\`HashMap<K, V>\` stores key → value pairs. The \`entry\` API is the neat way to count things:

~~~
use std::collections::HashMap;

let mut counts = HashMap::new();
for word in text.split_whitespace() {
    *counts.entry(word).or_insert(0) += 1;
}
~~~

\`or_insert(0)\` gives a \`&mut\` to the value (making it 0 if it's new), and \`*\` lets you change it.`,
          task: `Count the words, then print \`steel: 3\` and \`iron: 2\`.`,
          hint: `*counts.entry(word).or_insert(0) += 1;   then counts["steel"]`,
          starter: `use std::collections::HashMap;\n\nfn main() {\n    let text = "steel iron steel copper iron steel";\n    let mut counts: HashMap<&str, i32> = HashMap::new();\n\n    // count each word here\n\n    println!("steel: {}", counts.get("steel").unwrap_or(&0));\n    println!("iron: {}", counts.get("iron").unwrap_or(&0));\n}\n`,
          solution: `use std::collections::HashMap;\n\nfn main() {\n    let text = "steel iron steel copper iron steel";\n    let mut counts: HashMap<&str, i32> = HashMap::new();\n\n    for word in text.split_whitespace() {\n        *counts.entry(word).or_insert(0) += 1;\n    }\n\n    println!("steel: {}", counts.get("steel").unwrap_or(&0));\n    println!("iron: {}", counts.get("iron").unwrap_or(&0));\n}\n`,
          expect: ["steel: 3", "iron: 2"],
        },
        {
          id: "rs-14", title: "Traits",
          text: `A **trait** is a promise: "any type that implements me has these methods". It's how Rust shares behaviour between types:

~~~
trait Describe {
    fn describe(&self) -> String;
}

impl Describe for Player {
    fn describe(&self) -> String { format!("{} ({} hp)", self.name, self.hp) }
}
~~~

Functions can accept *anything* with a trait: \`fn show(x: &impl Describe)\`.`,
          task: `Implement \`Speak\` for \`Robot\` (returning \`"Beep boop"\`) so it prints \`Dog: Woof\` and \`Robot: Beep boop\`.`,
          hint: `impl Speak for Robot { fn speak(&self) -> String { String::from("Beep boop") } }`,
          starter: `trait Speak {\n    fn speak(&self) -> String;\n}\n\nstruct Dog;\nstruct Robot;\n\nimpl Speak for Dog {\n    fn speak(&self) -> String {\n        String::from("Woof")\n    }\n}\n\n// implement Speak for Robot here\n\nfn introduce(name: &str, s: &impl Speak) {\n    println!("{}: {}", name, s.speak());\n}\n\nfn main() {\n    introduce("Dog", &Dog);\n    introduce("Robot", &Robot);\n}\n`,
          solution: `trait Speak {\n    fn speak(&self) -> String;\n}\n\nstruct Dog;\nstruct Robot;\n\nimpl Speak for Dog {\n    fn speak(&self) -> String {\n        String::from("Woof")\n    }\n}\n\nimpl Speak for Robot {\n    fn speak(&self) -> String {\n        String::from("Beep boop")\n    }\n}\n\nfn introduce(name: &str, s: &impl Speak) {\n    println!("{}: {}", name, s.speak());\n}\n\nfn main() {\n    introduce("Dog", &Dog);\n    introduce("Robot", &Robot);\n}\n`,
          exact: "Dog: Woof\nRobot: Beep boop", starterBroken: true,
        },
      ],
    },
  ];

  // ───────────────────── PROJECT LESSONS inside language tracks ─────────────────────
  const track = (name) => TRACKS.find((t) => t.name === name);

  track("JavaScript").lessons.push({
    id: "js-8", title: "Project: Shopping cart",
    text: `Time to build something. Real apps are just the basics glued together: **an array of objects**, a **loop** (or \`reduce\`), and some **if** logic.

\`reduce\` squashes an array into one value:

~~~
const sum = [1, 2, 3].reduce((acc, n) => acc + n, 0);   // 6
~~~

\`n.toFixed(2)\` formats a number with 2 decimals, like money.`,
    task: `Work out the cart total (price × qty for each item). If it's over $50, take 10% off. Print \`Total: $67.50\`.`,
    hint: `let total = cart.reduce((sum, item) => sum + item.price * item.qty, 0); if (total > 50) total = total * 0.9;`,
    starter: `const cart = [\n    { name: "hammer", price: 25, qty: 1 },\n    { name: "nails", price: 5, qty: 4 },\n    { name: "gloves", price: 15, qty: 2 },\n];\n\nlet total = 0;\n// 1. add up price * qty\n// 2. 10% off if total > 50\n\nconsole.log(\`Total: $\${total.toFixed(2)}\`);\n`,
    solution: `const cart = [\n    { name: "hammer", price: 25, qty: 1 },\n    { name: "nails", price: 5, qty: 4 },\n    { name: "gloves", price: 15, qty: 2 },\n];\n\nlet total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);\nif (total > 50) {\n    total = total * 0.9;\n}\n\nconsole.log(\`Total: $\${total.toFixed(2)}\`);\n`,
    expect: ["Total: $67.50"],
  });

  track("Python").lessons.push(
    {
      id: "py-8", title: "Project: Unit converter",
      text: `A small **utility app**: a function that does one job, used in a loop to print a table.

Celsius → Fahrenheit is \`c * 9 / 5 + 32\`.`,
      task: `Write \`c_to_f(c)\`, then print a table for 0, 25, 50, 75 and 100 in the form \`25C = 77.0F\`.`,
      hint: `def c_to_f(c): return c * 9 / 5 + 32   then   for c in range(0, 101, 25): print(f"{c}C = {c_to_f(c)}F")`,
      starter: `# write c_to_f here\n\n# print the table (range(0, 101, 25) counts by 25s)\n`,
      solution: `def c_to_f(c):\n    return c * 9 / 5 + 32\n\nfor c in range(0, 101, 25):\n    print(f"{c}C = {c_to_f(c)}F")\n`,
      exact: "0C = 32.0F\n25C = 77.0F\n50C = 122.0F\n75C = 167.0F\n100C = 212.0F",
    },
    {
      id: "py-9", title: "Project: Text adventure",
      text: `Let's build a tiny **game engine**. The map is a dict of rooms; each room maps a direction to the next room:

~~~
rooms = {"hall": {"north": "armory"}, ...}
rooms["hall"].get("north")   # "armory"
rooms["hall"].get("west")    # None — no exit that way
~~~

Real games read commands from the keyboard; here they come from a list so you can test it.`,
      task: `Walk through \`commands\`. For each one: if the room has that exit, move and print \`You are in the <room>\`, else print \`You can't go that way\`. When you reach the vault, print \`You found the treasure!\`.`,
      hint: `nxt = rooms[here].get(cmd)  →  if nxt: here = nxt; print(...)  else: print("You can't go that way")`,
      starter: `rooms = {\n    "hall": {"north": "armory"},\n    "armory": {"south": "hall", "east": "vault"},\n    "vault": {},\n}\ncommands = ["north", "west", "east"]\nhere = "hall"\n\nfor cmd in commands:\n    pass  # your game logic\n`,
      solution: `rooms = {\n    "hall": {"north": "armory"},\n    "armory": {"south": "hall", "east": "vault"},\n    "vault": {},\n}\ncommands = ["north", "west", "east"]\nhere = "hall"\n\nfor cmd in commands:\n    nxt = rooms[here].get(cmd)\n    if nxt:\n        here = nxt\n        print(f"You are in the {here}")\n        if here == "vault":\n            print("You found the treasure!")\n    else:\n        print("You can't go that way")\n`,
      exact: "You are in the armory\nYou can't go that way\nYou are in the vault\nYou found the treasure!",
    }
  );

  track("Rust").lessons.push(
    {
      id: "rs-15", title: "Project: Inventory tracker",
      text: `Your first Rust **utility app**. Structs hold the data, a \`Vec\` holds the items, and iterators answer questions about them.

Money tip: store cents as whole numbers (\`u32\`) to avoid rounding bugs, then format with \`{:.2}\`:

~~~
println!("\${:.2}", cents as f64 / 100.0);
~~~`,
      task: `Finish \`total_value\` (sum of qty × price) and \`low_stock\` (names with qty < 3). It should print \`Total value: $80.00\` and \`Low stock: sword, shield\`.`,
      hint: `items.iter().map(|i| i.qty * i.price_cents).sum()   and   items.iter().filter(|i| i.qty < 3).map(|i| i.name.as_str()).collect()`,
      starter: `struct Item {\n    name: String,\n    qty: u32,\n    price_cents: u32,\n}\n\nfn total_value(items: &[Item]) -> u32 {\n    0 // fix me\n}\n\nfn low_stock(items: &[Item]) -> Vec<&str> {\n    Vec::new() // fix me\n}\n\nfn main() {\n    let items = vec![\n        Item { name: "sword".to_string(), qty: 2, price_cents: 1500 },\n        Item { name: "shield".to_string(), qty: 1, price_cents: 2500 },\n        Item { name: "potion".to_string(), qty: 10, price_cents: 250 },\n    ];\n    println!("Total value: \${:.2}", total_value(&items) as f64 / 100.0);\n    println!("Low stock: {}", low_stock(&items).join(", "));\n}\n`,
      solution: `struct Item {\n    name: String,\n    qty: u32,\n    price_cents: u32,\n}\n\nfn total_value(items: &[Item]) -> u32 {\n    items.iter().map(|i| i.qty * i.price_cents).sum()\n}\n\nfn low_stock(items: &[Item]) -> Vec<&str> {\n    items.iter().filter(|i| i.qty < 3).map(|i| i.name.as_str()).collect()\n}\n\nfn main() {\n    let items = vec![\n        Item { name: "sword".to_string(), qty: 2, price_cents: 1500 },\n        Item { name: "shield".to_string(), qty: 1, price_cents: 2500 },\n        Item { name: "potion".to_string(), qty: 10, price_cents: 250 },\n    ];\n    println!("Total value: \${:.2}", total_value(&items) as f64 / 100.0);\n    println!("Low stock: {}", low_stock(&items).join(", "));\n}\n`,
      expect: ["Total value: $80.00", "Low stock: sword, shield"],
    },
    {
      id: "rs-16", title: "Project: Dice battle game",
      text: `A turn-based **game**! Games need randomness. Rust's standard library has no random numbers, so here's a tiny generator (an *LCG*) — the same trick old consoles used:

~~~
fn next(&mut self) -> u64 {
    self.state = self.state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
    self.state >> 33
}
~~~

\`wrapping_mul\` lets the number overflow on purpose instead of crashing. Same seed → same "random" game every time, which makes it testable.`,
      task: `Write the battle \`loop\`: each round the hero hits the goblin for a d6 roll, then (if the goblin is still up) the goblin hits back. Print each round like \`Round 1: hero hits for 4, goblin hits for 2\`. When someone drops to 0, print \`Hero wins!\` or \`Goblin wins!\` and \`break\`.`,
      hint: `loop { round += 1; let h = rng.roll(6); goblin -= h; if goblin <= 0 { println!(...); println!("Hero wins!"); break; } let g = rng.roll(6); hero -= g; ... }`,
      starter: `struct Rng {\n    state: u64,\n}\n\nimpl Rng {\n    fn next(&mut self) -> u64 {\n        self.state = self.state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);\n        self.state >> 33\n    }\n    fn roll(&mut self, sides: u64) -> i32 {\n        (self.next() % sides + 1) as i32\n    }\n}\n\nfn main() {\n    let mut rng = Rng { state: 2079 };\n    let mut hero = 20;\n    let mut goblin = 15;\n    let mut round = 0;\n\n    // battle loop here\n\n    println!("Hero HP left: {}, goblin HP left: {}", hero, goblin);\n}\n`,
      solution: `struct Rng {\n    state: u64,\n}\n\nimpl Rng {\n    fn next(&mut self) -> u64 {\n        self.state = self.state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);\n        self.state >> 33\n    }\n    fn roll(&mut self, sides: u64) -> i32 {\n        (self.next() % sides + 1) as i32\n    }\n}\n\nfn main() {\n    let mut rng = Rng { state: 2079 };\n    let mut hero = 20;\n    let mut goblin = 15;\n    let mut round = 0;\n\n    loop {\n        round += 1;\n        let h = rng.roll(6);\n        goblin -= h;\n        if goblin <= 0 {\n            println!("Round {}: hero hits for {}", round, h);\n            println!("Hero wins!");\n            break;\n        }\n        let g = rng.roll(6);\n        hero -= g;\n        println!("Round {}: hero hits for {}, goblin hits for {}", round, h, g);\n        if hero <= 0 {\n            println!("Goblin wins!");\n            break;\n        }\n    }\n\n    println!("Hero HP left: {}, goblin HP left: {}", hero, goblin);\n}\n`,
      expect: ["Round 1: hero hits for", " wins!"], mustUse: ["loop", "break"],
    },
    {
      id: "rs-17", title: "Project: Word counter tool",
      text: `Command-line tools are where Rust shines (\`ripgrep\`, \`bat\` and \`fd\` are all Rust). Let's build a mini \`wc\`:

- \`text.lines().count()\` → lines
- \`text.split_whitespace().count()\` → words
- \`text.chars().count()\` → characters
- \`.max_by_key(|w| w.len())\` → the longest word (it returns an \`Option\`!)`,
      task: `Print \`Lines: 3\`, \`Words: 11\`, \`Characters: 55\` and \`Longest word: anything\`.`,
      hint: `let longest = text.split_whitespace().max_by_key(|w| w.len()).unwrap_or("");`,
      starter: `fn main() {\n    let text = "Rust is fast\\nRust is safe\\nLearn Rust and build anything";\n\n    // count lines, words, chars and find the longest word\n}\n`,
      solution: `fn main() {\n    let text = "Rust is fast\\nRust is safe\\nLearn Rust and build anything";\n\n    let lines = text.lines().count();\n    let words = text.split_whitespace().count();\n    let chars = text.chars().count();\n    let longest = text.split_whitespace().max_by_key(|w| w.len()).unwrap_or("");\n\n    println!("Lines: {}", lines);\n    println!("Words: {}", words);\n    println!("Characters: {}", chars);\n    println!("Longest word: {}", longest);\n}\n`,
      expect: ["Lines: 3", "Words: 11", "Characters: 55", "Longest word: anything"],
    }
  );

  // ───────────────────────────── LEVEL 10 · PROJECTS ─────────────────────────────
  const page = (body, script) => `<!-- HTML -->\n${body}\n\n<style>\n  body { background: #0d0f12; color: #d8dee5; font-family: Consolas, monospace; padding: 20px; }\n  button { background: #2b323b; color: #fff; border: 1px solid #000; padding: 8px 14px; border-radius: 4px; cursor: pointer; font-family: inherit; }\n  input { background: #050607; color: #fff; border: 1px solid #3a424d; padding: 7px; border-radius: 4px; font-family: inherit; }\n</style>\n\n<script>\n${script}\n</script>\n`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const click = (doc, sel) => { const b = doc.querySelector(sel); if (!b) throw new Error(`missing ${sel}`); b.click(); };
  const setVal = (doc, sel, v) => { const i = doc.querySelector(sel); if (!i) throw new Error(`missing ${sel}`); i.value = v; i.dispatchEvent(new Event("input")); };
  const txt = (doc, sel) => (doc.querySelector(sel) || { textContent: "" }).textContent;

  TRACKS.push({
    name: "Projects", sub: "Build real apps & games", kind: "html", scripts: true, lang: "html", file: "app.html",
    lessons: [
      {
        id: "pj-1", title: "Click counter app",
        text: `Real apps = **HTML** (what's on screen) + **CSS** (how it looks) + **JavaScript** (what it does).

JavaScript finds elements and reacts to **events**:

~~~
const btn = document.querySelector("#add");
btn.addEventListener("click", () => {
  // runs every time the button is clicked
});
~~~

Change what's shown with \`element.textContent = ...\`. Click the buttons in the preview to try your app!`,
        task: `Make **+1** add one to the count, and **Reset** set it back to 0.`,
        hint: `count = count + 1; countEl.textContent = count;  — and in reset: count = 0; countEl.textContent = 0;`,
        starter: page(`<h1>Counter</h1>\n<p>Count: <span id="count">0</span></p>\n<button id="add">+1</button>\n<button id="reset">Reset</button>`,
          `let count = 0;\nconst countEl = document.querySelector("#count");\n\ndocument.querySelector("#add").addEventListener("click", () => {\n    // add one and show it\n});\n\ndocument.querySelector("#reset").addEventListener("click", () => {\n    // back to zero\n});`),
        solution: page(`<h1>Counter</h1>\n<p>Count: <span id="count">0</span></p>\n<button id="add">+1</button>\n<button id="reset">Reset</button>`,
          `let count = 0;\nconst countEl = document.querySelector("#count");\n\ndocument.querySelector("#add").addEventListener("click", () => {\n    count = count + 1;\n    countEl.textContent = count;\n});\n\ndocument.querySelector("#reset").addEventListener("click", () => {\n    count = 0;\n    countEl.textContent = count;\n});`),
        check: (d) => {
          click(d, "#add"); click(d, "#add"); click(d, "#add");
          if (txt(d, "#count").trim() !== "3") return "After 3 clicks the count should show 3";
          click(d, "#reset");
          return txt(d, "#count").trim() === "0" || "Reset should set the count back to 0";
        },
      },
      {
        id: "pj-2", title: "Tip calculator",
        text: `A **utility app**. Read numbers from inputs — \`input.value\` is always text, so convert it:

~~~
const bill = Number(document.querySelector("#bill").value);
~~~

Then do the math and show the result.`,
        task: `When **Calculate** is clicked, show \`Total: $60.00\` for a $50 bill with a 20% tip (bill + bill × tip ÷ 100).`,
        hint: `const total = bill + bill * tip / 100; result.textContent = "Total: $" + total.toFixed(2);`,
        starter: page(`<h1>Tip Calculator</h1>\n<p>Bill: <input id="bill" value="50"></p>\n<p>Tip %: <input id="tip" value="20"></p>\n<button id="calc">Calculate</button>\n<h2 id="result"></h2>`,
          `document.querySelector("#calc").addEventListener("click", () => {\n    const bill = Number(document.querySelector("#bill").value);\n    const tip = Number(document.querySelector("#tip").value);\n    // work out the total and show it in #result\n});`),
        solution: page(`<h1>Tip Calculator</h1>\n<p>Bill: <input id="bill" value="50"></p>\n<p>Tip %: <input id="tip" value="20"></p>\n<button id="calc">Calculate</button>\n<h2 id="result"></h2>`,
          `document.querySelector("#calc").addEventListener("click", () => {\n    const bill = Number(document.querySelector("#bill").value);\n    const tip = Number(document.querySelector("#tip").value);\n    const total = bill + bill * tip / 100;\n    document.querySelector("#result").textContent = "Total: $" + total.toFixed(2);\n});`),
        check: (d) => {
          setVal(d, "#bill", "50"); setVal(d, "#tip", "20"); click(d, "#calc");
          if (!txt(d, "#result").includes("60.00")) return "For $50 + 20% the result should show Total: $60.00";
          setVal(d, "#bill", "80"); setVal(d, "#tip", "15"); click(d, "#calc");
          return txt(d, "#result").includes("92.00") || "It should work for any numbers ($80 + 15% = $92.00)";
        },
      },
      {
        id: "pj-3", title: "To-do list app",
        text: `Apps often **create** elements on the fly:

~~~
const li = document.createElement("li");
li.textContent = "Forge a sword";
list.appendChild(li);
~~~

Bonus ideas once it works: click an item to cross it out (\`li.style.textDecoration = "line-through"\`), or a delete button.`,
        task: `When **Add** is clicked, add the input's text to the list as a new \`<li>\` and clear the input. Ignore empty input.`,
        hint: `if (input.value.trim() === "") return; … list.appendChild(li); input.value = "";`,
        starter: page(`<h1>To-Do</h1>\n<input id="task" placeholder="What needs doing?">\n<button id="addTask">Add</button>\n<ul id="list"></ul>`,
          `const input = document.querySelector("#task");\nconst list = document.querySelector("#list");\n\ndocument.querySelector("#addTask").addEventListener("click", () => {\n    // make an <li>, put it in the list, clear the input\n});`),
        solution: page(`<h1>To-Do</h1>\n<input id="task" placeholder="What needs doing?">\n<button id="addTask">Add</button>\n<ul id="list"></ul>`,
          `const input = document.querySelector("#task");\nconst list = document.querySelector("#list");\n\ndocument.querySelector("#addTask").addEventListener("click", () => {\n    if (input.value.trim() === "") return;\n    const li = document.createElement("li");\n    li.textContent = input.value;\n    li.addEventListener("click", () => (li.style.textDecoration = "line-through"));\n    list.appendChild(li);\n    input.value = "";\n});`),
        check: (d) => {
          setVal(d, "#task", "Forge a sword"); click(d, "#addTask");
          setVal(d, "#task", "Learn Rust"); click(d, "#addTask");
          if (d.querySelector("#task").value !== "") return "Clear the input after adding";
          setVal(d, "#task", "   "); click(d, "#addTask");
          const items = [...d.querySelectorAll("#list li")].map((li) => li.textContent);
          if (items.length !== 2) return `Expected 2 items (and empty input ignored), got ${items.length}`;
          return items[1].includes("Learn Rust") || "Each new <li> should contain the typed text";
        },
      },
      {
        id: "pj-4", title: "Game: Guess the number",
        text: `Your first **game**! \`Math.random()\` gives a number from 0 to just under 1, so this picks 1–100:

~~~
const secret = Math.floor(Math.random() * 100) + 1;
~~~

Count the guesses too — that's your score.`,
        task: `When **Guess** is clicked, show \`Too low!\`, \`Too high!\` or \`Correct! You got it in N guesses\` in \`#feedback\`.`,
        hint: `if (guess < secret) … "Too low!"  else if (guess > secret) … "Too high!"  else … "Correct!"`,
        starter: page(`<h1>Guess the Number</h1>\n<p>I'm thinking of a number from 1 to 100.</p>\n<input id="guess" type="number">\n<button id="go">Guess</button>\n<h2 id="feedback"></h2>`,
          `const secret = Math.floor(Math.random() * 100) + 1;\nlet guesses = 0;\n\ndocument.querySelector("#go").addEventListener("click", () => {\n    const guess = Number(document.querySelector("#guess").value);\n    guesses++;\n    const feedback = document.querySelector("#feedback");\n    // compare guess with secret\n});`),
        solution: page(`<h1>Guess the Number</h1>\n<p>I'm thinking of a number from 1 to 100.</p>\n<input id="guess" type="number">\n<button id="go">Guess</button>\n<h2 id="feedback"></h2>`,
          `const secret = Math.floor(Math.random() * 100) + 1;\nlet guesses = 0;\n\ndocument.querySelector("#go").addEventListener("click", () => {\n    const guess = Number(document.querySelector("#guess").value);\n    guesses++;\n    const feedback = document.querySelector("#feedback");\n    if (guess < secret) {\n        feedback.textContent = "Too low!";\n    } else if (guess > secret) {\n        feedback.textContent = "Too high!";\n    } else {\n        feedback.textContent = \`Correct! You got it in \${guesses} guesses\`;\n    }\n});`),
        check: (d, w) => {
          const s = w.eval("secret");
          setVal(d, "#guess", String(s - 1)); click(d, "#go");
          if (!/low/i.test(txt(d, "#feedback"))) return "A guess below the secret should say Too low!";
          setVal(d, "#guess", String(s + 1)); click(d, "#go");
          if (!/high/i.test(txt(d, "#feedback"))) return "A guess above the secret should say Too high!";
          setVal(d, "#guess", String(s)); click(d, "#go");
          if (!/correct/i.test(txt(d, "#feedback"))) return "The right guess should say Correct!";
          return txt(d, "#feedback").includes("3") || "Show how many guesses it took";
        },
      },
      {
        id: "pj-5", title: "Game: Rock, paper, scissors",
        text: `Games need **rules**. Store who-beats-who in an object instead of a pile of ifs:

~~~
const beats = { rock: "scissors", paper: "rock", scissors: "paper" };
if (beats[player] === computer) { /* player wins */ }
~~~

Pick the computer's move from an array: \`moves[Math.floor(Math.random() * 3)]\`.`,
        task: `Finish \`play(move)\`: show \`You win!\`, \`You lose!\` or \`Draw!\` in \`#result\` and keep \`#score\` up to date as \`Wins: X  Losses: Y\`.`,
        hint: `if (move === computer) result = "Draw!"; else if (beats[move] === computer) { result = "You win!"; wins++; } else { result = "You lose!"; losses++; }`,
        starter: page(`<h1>Rock · Paper · Scissors</h1>\n<button id="rock">🪨 Rock</button>\n<button id="paper">📄 Paper</button>\n<button id="scissors">✂️ Scissors</button>\n<h2 id="result"></h2>\n<p id="score">Wins: 0  Losses: 0</p>`,
          `const moves = ["rock", "paper", "scissors"];\nconst beats = { rock: "scissors", paper: "rock", scissors: "paper" };\nlet wins = 0;\nlet losses = 0;\n\nfunction play(move) {\n    const computer = moves[Math.floor(Math.random() * 3)];\n    // decide who won, update #result and #score\n}\n\nmoves.forEach((m) => document.querySelector("#" + m).addEventListener("click", () => play(m)));`),
        solution: page(`<h1>Rock · Paper · Scissors</h1>\n<button id="rock">🪨 Rock</button>\n<button id="paper">📄 Paper</button>\n<button id="scissors">✂️ Scissors</button>\n<h2 id="result"></h2>\n<p id="score">Wins: 0  Losses: 0</p>`,
          `const moves = ["rock", "paper", "scissors"];\nconst beats = { rock: "scissors", paper: "rock", scissors: "paper" };\nlet wins = 0;\nlet losses = 0;\n\nfunction play(move) {\n    const computer = moves[Math.floor(Math.random() * 3)];\n    let result;\n    if (move === computer) {\n        result = "Draw!";\n    } else if (beats[move] === computer) {\n        result = "You win!";\n        wins++;\n    } else {\n        result = "You lose!";\n        losses++;\n    }\n    document.querySelector("#result").textContent = \`You: \${move} · CPU: \${computer} → \${result}\`;\n    document.querySelector("#score").textContent = \`Wins: \${wins}  Losses: \${losses}\`;\n}\n\nmoves.forEach((m) => document.querySelector("#" + m).addEventListener("click", () => play(m)));`),
        check: (d) => {
          let w = 0, l = 0;
          for (let i = 0; i < 30; i++) {
            click(d, ["#rock", "#paper", "#scissors"][i % 3]);
            const r = txt(d, "#result");
            if (/win/i.test(r)) w++; else if (/lose/i.test(r)) l++; else if (!/draw/i.test(r)) return "#result should say You win!, You lose! or Draw!";
          }
          const s = txt(d, "#score").replace(/\s+/g, " ");
          return (s.includes(`Wins: ${w}`) && s.includes(`Losses: ${l}`)) || `After 30 games #score should read Wins: ${w} Losses: ${l}, it says "${s}"`;
        },
      },
      {
        id: "pj-6", title: "Game: Bouncing ball",
        text: `Action games draw on a \`<canvas>\` many times a second. The **game loop**:

~~~
function frame() {
  update();   // move things
  draw();     // clear the canvas and redraw
  requestAnimationFrame(frame);   // ~60 times a second
}
~~~

To bounce, flip the speed when the ball hits a wall: \`if (x < r || x > width - r) dx = -dx;\``,
        task: `Make the ball move and bounce off all four walls. Then make it yours: change colors, add a second ball, or make clicks speed it up!`,
        hint: `In update(): x += dx; y += dy; then flip dx at the left/right walls and dy at the top/bottom walls.`,
        starter: page(`<h1>Bounce</h1>\n<canvas id="game" width="400" height="250" style="background:#050607;border:1px solid #3a424d"></canvas>`,
          `const c = document.querySelector("#game");\nconst ctx = c.getContext("2d");\nlet x = 60, y = 60, dx = 3, dy = 2;\nconst r = 14;\n\nfunction update() {\n    // move the ball and bounce off the walls\n}\n\nfunction draw() {\n    ctx.clearRect(0, 0, c.width, c.height);\n    ctx.beginPath();\n    ctx.arc(x, y, r, 0, Math.PI * 2);\n    ctx.fillStyle = "#9fb4c9";\n    ctx.fill();\n}\n\nfunction frame() {\n    update();\n    draw();\n    requestAnimationFrame(frame);\n}\nframe();`),
        solution: page(`<h1>Bounce</h1>\n<canvas id="game" width="400" height="250" style="background:#050607;border:1px solid #3a424d"></canvas>`,
          `const c = document.querySelector("#game");\nconst ctx = c.getContext("2d");\nlet x = 60, y = 60, dx = 3, dy = 2;\nconst r = 14;\n\nfunction update() {\n    x += dx;\n    y += dy;\n    if (x < r || x > c.width - r) dx = -dx;\n    if (y < r || y > c.height - r) dy = -dy;\n}\n\nfunction draw() {\n    ctx.clearRect(0, 0, c.width, c.height);\n    ctx.beginPath();\n    ctx.arc(x, y, r, 0, Math.PI * 2);\n    ctx.fillStyle = "#9fb4c9";\n    ctx.fill();\n}\n\nfunction frame() {\n    update();\n    draw();\n    requestAnimationFrame(frame);\n}\nframe();`),
        check: async (d, w) => {
          const x0 = w.eval("x"), y0 = w.eval("y");
          await sleep(400);
          const x1 = w.eval("x"), y1 = w.eval("y");
          if (x1 === x0 && y1 === y0) return "The ball isn't moving yet — change x and y in update()";
          // force it near a wall and see it come back
          w.eval("x = c.width - r - 1; dx = Math.abs(dx);");
          await sleep(300);
          if (w.eval("dx") >= 0 || w.eval("x") > w.eval("c.width")) return "The ball should bounce off the right wall";
          w.eval("y = c.height - r - 1; dy = Math.abs(dy);");
          await sleep(300);
          return (w.eval("dy") < 0 && w.eval("y") <= w.eval("c.height")) || "The ball should bounce off the bottom wall";
        },
      },
    ],
  });

  // ───────────────────── INPUT LESSONS (use the ⌨ Input box) ─────────────────────
  const py = track("Python").lessons;
  py.splice(py.findIndex((l) => l.id === "py-8"), 0, {
    id: "py-10", title: "Reading input",
    text: `Real programs ask questions. \`input()\` waits for the user to type a line and gives it back as **text**:

~~~
name = input("What's your name? ")
age = int(input("Age? "))      # int() turns "20" into 20
~~~

In CodeForge, what the user types goes in the **⌨ Input** box under the editor — one answer per line. It's already filled in for this lesson; try changing it!`,
    task: `Read a name and an age, then print \`Hi Noah, next year you'll be 21\` (using the input \`Noah\` and \`20\`).`,
    hint: `name = input()   age = int(input())   print(f"Hi {name}, next year you'll be {age + 1}")`,
    starter: `name = input("Name? ")\n# read the age too, and turn it into a number\n\n`,
    solution: `name = input("Name? ")\nage = int(input("Age? "))\nprint(f"Hi {name}, next year you'll be {age + 1}")\n`,
    stdin: "Noah\n20",
    expect: ["Hi Noah, next year you'll be 21"], mustUse: ["input("],
  });
  py.push({
    id: "py-11", title: "Project: Guessing game",
    text: `Put it together into a **game loop**: keep asking until the player gets it right.

~~~
while True:
    guess = int(input("Guess: "))
    if guess == secret:
        break
~~~

\`break\` jumps out of the loop. The Input box has three guesses ready — add your own lines to play!`,
    task: `Secret is 37. For each guess print \`Too high!\` or \`Too low!\`; when it's right print \`Correct! You got it in N guesses\` and stop.`,
    hint: `Count guesses with tries += 1 inside the loop, and compare guess with secret.`,
    starter: `secret = 37\ntries = 0\n\nwhile True:\n    guess = int(input("Guess: "))\n    tries += 1\n    # compare and give a hint, break when correct\n    break  # remove this\n`,
    solution: `secret = 37\ntries = 0\n\nwhile True:\n    guess = int(input("Guess: "))\n    tries += 1\n    if guess > secret:\n        print("Too high!")\n    elif guess < secret:\n        print("Too low!")\n    else:\n        print(f"Correct! You got it in {tries} guesses")\n        break\n`,
    stdin: "50\n25\n37",
    expect: ["Too high!", "Too low!", "Correct! You got it in 3 guesses"],
  });

  const rs = track("Rust").lessons;
  rs.splice(rs.findIndex((l) => l.id === "rs-15"), 0, {
    id: "rs-18", title: "Reading input",
    text: `Reading what the user types is a bit more hands-on in Rust — and it uses everything you've learned: \`mut\`, borrowing, and \`Result\`.

~~~
use std::io;

let mut line = String::new();
io::stdin().read_line(&mut line).expect("couldn't read");
let n: i32 = line.trim().parse().expect("not a number");
~~~

- \`read_line(&mut line)\` **borrows** your String mutably and appends the typed line (including the Enter at the end).
- \`.trim()\` strips that newline off before parsing.

Answers come from the **⌨ Input** box, one per line.`,
    task: `Read a name, then a number. Print \`Hello, Noah! 7 doubled is 14\` (using the input \`Noah\` and \`7\`).`,
    hint: `Make a second String for the number, read_line into it, then let n: i32 = num.trim().parse().expect("number");`,
    starter: `use std::io;\n\nfn main() {\n    let mut name = String::new();\n    io::stdin().read_line(&mut name).expect("couldn't read");\n    let name = name.trim();\n\n    // read a number the same way, then print the message\n    println!("Hello, {}!", name);\n}\n`,
    solution: `use std::io;\n\nfn main() {\n    let mut name = String::new();\n    io::stdin().read_line(&mut name).expect("couldn't read");\n    let name = name.trim();\n\n    let mut num = String::new();\n    io::stdin().read_line(&mut num).expect("couldn't read");\n    let n: i32 = num.trim().parse().expect("not a number");\n\n    println!("Hello, {}! {} doubled is {}", name, n, n * 2);\n}\n`,
    stdin: "Noah\n7",
    expect: ["Hello, Noah! 7 doubled is 14"], mustUse: ["read_line"],
  });
  rs.push({
    id: "rs-19", title: "Project: Guessing game",
    text: `The guessing game is the very first project in *The Rust Programming Language* book — now you can build it yourself.

\`stdin().lines()\` gives you an iterator over every line typed, each one a \`Result<String>\`:

~~~
for line in io::stdin().lines() {
    let line = line.expect("read error");
    let guess: u32 = match line.trim().parse() {
        Ok(n) => n,
        Err(_) => { println!("That's not a number!"); continue; }
    };
}
~~~

\`match\` on the parse result means bad input doesn't crash the game. \`std::cmp::Ordering\` gives you \`Less\`, \`Greater\` and \`Equal\` for comparing.`,
    task: `Secret is 37. Skip bad input with \`That's not a number!\`, print \`Too small!\` / \`Too big!\`, and on the right guess print \`You win in N guesses!\` and \`break\`.`,
    hint: `match guess.cmp(&secret) { Ordering::Less => println!("Too small!"), Ordering::Greater => println!("Too big!"), Ordering::Equal => { println!(...); break; } }`,
    starter: `use std::cmp::Ordering;\nuse std::io;\n\nfn main() {\n    let secret: u32 = 37;\n    let mut tries = 0;\n\n    for line in io::stdin().lines() {\n        let line = line.expect("read error");\n        // parse the guess (skip bad input), count it, compare with secret\n        println!("You typed {}", line.trim());\n    }\n}\n`,
    solution: `use std::cmp::Ordering;\nuse std::io;\n\nfn main() {\n    let secret: u32 = 37;\n    let mut tries = 0;\n\n    for line in io::stdin().lines() {\n        let line = line.expect("read error");\n        let guess: u32 = match line.trim().parse() {\n            Ok(n) => n,\n            Err(_) => {\n                println!("That's not a number!");\n                continue;\n            }\n        };\n        tries += 1;\n        match guess.cmp(&secret) {\n            Ordering::Less => println!("Too small!"),\n            Ordering::Greater => println!("Too big!"),\n            Ordering::Equal => {\n                println!("You win in {} guesses!", tries);\n                break;\n            }\n        }\n    }\n}\n`,
    stdin: "50\nbanana\n20\n37",
    expect: ["Too big!", "That's not a number!", "Too small!", "You win in 3 guesses!"], mustUse: ["cmp"],
  });

  window.TRACKS = TRACKS;
})();
