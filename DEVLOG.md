# tcl-tk-forge — Development Journal

*A running record of what has been built, why, how, and what is still open. Written for future-me (or a collaborator) sitting down cold.*

Last updated: 2026-04-17

---

## The premise

Tcl/Tk has been alive for 35 years and is still the default embedded scripting language for a lot of EDA tooling, F5 iRules, and legacy simulation and GUI frameworks. The editor ecosystem in 2026 is in a strange state:

- The #1-installed VS Code extension (`rashwell.tcl`, ~190k installs) has a 2.5-star rating and an abandoned repo.
- The most capable extension (`bitwisecook.tcl-lsp`, built on a real LSP with shimmer detection, taint analysis, and a Tk preview) is AGPL — a hard sell for many commercial environments.
- Classic Visual Studio has **zero** Tcl extensions.

The goal of this project is a **modern, MIT-licensed, incrementally-shippable** Tcl/Tk extension for VS Code that covers the pain points documented in `REQUIREMENTS.md` without inheriting the baggage of the existing options.

See `REQUIREMENTS.md` for the full research write-up, user pain points, and prioritised feature list that scoped the work. This file is the *how*.

---

## Layout of this repository

```
TCL/
├── REQUIREMENTS.md                    Research + feature wants (read-first for scope)
├── DEVLOG.md                          This file
├── extension/                         The VS Code extension itself
│   ├── package.json                   Manifest: languages, grammars, snippets, providers, settings
│   ├── language-configuration.json    Brackets, auto-close, indentation rules, folding
│   ├── tsconfig.json
│   ├── esbuild.mjs                    Dual build: dist/extension.js + dist/lib/*.js
│   ├── syntaxes/
│   │   └── tcl.tmLanguage.json        TextMate grammar (phase 0)
│   ├── snippets/
│   │   └── tcl.json                   23 snippets
│   └── src/                           TypeScript source (phase 2)
│       ├── extension.ts               Activation, indexing, watchers, provider registration
│       ├── scanner.ts                 Tcl scanner (regex + brace-depth tracking)
│       ├── index.ts                   WorkspaceIndex: per-file symbols, lookup helpers
│       ├── data/
│       │   └── builtins.ts            108 builtin/Tk commands, option flags, manpage URLs
│       └── providers/
│           ├── documentSymbol.ts      Outline view with namespace nesting
│           ├── workspaceSymbol.ts     Ctrl+T search
│           ├── definition.ts          F12 go-to-definition
│           ├── hover.ts               Hover docs with manpage links and proc signatures
│           └── completion.ts          Builtins + user procs + option flags
└── harness/                           Self-testing tool (Node, ESM)
    ├── run.js                         Grammar tokeniser test runner (uses vscode-textmate)
    ├── run-scanner.js                 Scanner symbol-extraction test runner
    ├── run-index.js                   WorkspaceIndex integration test runner
    ├── corpus/*.tcl                   13 hand-crafted Tcl test files
    ├── assertions/*.json              Grammar scope-stack assertions (82 checks)
    ├── scanner-assertions/*.json      Scanner symbol assertions (5 files, 21 symbols)
    └── out/                           Generated: preview.html, *.json scope traces
```

---

## The testing philosophy (why the harness exists)

I can't see VS Code's rendered output from inside the agent loop. So the first thing I built, before the extension itself was useful, was a harness that answers two questions:

1. **"Does the grammar tokenise this code the way VS Code would?"** — `run.js` uses `vscode-textmate` and `vscode-oniguruma` (the exact libraries VS Code itself uses internally). What comes out is identical to what ships.
2. **"Does the scanner extract the right symbols?"** — `run-scanner.js` and `run-index.js` exercise the compiled scanner/index bundles directly.

Assertion files reference the pain points from `REQUIREMENTS.md` by tag (`PP-01`, `PP-02`, etc.), so when the report prints `FAIL PP-04 …` I can trace it back to "user complaint: Tk widget option flags aren't highlighted distinctly."

