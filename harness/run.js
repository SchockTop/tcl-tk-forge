// Self-testing harness for the tcl-tk-forge TextMate grammar.
//
// What it does:
//   1. Loads the grammar and tokenises every file in ./corpus/*.tcl using
//      the exact tokeniser VS Code uses (vscode-textmate + vscode-oniguruma).
//   2. For each file it produces:
//        - ANSI-coloured terminal output so I can read the highlighting,
//        - an HTML preview (harness/out/preview.html) for the user,
//        - a JSON scope-trace per line (harness/out/<file>.json).
//   3. Loads ./assertions/*.json and checks that scopes at specific
//      [line, col] positions include/exclude the named scope fragment.
//      Each assertion carries a `painPoint` tag mapped to REQUIREMENTS.md
//      so the summary is readable as "which pain points does v0 cover".
//
// Usage:
//   node run.js           -> run everything, print ANSI + assertion report
//   node run.js --html    -> also write out/preview.html
//   node run.js --json    -> also dump out/<file>.json scope traces

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import onigurumaNs from "vscode-oniguruma";
import vsctmNs from "vscode-textmate";
const oniguruma = onigurumaNs.default ?? onigurumaNs;
const vsctm = vsctmNs.default ?? vsctmNs;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const GRAMMAR_PATH = path.join(ROOT, "extension", "syntaxes", "tcl.tmLanguage.json");
const CORPUS_DIR = path.join(__dirname, "corpus");
const ASSERT_DIR = path.join(__dirname, "assertions");
const OUT_DIR = path.join(__dirname, "out");

const args = new Set(process.argv.slice(2));
const WANT_HTML = args.has("--html") || args.has("--all");
const WANT_JSON = args.has("--json") || args.has("--all");

// --- Oniguruma bootstrap -----------------------------------------------------
const wasmPath = path.join(
  __dirname,
  "node_modules",
  "vscode-oniguruma",
  "release",
  "onig.wasm"
);
const wasmBin = fs.readFileSync(wasmPath).buffer;
await oniguruma.loadWASM(wasmBin);

const registry = new vsctm.Registry({
  onigLib: Promise.resolve({
    createOnigScanner: (sources) => new oniguruma.OnigScanner(sources),
    createOnigString: (s) => new oniguruma.OnigString(s),
  }),
  loadGrammar: async (scopeName) => {
    if (scopeName === "source.tcl") {
      const raw = fs.readFileSync(GRAMMAR_PATH, "utf8");
      return vsctm.parseRawGrammar(raw, GRAMMAR_PATH);
    }
    return null;
  },
});

const grammar = await registry.loadGrammar("source.tcl");
if (!grammar) throw new Error("Failed to load source.tcl grammar.");

// --- Scope -> color mapping (simplified VS Code Dark+ palette) --------------
// Ordered: first match wins. Keep the mapping loose so future scopes still
// render sensibly.
const SCOPE_COLORS = [
  ["comment",                { ansi: "\x1b[90m",        hex: "#6a9955", italic: true }],
  ["string",                 { ansi: "\x1b[38;5;173m",  hex: "#ce9178" }],
  ["constant.character.escape", { ansi: "\x1b[38;5;216m", hex: "#d7ba7d" }],
  ["constant.numeric",       { ansi: "\x1b[38;5;149m",  hex: "#b5cea8" }],
  ["entity.name.function",   { ansi: "\x1b[38;5;221m",  hex: "#dcdcaa" }],
  ["entity.name.namespace",  { ansi: "\x1b[38;5;79m",   hex: "#4ec9b0" }],
  ["entity.name.package",    { ansi: "\x1b[38;5;79m",   hex: "#4ec9b0" }],
  ["storage.type",           { ansi: "\x1b[38;5;81m",   hex: "#569cd6" }],
  ["keyword.control.exception", { ansi: "\x1b[38;5;170m", hex: "#c586c0" }],
  ["keyword.control",        { ansi: "\x1b[38;5;170m",  hex: "#c586c0" }],
  ["keyword.declaration",    { ansi: "\x1b[38;5;81m",   hex: "#569cd6" }],
  ["keyword.other",          { ansi: "\x1b[38;5;170m",  hex: "#c586c0" }],
  ["keyword.operator",       { ansi: "\x1b[38;5;253m",  hex: "#d4d4d4" }],
  ["support.function.tk",    { ansi: "\x1b[38;5;117m",  hex: "#4fc1ff" }],
  ["support.function.builtin", { ansi: "\x1b[38;5;117m", hex: "#4fc1ff" }],
  ["support.function",       { ansi: "\x1b[38;5;117m",  hex: "#4fc1ff" }],
  ["variable.other.array",   { ansi: "\x1b[38;5;111m",  hex: "#9cdcfe" }],
  ["variable.parameter.option", { ansi: "\x1b[38;5;216m", hex: "#d7ba7d" }],
  ["variable.parameter",     { ansi: "\x1b[38;5;216m",  hex: "#d7ba7d" }],
  ["variable.other",         { ansi: "\x1b[38;5;111m",  hex: "#9cdcfe" }],
  ["variable",               { ansi: "\x1b[38;5;111m",  hex: "#9cdcfe" }],
  ["punctuation.definition.variable", { ansi: "\x1b[38;5;111m", hex: "#9cdcfe" }],
  ["punctuation",            { ansi: "\x1b[38;5;244m",  hex: "#808080" }],
  ["meta.expression",        { ansi: "\x1b[38;5;253m",  hex: "#d4d4d4" }],
];

