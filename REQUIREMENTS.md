# Tcl/Tk IDE Support — Requirements

*Research compiled 2026-04-17 to inform the design of a new or improved Tcl/Tk editor extension.*

The focus is Visual Studio Code, with a secondary look at classic Visual Studio. The goal of this document is not to ship a spec, but to map the landscape well enough that we can sit down and pick an informed scope.

---

## Current landscape

### VS Code extensions

| Marketplace ID | Publisher | Installs | Rating | Last update | Scope |
|---|---|---:|---:|---|---|
| `rashwell.tcl` | rashwell | ~189,887 | 2.5 / 5 (6) | Unknown / stale | Syntax colorization + snippets only |
| `bitwisecook.tcl` | bitwisecook | ~110,066 | 4 / 5 (5) | 2026-04-13 (v0.4.4) | **Deprecated** — redirects users to `bitwisecook.tcl-lsp` |
| `go2sh.tcl-language-support` | Christoph Seitz | ~33,449 | 4 / 5 (2) | 2020-07-03 (v0.1.2) | Syntax highlight + snippets; recognizes `.tcl`, `.xdc`, `.sdc` (EDA) |
| `bkromhout.vscode-tcl` | bkromhout | ~28,213 | 4 / 5 (5) | Stale | Iro-generated syntax highlighter, built after the 1.37 grammar break |
| `bitwisecook.tcl-lsp` | bitwisecook | ~2,685 | 5 / 5 (1) | 2026-04-13 (v1.7.0) | Full LSP — semantic highlight, diagnostics, optimisations, Tk preview, iRules/EDA, MCP integration |
| `nmoroze.tclint` | Noah Moroze | ~1,689 | 5 / 5 (1) | 2026-04-13 (v0.1.4) | Linter + formatter LSP via `tclint`/`tclfmt`; covers `.tcl`, `.sdc`, `.xdc`, `.upf` |
| `lukemt.tcl-navigate` | lukemt | ~1,120 | 5 / 5 (1) | Recent | Outline, go-to-definition, completions, folding; requires a separate highlighter |
| `K3ndr1ckFu.tcl-language-support-for-vscode` | K3ndr1ckFu | low | n/a | Unknown | Minor entrant; limited info |
| `yhzhou.vscode-tcl` | yhzhou | low | n/a | Unknown | Minor entrant; not a major player |

**Short summary of each**

- **rashwell.tcl** is the historical install-count leader purely by inertia. The GitHub repo has been removed at various points; the 2.5-star rating reflects that its regex-based grammar has not kept up with VS Code TextMate changes. Almost all reviews complain about broken highlighting for specific constructs.
- **bitwisecook.tcl** was for several years the de facto "good enough" choice: snippets, formatting, an iRules helper. The publisher has now marked it deprecated and points users at their LSP-based successor.
- **go2sh.tcl-language-support** targets EDA users (Xilinx `.xdc`, Synopsys `.sdc`). Despite the ANTLR association in community discussion, the shipped extension is a simple TextMate grammar + snippet set, last updated July 2020.
- **bkromhout.vscode-tcl** exists because VS Code 1.37 broke several Tcl grammars. It is highlight-only, maintained minimally.
- **bitwisecook.tcl-lsp** is the most ambitious offering to date: Python-based LSP (see below), Tcl 8.4–9.0, F5 iRules/iApps, Expect and EDA dialects, 43+ semantic token types, 128+ diagnostic codes, 27+ optimisation passes, TclOO MRO, Tk preview panel, Compiler Explorer, MCP server, Copilot chat participants. Install count is still small; rating reflects one reviewer.
- **nmoroze.tclint** wraps the `tclint` / `tclfmt` CLI tools. Narrower scope than tcl-lsp but well-targeted at linting and formatting with `.tclint.toml` configuration.
- **lukemt.tcl-navigate** is an interesting lightweight middle ground: outline, hover, jump-to-def, completion, folding — deliberately no syntax highlighting (delegates to others).
- **conej730/vscode-tcl-debug** is not a polished marketplace entry but is the only known DAP-based Tcl debug adapter, derived from `TclProDebug` updated for Tcl 8.6. Described in the Tcl 2018 conference paper.

