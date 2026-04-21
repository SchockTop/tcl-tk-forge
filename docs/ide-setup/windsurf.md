# Windsurf Setup Guide

[Windsurf](https://windsurf.com/) is Codeium's VS Code-based editor. It cannot use the VS Code Marketplace (Microsoft's terms restrict third-party forks), so it uses the [Open VSX Registry](https://open-vsx.org/) — the vendor-neutral open-source marketplace.

Tcl/Tk Forge is published on Open VSX. Installation is identical to VS Code in practice.

## Installation

1. Open Windsurf's **Extensions** panel (`Ctrl+Shift+X`)
2. Search for **Tcl/Tk Forge**
3. Click **Install**

Windsurf fetches extensions from Open VSX automatically — no extra steps required.

### Manual install from `.vsix`

If the extension hasn't propagated to Open VSX yet, or you need a specific version:

1. Download the `.vsix` from the [GitHub Releases page](https://github.com/Kleinschock/tcl-tk-forge/releases)
2. In Windsurf, open the Command Palette (`Ctrl+Shift+P`) → **Extensions: Install from VSIX…**
3. Select the downloaded file

---

## Settings and keybindings

All settings and keybindings are identical to VS Code. See the [VS Code guide](vscode.md) for the complete reference. Windsurf reads from the same `.vscode/settings.json` workspace file.

---

## Using Cascade (Windsurf's AI) with Tcl

Windsurf's **Cascade** AI assistant works well alongside Tcl/Tk Forge. Suggested workflows:

**Explain a proc:**
Select a `proc` block → right-click → **Cascade: Explain selected code**

**Refactor with context:**
Because Tcl/Tk Forge indexes the workspace, Cascade can reference proc names and namespaces that exist in your project.

**Ask about Tk options:**
```
Which -relief values are available for a ttk::button, and how do they look?
```

---

## Troubleshooting

**Extension not found in Windsurf's panel**
Open VSX mirrors the VS Marketplace but with a short delay. If the latest version isn't available yet, use the manual `.vsix` install method above.

**Features not working after install**
Reload the window: `Ctrl+Shift+P` → **Developer: Reload Window**.