const RESET = "\x1b[0m";

function pickColor(scopes) {
  // scopes is the token's stack — deeper scopes are more specific. Walk from
  // the deepest backwards and pick the first that matches our table.
  for (let i = scopes.length - 1; i >= 0; i--) {
    const s = scopes[i];
    for (const [prefix, color] of SCOPE_COLORS) {
      if (s.startsWith(prefix)) return color;
    }
  }
  return { ansi: "", hex: "#d4d4d4" };
}

// --- Tokenisation ------------------------------------------------------------
function tokenizeFile(text) {
  const lines = text.split(/\r?\n/);
  let ruleStack = vsctm.INITIAL;
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const r = grammar.tokenizeLine(line, ruleStack);
    result.push({ line, tokens: r.tokens });
    ruleStack = r.ruleStack;
  }
  return result;
}

// --- Renderers ---------------------------------------------------------------
function renderAnsi(tokenized, fileName) {
  const header = `\x1b[1m\x1b[97m── ${fileName} ${"─".repeat(Math.max(0, 60 - fileName.length))}${RESET}\n`;
  const lineNoW = String(tokenized.length).length;
  const body = tokenized
    .map(({ line, tokens }, idx) => {
      const lineNo = String(idx + 1).padStart(lineNoW, " ");
      let out = `\x1b[90m${lineNo}\x1b[0m  `;
      for (const t of tokens) {
        const slice = line.slice(t.startIndex, t.endIndex);
        const color = pickColor(t.scopes);
        const italic = color.italic ? "\x1b[3m" : "";
        out += `${color.ansi}${italic}${slice}${RESET}`;
      }
      return out;
    })
    .join("\n");
  return header + body + "\n";
}

function renderHtml(allFiles) {
  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const parts = [
    `<!doctype html><html><head><meta charset="utf-8"><title>tcl-tk-forge preview</title>`,
    `<style>
      body{background:#1e1e1e;color:#d4d4d4;font-family:Consolas,Menlo,monospace;font-size:13px;padding:24px;}
      h2{color:#569cd6;border-bottom:1px solid #333;padding-bottom:4px;margin-top:32px;}
      pre{background:#1e1e1e;line-height:1.45;margin:0;}
      .ln{color:#555;user-select:none;padding-right:12px;}
      .file{margin-bottom:32px;}
    </style></head><body>`,
    `<h1 style="color:#dcdcaa">tcl-tk-forge — grammar preview</h1>`,
  ];
  for (const f of allFiles) {
    parts.push(`<div class="file"><h2>${esc(f.name)}</h2><pre>`);
    const lineNoW = String(f.tokenized.length).length;
    for (let i = 0; i < f.tokenized.length; i++) {
      const { line, tokens } = f.tokenized[i];
      const ln = String(i + 1).padStart(lineNoW, " ");
      parts.push(`<span class="ln">${ln}</span>`);
      for (const t of tokens) {
        const slice = line.slice(t.startIndex, t.endIndex);
        const color = pickColor(t.scopes);
        const style = `color:${color.hex};${color.italic ? "font-style:italic;" : ""}`;
        parts.push(
          `<span style="${style}" title="${esc(t.scopes.join(" "))}">${esc(slice)}</span>`
        );
      }
      parts.push("\n");
    }
    parts.push(`</pre></div>`);
  }
  parts.push(`</body></html>`);
  return parts.join("");
}

// --- Assertion engine --------------------------------------------------------
function tokenAt(tokenized, line, col) {
  const row = tokenized[line - 1];
  if (!row) return null;
  for (const t of row.tokens) {
    if (col >= t.startIndex && col < t.endIndex) return t;
  }
  return null;
}