### Tcl Language Server status

- **`bitwisecook/tcl-lsp`** — 34 stars, 0 open issues, AGPL-3.0, Python (pygls). By a large margin the most capable Tcl LSP today. Multi-stage pipeline: lex → IR → CFG → SSA → type inference → diagnostics. Ports to Rust/C++ are discussed. AGPL licensing is a real consideration for commercial embedding.
- **`jdc8/lsp`** — Tcl language server written *in* Tcl. Small, experimental, low activity.
- **`Dufgui/lsp-jtcl`** — JVM-based attempt, **archived**.
- **`snirye/golang-tcl-lsp`** — Go implementation, early/experimental.
- **wiki.tcl-lang.org "Language Server Protocol" page** summarises the above; community consensus is that until 2024 there was no production LSP, and that `tcl-lsp` is the first one worth recommending.
- **NexTcl** is a community umbrella initiative (founded by "A13") specifically targeting modern LSP + package manager + docs. It amounts to a rallying cry more than a shipping product; `tcl-lsp` is effectively the flagship.

### Classic Visual Studio (the full IDE) status

- **No extension on the Visual Studio Marketplace provides Tcl language support.** Searches return only VS Code extensions. MSDN forum threads from the 2010s discuss using Visual Studio's C++ toolchain to build Tcl itself, not to edit Tcl.
- There is no known TextMate/LSP bridge shipped for VS (2019/2022/2026). In principle VS supports LSP for some languages through the "Language Server Protocol support" mechanism, but no Tcl package exists.
- Tcl developers on Windows who want an IDE experience default to VS Code, Komodo, or Geany, not classic VS.

### Adjacent / competing tools (what Tcl devs actually use)

- **ActiveState Komodo IDE** — discontinued as a product in December 2022, open-sourced as **OpenKomodoIDE**. Historically the gold standard: edit-time syntax checking, DBGP-based remote debugger, Tk GUI builder in the Pro edition.
- **TclPro / TclProDebug** — TclPro itself was a set of non-integrated tools (not a true IDE). FlightAware maintains **`flightaware/TclProDebug`** — the debugger upgraded to 8.5+. This is the canonical Tcl debugger today.
- **Eclipse DLTK (Tcl)** — Still available, uses ActiveState's DBGP debugger backend, project management, outline, debugger UI. Heavy, dated UX, but feature-complete.
- **RamDebugger** — Open-source Tcl IDE with breakpoints, variable watches, REPL. Niche but actively used.
- **Tloona** — Eclipse/SLIME-inspired Tcl IDE, project browsing, command expansion, REPL.
- **Emacs `tcl-mode`** — Built-in, venerable, solid for editing; no LSP unless paired with `eglot` + `tcl-lsp`.
- **Vim/Neovim** — Syntax, basic indent. With `nvim-lspconfig` + `tcl-lsp` now a viable modern setup.
- **Geany** — Repeatedly named in the wiki as the community favourite for lightweight, responsive editing.
- **SpecTcl, Visual Tcl (vTcl), TKtEasy, TkSketch, Tk Cement** — Standalone Tk GUI designers. Mostly pre-2010 and stale; vTcl has a community 8.6 fork but is slow/buggy compared to Qt Designer.

---

## User pain points

Collected from wiki.tcl-lang.org, marketplace reviews, the 2018 Tcl conference paper, HN (tclint launch thread), GitHub issues/READMEs, and the `comp.lang.tcl` archives.

