# VS Code Setup Guide

VS Code is the primary target for Tcl/Tk Forge. This guide covers installation, recommended settings, and tips for the best experience.

## Installation

### From the Marketplace (recommended)

1. Open the **Extensions** view (`Ctrl+Shift+X` / `Cmd+Shift+X`)
2. Search for **Tcl/Tk Forge**
3. Click **Install**

### From the command line

```bash
code --install-extension tcl-tk-forge.tcl-tk-forge
```

### From a `.vsix` file

Download the latest release from the [Releases page](https://github.com/Kleinschock/tcl-tk-forge/releases), then:

```bash
code --install-extension tcl-tk-forge-<version>.vsix
```

---

## Recommended workspace settings

Create or update `.vscode/settings.json` in your project:

```jsonc
{
  // Tcl/Tk Forge
  "tclTkForge.diagnostics.balance": true,
  "tclTkForge.indexGlob": "**/*.{tcl,tk,tm,itcl,test}",
  "tclTkForge.indexExcludeGlob": "**/{node_modules,.git,out,dist,build}/**",

  // Use Tcl 9 manpages if your project targets Tcl 9:
  // "tclTkForge.manpageBase": "https://www.tcl-lang.org/man/tcl9.0",

  // Editor quality-of-life for Tcl files
  "[tcl]": {
    "editor.tabSize": 4,
    "editor.insertSpaces": true,
    "editor.wordBasedSuggestions": "off",
    "editor.rulers": [100],
    "editor.formatOnSave": false
  }
}
```

---

## Key bindings reference

| Action | Shortcut |
|--------|----------|
| Go to Definition | `F12` |
| Peek Definition | `Alt+F12` |
| Go to Symbol in File (Outline) | `Ctrl+Shift+O` |
| Go to Symbol in Workspace | `Ctrl+T` |
| Hover documentation | hover cursor, or `Ctrl+K Ctrl+I` |
| Toggle line comment (`#`) | `Ctrl+/` |
| Trigger completion | `Ctrl+Space` |
| Trigger option-flag completion | `-` (auto-triggers after commands) |

---

## Features walkthrough

### Outline and workspace symbols

Open the **Outline** panel in the Explorer sidebar to see all `proc` and `namespace` definitions in the current file. Use `Ctrl+T` to search across the entire workspace.

### Hover documentation

Hover over any built-in command (e.g. `lappend`, `string map`, `after`) to see its signature, a summary, and a link to the official manpage. Hover over your own `proc` names to see the signature and the file/line where it is defined.

### Option-flag completion

After typing a Tk widget command, type `-` to get context-aware option suggestions:

```tcl
label .lbl -   ;# → suggests -text, -font, -relief, -padx, -pady, ...
```

### Diagnostics

Unbalanced braces or brackets are reported as warnings in the **Problems** panel (`Ctrl+Shift+M`). This catches common Tcl syntax errors early without requiring an external Tcl runtime.

---

## Pairing with other extensions

Tcl/Tk Forge focuses on editing intelligence. You may want to pair it with:

- **[tclint](https://marketplace.visualstudio.com/items?itemName=nmoroze.tclint)** — linter and formatter via the `tclint`/`tclfmt` CLI (requires Python + pipx). Complements rather than overlaps with Tcl/Tk Forge.
- **[bitwisecook.tcl-lsp](https://marketplace.visualstudio.com/items?itemName=bitwisecook.tcl-lsp)** — full LSP with semantic highlighting, type inference, and Tk preview. AGPL-licensed; disable Tcl/Tk Forge's providers if you install this to avoid duplicate suggestions.

---

## Troubleshooting

**Highlighting is wrong for a specific construct**
Open the Command Palette (`Ctrl+Shift+P`) → **Developer: Inspect Editor Tokens and Scopes** to see what scope is assigned to any token. Please [file a bug](https://github.com/Kleinschock/tcl-tk-forge/issues/new?template=bug_report.md) with the snippet and the scope output.

**Go-to-definition doesn't find a proc**
Check that the file containing the definition matches `tclTkForge.indexGlob` and is not excluded by `tclTkForge.indexExcludeGlob`. Re-index by reloading the window (`Ctrl+Shift+P` → **Developer: Reload Window**).

**Completion suggestions are slow on a large workspace**
Narrow the index glob: `"tclTkForge.indexGlob": "src/**/*.tcl"`.