function runAssertions(tokenizedMap, assertionSets) {
  const results = [];
  for (const set of assertionSets) {
    const tokenized = tokenizedMap.get(set.file);
    if (!tokenized) {
      results.push({
        file: set.file,
        painPoint: set.painPoint,
        description: set.description,
        ok: false,
        detail: `corpus file ${set.file} not found`,
      });
      continue;
    }
    for (const a of set.checks) {
      const t = tokenAt(tokenized, a.line, a.col);
      let ok = true;
      let detail = "";
      if (!t) {
        ok = false;
        detail = `no token at ${a.line}:${a.col}`;
      } else {
        const stack = t.scopes.join(" ");
        if (a.mustInclude) {
          for (const frag of [].concat(a.mustInclude)) {
            if (!stack.includes(frag)) {
              ok = false;
              detail = `expected scope containing "${frag}", got [${stack}]`;
              break;
            }
          }
        }
        if (ok && a.mustNotInclude) {
          for (const frag of [].concat(a.mustNotInclude)) {
            if (stack.includes(frag)) {
              ok = false;
              detail = `expected NO scope "${frag}", got [${stack}]`;
              break;
            }
          }
        }
      }
      results.push({
        file: set.file,
        painPoint: set.painPoint,
        description: `${set.description} :: ${a.name}`,
        ok,
        detail,
      });
    }
  }
  return results;
}

// --- Main --------------------------------------------------------------------
if (!fs.existsSync(CORPUS_DIR)) {
  console.error(`Corpus directory not found: ${CORPUS_DIR}`);
  process.exit(1);
}
fs.mkdirSync(OUT_DIR, { recursive: true });

const corpusFiles = fs
  .readdirSync(CORPUS_DIR)
  .filter((f) => f.endsWith(".tcl"))
  .sort();

const tokenizedMap = new Map();
const renderedFiles = [];

for (const name of corpusFiles) {
  const full = path.join(CORPUS_DIR, name);
  const text = fs.readFileSync(full, "utf8");
  const tokenized = tokenizeFile(text);
  tokenizedMap.set(name, tokenized);
  renderedFiles.push({ name, tokenized });
  process.stdout.write(renderAnsi(tokenized, name));
  if (WANT_JSON) {
    const json = tokenized.map(({ line, tokens }) => ({
      line,
      tokens: tokens.map((t) => ({
        s: t.startIndex,
        e: t.endIndex,
        text: line.slice(t.startIndex, t.endIndex),
        scopes: t.scopes,
      })),
    }));
    fs.writeFileSync(
      path.join(OUT_DIR, `${name}.json`),
      JSON.stringify(json, null, 2)
    );
  }
}

if (WANT_HTML || fs.existsSync(path.join(OUT_DIR, "preview.html"))) {
  fs.writeFileSync(path.join(OUT_DIR, "preview.html"), renderHtml(renderedFiles));
}

// Load assertions
const assertionSets = [];
if (fs.existsSync(ASSERT_DIR)) {
  for (const f of fs.readdirSync(ASSERT_DIR)) {
    if (f.endsWith(".json")) {
      assertionSets.push(
        JSON.parse(fs.readFileSync(path.join(ASSERT_DIR, f), "utf8"))
      );
    }
  }
}

const results = runAssertions(tokenizedMap, assertionSets);

// --- Report ------------------------------------------------------------------
console.log("\n\x1b[1m\x1b[97m══ Pain-point assertion report ══\x1b[0m");
const byPain = new Map();
for (const r of results) {
  const k = r.painPoint || "(no tag)";
  if (!byPain.has(k)) byPain.set(k, []);
  byPain.get(k).push(r);
}
let pass = 0;
let fail = 0;
for (const [pp, rs] of byPain) {
  const allOk = rs.every((r) => r.ok);
  const head = allOk ? "\x1b[32mPASS\x1b[0m" : "\x1b[31mFAIL\x1b[0m";
  console.log(`\n${head}  ${pp}`);
  for (const r of rs) {
    if (r.ok) {
      pass++;
      console.log(`  \x1b[32m✔\x1b[0m ${r.description}`);
    } else {
      fail++;
      console.log(`  \x1b[31m✘\x1b[0m ${r.description}`);
      console.log(`      ${r.detail}`);
    }
  }
}
console.log(
  `\n\x1b[1m${pass + fail} checks  —  ${pass} passed, ${fail} failed\x1b[0m`
);
fs.writeFileSync(
  path.join(OUT_DIR, "assertions.json"),
  JSON.stringify(results, null, 2)
);
process.exit(fail === 0 ? 0 : 1);