- **Syntax highlighting breaks on legitimate Tcl.** Closing braces packed together, heredoc-style `[subst]` contents, and comments following `{` are all regularly miscoloured. Zeroji's README explicitly recommends abandoning its own grammar because regex parsing is too fragile.
- **No widely-adopted LSP until very recently.** The wiki's "Language Server Protocol" page notes Tcl is absent from standard LSP lists; users bounce between half-solutions.
- **Indentation is genuinely hard.** Tcl's `if { ... } { ... }` is just a command with two block arguments — VS Code's generic indent rules, tuned for C-family languages, constantly over- or under-indent. The `tclfmt` README notes it doesn't wrap long lines and only re-aligns existing breaks, precisely because automatic reflow is unsafe without a full parser.
- **`expr` parsing is a separate sub-language.** Most highlighters either don't colourise expressions at all or mis-tokenise `$var` / `[cmd]` substitutions inside `expr`.
- **Namespace- and `variable`-aware completion is missing** in every extension except `tcl-lsp` and `tcl-navigate`. Users complain that completion is glorified snippet expansion.
- **Tk widgets don't autocomplete their options.** `-relief`, `-padx`, widget-specific `-style`, ttk theme names, geometry manager flags — there is no cross-extension consensus on how to surface these.
- **Debugging is the single largest gap.** `conej730/vscode-tcl-debug` exists but is obscure; most users drop to `puts` or the standalone TclProDebug GUI. Eclipse DLTK's DBGP-based debugger used to be the reference but is tied to a dying IDE.
- **No go-to-definition across `source`d files.** Typical Tcl projects use `source`, `package require`, and `tm` modules; none of the mid-tier extensions resolve those.
- **Rename symbol is either missing or unsafe** because dynamic dispatch means a variable name can also be a command name in another context.
- **`package require` doesn't help you discover packages.** Komodo and Eclipse shipped a package catalogue; nothing in VS Code does.
- **iRules / EDA dialects are either over-served (bitwisecook) or totally unserved.** Users outside F5 and chip design feel the tooling is bending toward niches.
- **Installation friction for LSPs.** `tclint` requires Python + pipx; `tcl-lsp` ships its own runtime but is AGPL. Users on corporate networks repeatedly report issues.
- **Classic Visual Studio users are stranded.** No options at all.
- **Stale extensions mislead new users.** The top-install extension (`rashwell.tcl`) is also the lowest-rated and effectively unmaintained; beginners install it first and form a bad first impression.

## What users like

- **Geany's responsiveness and fold-memory** — held up as the bar for a "just works" Tcl editor.
- **`tcl-lsp`'s semantic depth** — semantic tokens, taint analysis, shimmer detection, TclOO MRO, and a Tk preview panel are widely cheered among the small user base. No other language gets shimmer warnings.
- **`tclint` + `tclfmt`** — Python, installable via `pipx`, reasonable defaults, `.tclint.toml` config. Landed on HN positively; users in EDA especially value `.sdc`/`.xdc`/`.upf` linting.
- **`tcl-navigate`'s outline + sticky scroll** — the "small extension that does exactly one thing well" sentiment.
- **Snippets in `bitwisecook.tcl`** — even as it deprecates, reviewers call out its snippet coverage as a benchmark.
- **FlightAware's `TclProDebug`** — "the debugger still works" is a recurring compliment; the complaint is that it's not integrated into any modern editor.
- **VS Code itself as a host.** Almost every user interviewed prefers VS Code's ergonomics over Komodo, even when Komodo has more Tcl-specific features.

## Gaps / unmet needs

- A **single recommended, well-rated, permissively-licensed extension** a beginner can install without researching. Today's top install (rashwell) is the worst choice.
- A **DAP-based debugger** integrated with VS Code that reuses the FlightAware TclProDebug core, ships as a normal extension, and supports `tclsh` and `wish` launches out of the box.
- **Accurate brace/expr/namespace parsing** driving highlighting, indentation, and folding — not a regex grammar.
- **Cross-file symbol resolution** that follows `source`, `package require`, `namespace import`, and TclOO method lookup.
- **Tk-aware completion and hover** for widget options, geometry managers, ttk styles, and event bindings.
- **A modern Tk layout designer** — not another vTcl. Something like VS Code's webview panel showing a live `wish` render with drag handles, grid/pack overlays, and round-trips the `.tcl` file.
- **A permissive-license alternative to `tcl-lsp`** for projects that cannot ship AGPL — or a clearly documented client-only integration that keeps license scopes separate.
- **Classic Visual Studio parity** at least at the "syntax + snippets + LSP client" level, for shops that can't adopt VS Code.
- **Project scaffolding** (`tm` module, pkgIndex, test harness) via a command-palette action.
- **Documentation hover** that actually resolves to the official Tcl 8.6/9.0 manpages and lets you jump to them.
- **Repl integration** — send-to-tclsh / send-to-wish, inline evaluation results, like Jupyter-lite for Tcl.
- **Test runner** integration with `tcltest`.

