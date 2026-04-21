# Cursor Setup Guide

[Cursor](https://www.cursor.com/) is a VS Code fork with built-in AI assistance. Because it shares VS Code's extension host and uses the VS Code Marketplace directly, Tcl/Tk Forge works in Cursor with zero extra configuration.

## Installation

1. Open Cursor's **Extensions** panel (`Ctrl+Shift+X`)
2. Search for **Tcl/Tk Forge**
3. Click **Install**

Or install from the command line if you have the `cursor` CLI:

```bash
cursor --install-extension tcl-tk-forge.tcl-tk-forge
```

All features — highlighting, snippets, hover docs, go-to-definition, completion, diagnostics — work identically to VS Code. See the [VS Code guide](vscode.md) for the full settings and keybindings reference.

---

## AI-assisted Tcl development in Cursor

Cursor's AI features complement Tcl/Tk Forge. A few useful patterns:

### Chat with codebase context

With Tcl/Tk Forge providing the symbol index, Cursor's AI can navigate your codebase more accurately. Open the Chat panel and reference a proc by name — Cursor will locate it via the outline.

### Inline completions for Tcl

Cursor's tab-completion AI generates Tcl code. Combined with Tcl/Tk Forge's built-in snippet triggers (`proc`, `foreach`, `try`, etc.), you get both structured snippets and free-form AI suggestions in the same editor.

### Suggested prompt patterns

```
Explain what this Tcl proc does and suggest a more idiomatic rewrite:
[paste proc here]
```

```
Add error handling to this proc using Tcl's try/on error pattern:
[paste proc here]
```

```
What Tk widget options should I use to make this label match the ttk style?
```

---

## Recommended settings

The same `.vscode/settings.json` from the [VS Code guide](vscode.md) applies in Cursor without modification — Cursor reads from the same settings file.

---

## Known differences from VS Code

- The Marketplace badge in the README links to the VS Code Marketplace, which Cursor also uses.
- Cursor's AI may occasionally suggest deprecated Tcl 8.4-era idioms; the hover docs from Tcl/Tk Forge (which link to 8.6/9.0 manpages) are a useful cross-reference.
- The Extension Development Host (`F5` to debug extensions) works the same way as in VS Code.
