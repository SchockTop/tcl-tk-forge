# Tcl/Tk Forge

**Modern, MIT-licensed Tcl/Tk language support for Visual Studio Code.**

[![CI](https://github.com/Kleinschock/tcl-tk-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/Kleinschock/tcl-tk-forge/actions/workflows/ci.yml)
[![Version](https://img.shields.io/visual-studio-marketplace/v/tcl-tk-forge.tcl-tk-forge.svg?label=VS%20Marketplace)](https://marketplace.visualstudio.com/items?itemName=tcl-tk-forge.tcl-tk-forge)
[![Open VSX](https://img.shields.io/open-vsx/v/tcl-tk-forge/tcl-tk-forge?label=Open%20VSX)](https://open-vsx.org/extension/tcl-tk-forge/tcl-tk-forge)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

Tcl/Tk Forge fills the gap in the VS Code Tcl ecosystem: accurate grammar that handles the constructs other extensions get wrong, a workspace-wide symbol index built from a real scanner, and hover docs linked directly to the official Tcl manpages — all in a single zero-dependency, MIT-licensed package.

## Features

### Syntax Highlighting
- Hand-tuned TextMate grammar that correctly handles:
  - Comments after opening braces (`} ;# comment`)
  - Brace-packed closing sequences (`}}}}`)
  - `[subst]` / heredoc-style content
  - `expr` sub-language with `$var` and `[cmd]` substitutions
  - Namespace qualifiers (`::foo::bar`)
  - Shebang lines (`#!/usr/bin/tclsh`)
- Covers `.tcl`, `.tk`, `.tm`, `.exp`, `.wish`, `.itcl`, `.test`, `tclIndex`, `pkgIndex.tcl`

### Smart Indentation & Brackets
- Auto-close and auto-surround for `{}`, `[]`, `""`, `""`
- Correct indent-after rules for `proc`, `if`, `foreach`, `while`, `namespace eval`, and more
- Block comment toggling (`#`)

### Snippets
23 ready-to-use snippets for common patterns:

| Trigger | Expands to |
|---------|-----------|
| `proc` | `proc name {args} { … }` |
| `ns` | `namespace eval ::name { … }` |
| `if` / `ifelse` | if / if–else blocks |
| `foreach` / `while` / `for` | loop skeletons |
| `switch` | switch statement |
| `try` | `try … on error … finally` |
| `class` | TclOO `oo::class create` |
| `pack` / `grid` / `place` | Tk geometry managers |
| `button` / `label` / `entry` / `frame` / `canvas` | Tk widget stubs |
| `after` / `bind` / `event` | event-handling stubs |

### Workspace Symbol Index
- Indexes all `proc`, `namespace`, and `variable` definitions across the workspace on activation
- Incremental re-index on save — no manual refresh needed
- **Outline view** (Explorer sidebar) with namespace nesting
- **Workspace symbol search** (`Ctrl+T` / `Cmd+T`) — fuzzy search across all files

### Go-to-Definition
- `F12` / right-click → Go to Definition for user-defined procs and namespaces
- Resolves across files indexed in the workspace

### Hover Documentation
- Hover over any built-in command to see its **signature** and a one-line summary
- **Direct link to the official Tcl 8.6 manpage** — configurable base URL for other versions
- Hover over user procs shows the signature and the file/line where it is defined

### Intelligent Completion
- Built-in commands (108 entries) with signatures and descriptions
- User-defined procs and namespaces from the workspace index
- **Option-flag completion**: type `-` after a Tk widget command and get context-aware flag suggestions (e.g. `-relief`, `-padx`, `-font` for `label`)

### Diagnostics
- **Unbalanced brace/bracket detection** reported as warnings in the Problems panel
- Configurable — disable with `tclTkForge.diagnostics.balance: false`

---

## Installation

### VS Code (Stable / Insiders)
1. Open the Extensions view (`Ctrl+Shift+X`)
2. Search for **Tcl/Tk Forge**
3. Click **Install**

Or install from the command line:
```bash
code --install-extension tcl-tk-forge.tcl-tk-forge
```

### Cursor
Cursor uses the VS Code Marketplace directly. Install exactly as above — search "Tcl/Tk Forge" in Cursor's Extensions panel.

### Windsurf
Windsurf uses the [Open VSX Registry](https://open-vsx.org/). Install from the Extensions panel inside Windsurf — the extension is published there under the same name.

### Other editors / manual install
Download the latest `.vsix` from the [Releases page](https://github.com/Kleinschock/tcl-tk-forge/releases) and install it manually:
```bash
code --install-extension tcl-tk-forge-<version>.vsix
```

See the [IDE Setup Guides](docs/ide-setup/) for Neovim and Emacs instructions.

---

## Configuration

All settings are under the `tclTkForge` namespace:

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `tclTkForge.manpageBase` | `string` | `https://www.tcl-lang.org/man/tcl8.6` | Base URL for manpage links in hover tooltips. Change to `tcl9.0` for Tcl 9 docs. |
| `tclTkForge.indexGlob` | `string` | `**/*.{tcl,tk,tm,itcl,test}` | Glob pattern used to find Tcl files in the workspace for indexing. |
| `tclTkForge.indexExcludeGlob` | `string` | `**/{node_modules,.git,out,dist,build}/**` | Files skipped during indexing. |
| `tclTkForge.diagnostics.balance` | `boolean` | `true` | Report unbalanced braces/brackets as warnings. |

**Example — switch to Tcl 9 manpages:**
```jsonc
// .vscode/settings.json
{
  "tclTkForge.manpageBase": "https://www.tcl-lang.org/man/tcl9.0"
}
```

**Example — narrow indexing to a subdirectory:**
```jsonc
{
  "tclTkForge.indexGlob": "src/**/*.tcl"
}
```

---

## Requirements

- **VS Code** 1.80 or later (June 2023 release)
- No external runtimes, no Python, no separate language server — everything runs inside the extension host

---

## IDE Setup Guides

Detailed per-editor setup instructions live in [`docs/ide-setup/`](docs/ide-setup/):

- [VS Code](docs/ide-setup/vscode.md) — recommended settings, keybindings, workspace config
- [Cursor](docs/ide-setup/cursor.md) — AI-assisted Tcl development
- [Windsurf](docs/ide-setup/windsurf.md) — Open VSX install + Cascade workflow
- [Neovim](docs/ide-setup/neovim.md) — TreeSitter grammar + manual `.vsix` approach
- [Emacs](docs/ide-setup/emacs.md) — `tcl-mode`, `eglot`, and `lsp-mode` notes

---

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide.

**Quick start:**
```bash
git clone https://github.com/Kleinschock/tcl-tk-forge.git
cd tcl-tk-forge/extension
npm install
npm run build
```

Then press `F5` in VS Code to launch the Extension Development Host.

To run the test harness:
```bash
cd harness
npm install
npm test
```

---

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

---

## License

[MIT](LICENSE) © 2026 Kleinschock