---

## Feature wants (prioritized)

Each item is a candidate for the new extension's scope. Justifications are short; each line has a concrete acceptance notion.

### Must-have

- **Accurate syntax highlighting driven by a real parser.** Justification: the #1 user complaint is "highlighting breaks on valid Tcl". Acceptance: the test suite includes all examples from the wiki's "Reformatting Tcl code indentation" and "An indentation syntax for Tcl" pages without false tokens.
- **LSP-based completion for commands, variables, namespaces, and `package require` names.** Justification: every mid-tier extension fails on namespace resolution; it is table-stakes for 2026. Acceptance: `::ns1::ns2::proc` completes from any file in the workspace after `source`ing.
- **Go-to-definition and find-references across `source`d files, `package require`, and `namespace import`.** Justification: without this, users can't navigate a real project. Acceptance: F12 works from a call site in file A to a `proc` in file B that was `source`d transitively.
- **Hover documentation with links to official Tcl/Tk manpages.** Justification: discoverability is cited across every Komodo-vs-VS-Code thread. Acceptance: hovering `lappend` shows the synopsis and a link to `https://www.tcl-lang.org/man/tcl/TclCmd/lappend.htm`.
- **Formatting via `tclfmt` (or equivalent) as the default formatter.** Justification: there is a shipping CLI today; piggybacking saves years. Acceptance: "Format Document" runs `tclfmt`, surfaces configuration discovery (`tclint.toml`/`.tclint`), and is idempotent.
- **Linting diagnostics with quick-fixes.** Justification: `tclint` exists and is good; wrap it. Acceptance: at least 20 of the most common `tclint` rules appear inline with lightbulb fixes.
- **Indentation rules tuned for Tcl's brace-as-argument syntax.** Justification: generic C-family indent is the second-biggest complaint in extension reviews. Acceptance: pressing Enter after `proc foo {a b} {` and `if {$x > 0} {` produces the expected indent with no configuration.
- **Snippets covering `proc`, `namespace eval`, `package provide/require`, Tk widget creation, `bind`, `after`, `foreach`, `switch`, `try/on/trap`.** Justification: matches user expectation set by `bitwisecook.tcl`.
- **Compatibility with both Tcl 8.6 and Tcl 9.0** (byte vs. string semantics, new list ops). Justification: 9.0 is the current line; ignoring it is a future trap.

### Should-have

- **DAP-based debugger** wrapping `flightaware/TclProDebug`. Breakpoints, step, watch, stack, `variable` inspection, conditional breakpoints. Launch configs for `tclsh` and `wish`. Justification: the single largest functional gap.
- **Outline view with namespaces, procs, methods, and `variable`s** grouped hierarchically. Justification: `tcl-navigate` has proven demand.
- **Rename symbol, scope-aware.** Justification: users accept "unsafe for commands" if procs and namespace vars rename correctly.
- **Semantic highlighting** (not just TextMate) — at minimum for proc parameters, namespace-qualified names, `expr` operands, and Tk option flags.
- **REPL / send-to-shell** commands: "Send selection to tclsh", "Send file to wish", inline result display. Justification: wiki consistently lists REPL as what Komodo/Tloona got right.
- **Tk widget option completion and hover**, including ttk styles, geometry manager flags, event sequences, and colour names.
- **Workspace symbol search** (Ctrl+T) surfacing procs and namespaces.
- **Call hierarchy** for procs.
- **`tcltest` runner integration** — discover test files, show pass/fail in the Test Explorer, jump to failures.
- **Manpage browser** (webview) with search and offline cache of 8.6/9.0 docs.

### Nice-to-have