This has paid off repeatedly. Every time the grammar regressed during iteration the report pointed at the exact line/col/scope combination, and I could fix it without loading VS Code. The HTML preview (`harness/out/preview.html`) is the "human eyes" channel — open it in a browser and see all 13 test files highlighted in a VS Code Dark+ colour scheme.

---

## Phase 0 — TextMate grammar + language config + snippets

**Scope**: deliver a shippable v0 that attacks the three biggest pain points (broken highlighting, wrong indentation, thin snippets) *without* a language server.

### The grammar (`extension/syntaxes/tcl.tmLanguage.json`)

A TextMate grammar is a JSON file of named scopes produced by Oniguruma regex patterns. VS Code walks the patterns top-down, first match wins, with a stack of `begin`/`end` contexts for nested structure. Tcl is a famously hostile target for this model (braces are both command arguments and block delimiters, `#` is only a comment in command position, and there's an embedded expression sub-language inside `expr`). But TextMate gets you 80% for 10% of the work, which is the right tradeoff for phase 0.

Design decisions:

- **Shebang before comment.** A file starting with `#!/usr/bin/env tclsh` must be tagged `comment.line.shebang.tcl`, not the generic number-sign comment. Ordering in the top-level `patterns` array is load-bearing — the shebang pattern has to come first. (Caught by the test harness on first run.)
- **`expr { ... }` is its own repository entry.** Inside it, bare words like `eq`, `ne`, `&&`, `||`, and `in`/`ni` are logical operators; `abs`/`cos`/`hypot`/etc. are math functions; `+-*/%` are arithmetic. This gives the `expr` block distinct, brighter colouring than surrounding Tcl.
- **Braces are recursive.** The `braced-block` repository entry includes itself via `#braced-block`, and also includes the full top-level pattern list. That's how `proc foo {} { if {$x} { puts … } }` still gets highlighted at any depth.
- **Variable substitution has three forms.** `$foo`, `$arr(key)`, `${complex name}` — three separate patterns, each producing a distinct capture scheme (sigil vs. name vs. index).
- **Option flags** (`-text`, `-command`, `-padx`…) use a lookbehind `(?<=[\s\[{])` so a minus inside `--` or `3-2` doesn't accidentally match.

**Known false positive**: because TextMate can't know intent, `puts {literal $string}` will tint `$string` as a variable even though Tcl doesn't substitute inside brace-quoted strings. This is the price of regex-only parsing and a motivation for phase 2+.

### The language configuration (`language-configuration.json`)

This is VS Code's non-grammar knowledge about the language: bracket pairs, auto-closing pairs, indent/outdent triggers, folding markers, the word pattern for Ctrl+double-click selection.

The important piece is `indentationRules`. Tcl indent is hard because `if {$x} {` is *just a command with two block arguments* — the `{` doesn't open a new statement in the C sense. The rule I settled on:

```
increaseIndentPattern:  "^(?!.*[}\\]])[^#"]*\\{\\s*(#.*)?$|^[^#"]*\\[[^\\]]*$"
decreaseIndentPattern:  "^\\s*[}\\]]"
unIndentedLinePattern:  "^\\s*#"
```

Translation: indent if the line ends with an unmatched `{` (and isn't inside a string or comment); dedent if the line starts with `}` or `]`; never auto-indent comment lines. This matches the two cases that broke in every review cited in `REQUIREMENTS.md` ("Enter after `proc foo {} {` goes to column 0", "Enter after `if {$x > 0} {` over-indents").

### Snippets (`snippets/tcl.json`)

23 snippets covering the canonical shapes: `proc`, `procns`, `nseval`, `ife`, `ifee`, `foreach`, `for`, `while`, `switch`, `try`, `tryf`, `catch`, `after`, `bind`, the five most common Tk widgets, `pack`, `grid`, `pkgreq`, `pkgprov`, `test`. Modelled on `bitwisecook.tcl`'s coverage (the one feature of that extension users consistently praised before it was deprecated).

### Phase 0 test results

**82/82 grammar assertions pass** on first green iteration. See `harness/assertions/*.json` for what they cover — one JSON per corpus file, each tagged with a `painPoint` reference.

---

## Phase 2 — In-extension language server

*Phase 1 (a lightweight symbol scanner with no providers) was skipped on request — we went straight to providers.*

**Scope**: outline, workspace symbols, go-to-definition, hover, completion. No debugger, no rename, no diagnostics, no external LSP process.

### Why no separate LSP server

The obvious route is to run a process-separated LSP server that communicates over stdio. I didn't do that for three reasons:

1. **Scope**: everything we need (document symbols, hover, completion, definition, workspace symbols) ships as first-class VS Code provider APIs. Standing up an LSP just to proxy those is ceremony without benefit.
2. **Distribution**: a pure-JS/TS extension is a single VSIX. Adding an LSP server means either bundling a Node runtime (weight) or asking users to install Python/Go (friction).
3. **Upgradability**: if we later decide to adopt an actual LSP (e.g. to wrap `bitwisecook.tcl-lsp` or `tclint`), we can introduce `vscode-languageclient` alongside the in-process providers without touching the scanner or index.

That trade re-opens if we want classic Visual Studio support, which *requires* LSP. Documented as a known cost in `REQUIREMENTS.md`.

### The scanner (`extension/src/scanner.ts`)

A line-oriented regex scanner with brace-depth tracking. It is explicitly **not a parser**. What it does:

```
Input:  raw Tcl source text
Output: { symbols: ExtractedSymbol[], braceImbalance, bracketImbalance }
```

For each line:

1. `stripComment(line)` replaces any full-line `#` comment or `;#` trailing comment with spaces (keeping column positions stable for later regexes).
2. Try to match `proc NAME {ARGS} …`, `namespace eval NAME {`, `variable NAME`, `set NAME` (top-level only), `package require`, `package provide`, `source PATH`. Each match produces an `ExtractedSymbol` with a selection range (just the identifier) and a full range (extended later when the closing brace arrives).
3. `countDeltas(line)` walks the line character-by-character tracking `{`/`}`/`[`/`]` counts, respecting `\` escapes and `"..."` strings (braces inside strings are literal). Updates the running `braceDepth`/`bracketDepth`.
4. The frame stack pops when `braceDepth` returns to the level of the enclosing `proc` or `namespace eval`. At pop time, the symbol's `fullRange` is extended to cover the whole block — that's what the outline view uses for folding.

The identifier regex (`IDENT = [A-Za-z_][\w-]*`) allows hyphens — Tcl convention routinely uses `format-date`, `join-path`, `my-proc`. This was caught by a test regression on the first integration run (`RE_PROC` originally didn't permit `-` and `::util::format-date` wasn't discovered).

The scanner **does not try to parse what it can't**. Dynamic `proc` creation via `apply`, `uplevel`, or TclOO `method` / `oo::class create` is not discovered. That's fine for phase 2 — those cases need a real interpreter or tree-sitter to handle anyway.

### The workspace index (`extension/src/index.ts`)

`Map<filePath, { result: ScanResult, version }>`. Rebuilt lazily: on every document change the index re-scans the full text of the changed file (fast — tens of µs for typical files). Deletions remove the entry. File watchers (`vscode.workspace.createFileSystemWatcher`) catch external edits.

Public query surface:

- `findProc(name)` — qualified first (`::foo::bar::baz`), falling back to tail match for unqualified calls.
- `searchSymbols(query, limit)` — case-insensitive substring on name, for `Ctrl+T`.
- `allFiles()` / `getFile(path)` — iteration for completion.

The lookup logic has one interesting case: when the caller types `format-date`, we match it against any proc whose tail is `format-date` regardless of enclosing namespace. That's how go-to-definition works "naturally" for users who don't qualify their calls. If multiple procs share a tail, all hits are returned and VS Code shows the disambiguation picker.

### The providers

**DocumentSymbolProvider** — builds a tree from the flat symbol list. Namespaces become parents; any proc/variable whose `fullRange` is spatially contained inside a namespace's `fullRange` gets nested underneath. The outline picks the symbol's *tail* (`::foo::bar::baz → baz`) for display, so the tree reads naturally.

**WorkspaceSymbolProvider** — thin adapter over `index.searchSymbols`. Only procs and namespaces are surfaced; variables would swamp the list.

**DefinitionProvider** — reads the identifier at the cursor (regex `(?:::)?[A-Za-z_][\w]*(?:::[A-Za-z_][\w]*)*`), queries `index.findProc`, returns a `vscode.Location[]`.

**HoverProvider** — two paths:

1. User-defined proc → `proc ::foo::bar::baz {args}` code block + "Defined in file:line".
2. Built-in command → signature + summary + clickable manpage link. The manpage base URL is configurable (`tclTkForge.manpageBase`, defaults to `https://www.tcl-lang.org/man/tcl8.6`), so a user on Tcl 9.0 can point it at the current manpages.

**CompletionProvider** — two modes:

1. After `-` (or when the line prefix ends with `whitespace-dash`), offer option flags scoped to the nearest command token. Walks backwards from the cursor looking for the last unnested command. For `package require` (two words) we special-case that prefix.
2. Otherwise offer (a) all built-ins from `data/builtins.ts` (with signature + summary), (b) all user procs and namespaces from the index.

### Option-flag data (`extension/src/data/builtins.ts`)

`OPTION_FLAGS` is a `Record<command, string[]>` — `button`, `label`, `entry`, `frame`, `pack`, `grid`, `place`, `package require`. The `*` entry is the fallback for unknown commands. I kept this small and only listed the flags that are routinely used; the full Tk option set for `button` alone is 30+ entries, most of which no one touches. Expanding this is pure data work — no code changes needed.

### Build setup

`esbuild.mjs` produces two outputs:

- `dist/extension.js` (40 KB) — the bundled extension, with `vscode` marked external.
- `dist/lib/scanner.js`, `dist/lib/index.js`, `dist/lib/builtins.js` (CommonJS, no `vscode` references) — importable from the Node-based harness so scanner and index can be unit-tested without loading VS Code.

The scanner and index have zero `vscode` imports by design. This keeps them testable in plain Node and, should we ever move to a separate LSP server, reusable there as-is.

### Phase 2 test results

**15/15 pass** on the scanner + index side (5 corpus files, 10 integration checks). Combined with phase 0: **97/97**.

---

---

## Phase 2.1 — Diagnostics (brace/bracket balance)

A ~50-LOC follow-up to phase 2. The scanner already computes `braceImbalance` and `bracketImbalance` per scan (it has to, to pop frames correctly), so shipping them as warnings is pure plumbing:

- `extension/src/diagnostics.ts` wraps a `vscode.languages.createDiagnosticCollection("tcl")`. Its `publish(uri, result, lineCount)` converts non-zero imbalance counts into a single EOF-anchored `Warning`. Direction of the imbalance drives the message (unclosed vs. spurious closer).
- `extension.ts` now funnels every index update through a local `updateFile(uri, text, version)` helper that writes to both the index and the diagnostics collection. Delete paths (editor delete event + watcher delete) clear diagnostics too.
- A new setting `tclTkForge.diagnostics.balance` (default on) lets users suppress the feature; toggling it off on the next edit clears the existing diagnostic.

Deliberately scoped:

- **EOF anchor, not first offender**. Pointing at the *specific* unmatched `{` requires a second pass tracking column positions of unmatched openers/closers. For the core "I forgot a `}`" case, an EOF marker is enough and costs one regex-free line.
- **Warning, not error**. A transient imbalance is normal while typing — flagging it red would be noisy.
- **Test coverage**. Message formatting is split into `diagnostics-format.ts` so the harness can import it without the `vscode` runtime. Two new corpus fixtures (`imbalance-missing-brace.tcl`, `imbalance-extra-bracket.tcl`) + scanner-assertions confirm the counts; `npm run test:diagnostics` renders what the Problems panel will display. Final count: **99/99** automated checks.

---

## How to use this during development

### Run the harness

```bash
cd harness
npm test              # Everything — grammar + scanner + index
npm run test:grammar  # Grammar only
npm run test:scanner  # Scanner only
npm run test:index    # Index integration only
npm run html          # Write out/preview.html (VS Code Dark+ rendering of corpus)
npm run json          # Dump per-line scope traces and full scanner results
```

Any grammar change → `npm run test:grammar` → if it fails, the ANSI output points at the exact line/col and the scope stack it got vs. expected.

### Build the extension

```bash
cd extension
npm run typecheck     # Catches TS errors without building
npm run build         # Produces dist/extension.js and dist/lib/*.js
npm run watch         # Rebuilds on save (both bundles)
```

### Load the extension in VS Code

```bash
code --extensionDevelopmentPath="G:\Privat\Projekte\FreeTime\TCL\extension"
```

Open a folder containing `.tcl` files. Outline should populate, F12 should jump, Ctrl+T should find procs, hover should show docs, typing `-` after a widget name should suggest options.

### Add a new test case

1. Drop a new `.tcl` file in `harness/corpus/`.
2. Add a matching JSON in `harness/assertions/` (grammar) or `harness/scanner-assertions/` (scanner).
3. `npm test` — iterate.

---

## Decisions worth preserving

These are the judgement calls that would otherwise get re-debated every time someone new looks at the repo.

- **MIT license, scratch-built parser** over AGPL dependency on `tcl-lsp`. Removable later; adding AGPL is hard to undo once shipped.
- **No separate LSP server process**. VS Code provider APIs are sufficient for everything we currently do.
- **Regex scanner, not a real parser**. Real parsing requires either tree-sitter-tcl (external, the best maintained grammar lives in a few forks of varying quality) or a hand-rolled PEG. Both are phase 3+ work.
- **Hyphen-allowed identifiers**. `format-date` is idiomatic Tcl; any regex that rejects it is wrong.
- **Qualified lookup first, tail fallback second**. A user typing `format-date` in one namespace expects to jump to any `::*::format-date` that exists. If they want strict scoping they'll qualify.
- **Grammar includes `expr` as a sub-language**. Without this, substitution inside `expr { $a + [b] }` looks wrong.
- **Brace-quoted strings show false-positive variable highlighting**. Live with it; the alternative (giving up variable highlighting inside braces) breaks `proc foo {} { set x $y }` far more visibly.
- **Top-level `set` is indexed, nested `set` is not**. Otherwise every loop counter pollutes the symbol list.
- **Corpus files are hand-crafted per pain-point**, not scraped from real repos. Real Tcl is messy enough that a regression could be invisible — the corpus is *designed* to be the worst case.

---

## What is still missing

Prioritised against REQUIREMENTS.md. Tagged with effort estimate (S = hours, M = days, L = weeks).

### Must-have, not yet done

- **`tclfmt` / `tclint` integration**. Shell out to the CLIs if `which tclint`/`which tclfmt` succeeds, parse the JSON output, register as a formatter and a diagnostics source. Matches Moroze's `nmoroze.tclint` extension but bundled. (**M**)
- **Tcl 9.0 parity checks**. The grammar and scanner were tested against 8.6 idioms. 9.0's `lseq` is already in the builtin list; `zdup`, `refchan`, the new int/string semantics haven't been exercised. (**M**)

### Should-have, not yet done

- **Rename symbol** — only safe for procs whose name is never dynamically constructed. Scope-aware is the realistic target. (**M**)
- **Find references** — needs a second scanner pass that records *call sites* (currently we only record *definitions*). (**M**)
- **Call hierarchy** — falls out of "find references" plus call-site-to-containing-proc lookup. (**M**)
- **Semantic highlighting** — above TextMate's grain: colouring proc parameters specifically, distinguishing namespace variables from globals, highlighting `expr` operands. Needs a real parser. (**L**)
- **REPL integration / send-to-shell** — "Send selection to tclsh" is a command that spawns a terminal, pipes the selection, shows the result inline. Komodo's killer feature. (**M**)
- **Tk widget option hover**. We have completion for flags; hover on `-padx` should show the doc. Data is there, plumbing isn't. (**S**)
- **tcltest runner** — discover `test` commands, surface in the Test Explorer, link failures to source. VS Code has the `TestController` API for this. (**M**)
- **Manpage webview** — instead of an external link, embed the manpage in a side panel with search. The data is on tcl-lang.org; offline cache would be nice. (**M**)

### Nice-to-have, not yet done

- **Tk layout preview** — render the current file through `wish` in a webview on save. High value for GUI devs. Can steal the approach from `tcl-lsp`. (**L**)
- **Tk visual designer** — drag-and-drop widget placement round-tripping to source. Multi-week effort; demand-gated. (**L**)
- **Package browser** — scan `auto_path`, show installed packages, offer `package require` completion from the list. (**M**)
- **Source graph view** — visualise which file sources which. (**S**)
- **Project scaffolding** — "New Tcl package", "New Tk app", "Add tcltest harness". (**S**)
- **Classic Visual Studio client** — thin VS 2022/2026 client once we have a real LSP. (**L**)
- **iRules / EDA dialect plugins** — opt-in, not baked in. Avoid the "this extension is for F5 only" perception. (**M**)
- **MCP / Copilot chat participant** — low marginal cost once the symbol model is there. (**S**)
- **Shimmer / dead-code / taint diagnostics** — the `tcl-lsp` flagship features. Needs a real parser. (**L**)
- **Minifier / Compiler Explorer** parity. (**M**)

### Phase 3 (debugger) — entirely missing

- **DAP adapter wrapping `flightaware/TclProDebug`** is the largest single gap in the whole Tcl tooling space. Users currently drop to `puts` or the standalone TclProDebug GUI. Getting breakpoints, step, watch, and conditional breakpoints working via the Debug Adapter Protocol is weeks of work but unlocks the biggest user-cited pain. (**L**)

---

## Open questions for future sessions

Most of these are still the 12 questions at the end of `REQUIREMENTS.md`; phase 0 and 2 decisions answered some, left others open.

- Answered:
  - License: MIT (so no `tcl-lsp` embedding for now).
  - Build your own parser vs. wrap existing: built our own lightweight scanner.
  - Windows-first vs. parity: Windows was primary (dev target), but nothing is Windows-specific — Linux/macOS should work.
  - Start with own brand (`tcl-tk-forge`) vs. inherit `rashwell.tcl`: own brand.
- Still open:
  - Audience focus — general Tcl/Tk, F5, EDA, beginners? Still tilting generalist. iRules/EDA stay opt-in.
  - VS Code only vs. also classic VS? Phase 2's provider-API decision favours VS Code; classic VS means a real LSP later.
  - Debugger in v1 (answer so far: **no**).
  - Tk designer in scope (answer so far: **no**, preview maybe later).
  - 8.6 only vs. 9.0: both, but 9.0 untested.
  - AI / MCP integration — defer until symbol model is richer.
  - Expect / iRules / EDA dialects — core out-of-scope, plugin opt-in.
  - Cooperate with `bitwisecook.tcl-lsp` or stay independent — staying independent for now; revisit when/if license posture changes.

---

## The journal-honest part

A few notes I'd want a future me to read before starting phase 3 or doing a big refactor.

- **The corpus is small and adversarial**. 13 files. Real Tcl codebases will expose bugs the corpus doesn't. Before the extension goes anywhere near a marketplace listing, run the scanner over a real project (e.g. Tk itself, FlightAware's code, `tcllib`) and add fixtures for every false positive/negative.
- **The test harness is the load-bearing piece of the whole project**. It was the first thing I built, it caught every regression during grammar iteration, it caught the hyphen bug in the scanner, and it's the tool that lets this codebase be worked on without a running VS Code instance. Treat it as production code.
- **`REQUIREMENTS.md` is not to be deleted**. The "feature wants" section there is the source of truth for priorities. `DEVLOG.md` (this file) tracks *what has been done against it*.
- **The regex scanner will stop scaling somewhere around 3000-line Tcl files with heavy `apply`/`uplevel` use**. We'll see it when users report missing symbols. At that point, tree-sitter-tcl is the most realistic next step — it has a community grammar, it gives us incremental parsing for free, and it's what Zed and Helix already use for Tcl.
- **AGPL dependency on `tcl-lsp` should be revisited every 6 months**. If the project relicenses (MPL or Apache were discussed in its issues), a huge amount of work becomes free.
- **The license header has been added to `package.json` but not to every source file**. That's a follow-up if we ever publish.