- **Tk layout preview panel.** A live `wish`-rendered view of the current file's top-level window, updated on save. Justification: `tcl-lsp` proved the concept; generalising it is high-value for GUI developers.
- **Tk visual designer** — drag-and-place widgets, pack/grid overlay, round-trip to source. Acknowledge this is a large effort; gate behind clear demand.
- **Package browser** — list installed packages from `tclsh`'s auto_path, show versions, offer `package require` completion from the catalogue.
- **`source` graph view** — visualise which files source which.
- **Project scaffolding commands** — "New Tcl package", "New Tk application", "Add tcltest".
- **Classic Visual Studio client** — once the LSP stabilises, ship a thin VS 2022/2026 client. Justification: currently a zero-competition market.
- **iRules / EDA awareness as opt-in plugins** rather than baked in, to avoid the "this extension is for F5 users" perception.
- **MCP / Copilot / Claude integration** — chat participants or slash commands that know Tcl context. Low marginal cost once the LSP has a symbol model.
- **Shimmer / dead-code / taint diagnostics** from `tcl-lsp`-style analysis, if licensing permits.
- **Minifier and Compiler Explorer** for Tcl, parity with `tcl-lsp`'s demos.

---

## Open questions for the user

Before picking scope, please clarify:

1. **What is the target audience?** General Tcl/Tk app developers, F5 iRules shops, EDA engineers, or beginners learning Tk? This decides whether to compete with `tcl-lsp` on depth or undercut it on simplicity.
2. **VS Code only, or also classic Visual Studio?** Classic VS is empty market but an order of magnitude more work per feature.
3. **License posture.** Is AGPL acceptable (can reuse `tcl-lsp`)? MIT/Apache-only (need a from-scratch parser)?
4. **Is debugging in scope for v1?** It's the biggest gap but a large project on its own.
5. **Is the Tk GUI designer in scope, or is "good Tk widget completion + live preview" enough?**
6. **Tcl 8.6 only, 9.0 only, or both?** Affects parser design (bytes vs. strings, new syntax).
7. **Build a custom LSP, or ship a VS Code client around `tcl-lsp` / `tclint`** and focus effort on UX? The latter is dramatically faster.
8. **Do you want to publish under a new brand or continue one of the existing extension IDs** (e.g. taking over `rashwell.tcl` has discoverability value but inherits a 2.5-star review history)?
9. **Windows-first, Linux-first, or platform-parity?** Affects `wish`/`tclsh` discovery, Tk preview rendering, test matrix.
10. **Is AI / MCP integration a differentiator for you** or a distraction from the core IDE features?
11. **Support for Expect, iRules, EDA dialects** — core scope, opt-in plugins, or explicitly out of scope?
12. **How do you want to handle the existing `bitwisecook.tcl-lsp`?** Cooperate (contribute upstream), fork, or build an independent parser?

---

## Sources

- [bitwisecook.tcl (deprecated) — Marketplace](https://marketplace.visualstudio.com/items?itemName=bitwisecook.tcl)
- [bitwisecook.tcl-lsp — Marketplace](https://marketplace.visualstudio.com/items?itemName=bitwisecook.tcl-lsp)
- [bitwisecook/tcl-lsp — GitHub](https://github.com/bitwisecook/tcl-lsp)
- [bitwisecook/vscode-tcl — GitHub](https://github.com/bitwisecook/vscode-tcl)
- [rashwell.tcl — Marketplace](https://marketplace.visualstudio.com/items?itemName=rashwell.tcl)
- [go2sh.tcl-language-support — Marketplace](https://marketplace.visualstudio.com/items?itemName=go2sh.tcl-language-support)
- [go2sh/tcl-language-support — GitHub](https://github.com/go2sh/tcl-language-support)
- [bkromhout.vscode-tcl — Marketplace](https://marketplace.visualstudio.com/items?itemName=bkromhout.vscode-tcl)
- [lukemt.tcl-navigate — Marketplace](https://marketplace.visualstudio.com/items?itemName=lukemt.tcl-navigate)
- [nmoroze.tclint — Marketplace](https://marketplace.visualstudio.com/items?itemName=nmoroze.tclint)
- [nmoroze/tclint — GitHub](https://github.com/nmoroze/tclint)
- [nmoroze/tclint-vscode — GitHub](https://github.com/nmoroze/tclint-vscode)
- [Zeroji/vscode-tcl — GitHub](https://github.com/Zeroji/vscode-tcl)
- [K3ndr1ckFu.tcl-language-support-for-vscode — Marketplace](https://marketplace.visualstudio.com/items?itemName=K3ndr1ckFu.tcl-language-support-for-vscode)
- [conej730/vscode-tcl-debug — GitHub](https://github.com/conej730/vscode-tcl-debug)
- [Debugging Tcl in Visual Studio Code (Tcl 2018 paper)](https://www.tcl-lang.org/community/tcl2018/assets/talk137/Paper.pdf)
- [flightaware/TclProDebug — GitHub](https://github.com/flightaware/TclProDebug)
- [TclPro Debugger — tcl-lang.org](https://www.tcl-lang.org/software/tclpro/debugger.html)
- [Eclipse DLTK Tcl debugger docs](https://help.eclipse.org/latest/topic/org.eclipse.dltk.tcl.doc.user/concepts/cdebugger.htm)
- [Wiki: IDE](https://wiki.tcl-lang.org/page/IDE)
- [Wiki: Choosing an IDE for Tcl in 2022](https://wiki.tcl-lang.org/page/Choosing+an+IDE+for+Tcl+in+2022)
- [Wiki: Coming to Tcl/Tk from an IDE environment](https://wiki.tcl-lang.org/page/Coming+to+Tcl%2FTk+from+an+IDE+environment)
- [Wiki: Language Server Protocol](https://wiki.tcl-lang.org/page/Language+Server+Protocol)
- [Wiki: The NexTcl Project](https://wiki.tcl-lang.org/page/The+NexTcl+Project)
- [Wiki: Reformatting Tcl code indentation](https://wiki.tcl-lang.org/page/Reformatting+Tcl+code+indentation)
- [Wiki: An indentation syntax for Tcl](https://wiki.tcl-lang.org/page/An+indentation+syntax+for+Tcl)
- [Wiki: GUI Building Tools](https://wiki.tcl-lang.org/page/GUI+Building+Tools)
- [Wiki: User Interface Design for Tcl/Tk](https://wiki.tcl-lang.org/page/User+Interface+Design+for+Tcl/Tk)
- [Wiki: Visual Tcl](https://wiki.tcl-lang.org/page/Visual+Tcl)
- [Wiki: TKtEasy Project](https://wiki.tcl-lang.org/page/TKtEasy+Project+-+Ideas+for+a+Tcl%2FTk+visual+IDE)
- [Wiki: Komodo](https://wiki.tcl-lang.org/page/Komodo)
- [Wiki: EclipseDLTK](https://wiki.tcl-lang.org/page/EclipseDLTK)
- [SpecTcl home](https://spectcl.sourceforge.net/)
- [Visual Tcl (vTcl) home](https://vtcl.sourceforge.net/)
- [ActiveState / Komodo IDE — Wikipedia](https://en.wikipedia.org/wiki/Komodo_IDE)
- [jdc8/lsp — GitHub](https://github.com/jdc8/lsp)
- [Dufgui/lsp-jtcl — GitHub (archived)](https://github.com/Dufgui/lsp-jtcl)
- [snirye/golang-tcl-lsp — pkg.go.dev](https://pkg.go.dev/github.com/snirye/golang-tcl-lsp)
- [Show HN: Tclint](https://news.ycombinator.com/item?id=42889449)
- [Hacker News: recommended IDE for basic Tcl](https://news.ycombinator.com/item?id=25062530)
- [Cursor forum: TCL language extension request](https://forum.cursor.com/t/tcl-language-extension/132175)
- [Debug Adapter Protocol](https://microsoft.github.io/debug-adapter-protocol/)
- [MSDN forum: TCL/TK in Visual Studio](https://social.msdn.microsoft.com/Forums/vstudio/en-US/76a3dcb0-3cec-46c6-8e58-e384e6c7543b/tcltk-in-visual-studio?forum=visualstudiogeneral)
