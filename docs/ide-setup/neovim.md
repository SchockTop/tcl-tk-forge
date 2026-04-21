# Neovim Setup Guide

Neovim doesn't use VS Code extensions natively, but you can get excellent Tcl/Tk support by combining:

1. **Tree-sitter grammar** — accurate syntax highlighting
2. **A Tcl Language Server** — hover docs, go-to-definition, diagnostics
3. **(Optional) The Tcl/Tk Forge `.vsix` via a compatibility shim** — not recommended; use the purpose-built tools below instead

---

## Option A: Tree-sitter + tcl-lsp (recommended)

This gives you the best Neovim-native Tcl experience.

### 1. Tree-sitter grammar

Install [nvim-treesitter](https://github.com/nvim-treesitter/nvim-treesitter) if you haven't already, then install the Tcl parser:

```vim
:TSInstall tcl
```

Or in your config (lazy.nvim / packer):

```lua
require("nvim-treesitter.configs").setup({
  ensure_installed = { "tcl" },
  highlight = { enable = true },
})
```

### 2. tcl-lsp language server

[`bitwisecook/tcl-lsp`](https://github.com/bitwisecook/tcl-lsp) is the most capable Tcl LSP available. It requires Python 3.10+.

```bash
pip install tcl-lsp
# or with pipx (recommended):
pipx install tcl-lsp
```

Verify the install:
```bash
tcl-lsp --version
```

### 3. Wire it up with nvim-lspconfig

```lua
-- In your Neovim LSP config (e.g. ~/.config/nvim/lua/lsp.lua):
local lspconfig = require("lspconfig")

lspconfig.tcl_lsp.setup({
  -- Optional: adjust the command if tcl-lsp is not on PATH
  cmd = { "tcl-lsp" },
  filetypes = { "tcl" },
  root_dir = lspconfig.util.root_pattern("pkgIndex.tcl", ".git"),
})
```

If `tcl_lsp` is not yet a named server in your version of `nvim-lspconfig`, add a custom config:

```lua
local configs = require("lspconfig.configs")
if not configs.tcl_lsp then
  configs.tcl_lsp = {
    default_config = {
      cmd = { "tcl-lsp" },
      filetypes = { "tcl" },
      root_dir = require("lspconfig.util").root_pattern("pkgIndex.tcl", ".git"),
    },
  }
end
require("lspconfig").tcl_lsp.setup({})
```

---

## Option B: Tcl/Tk Forge snippets via a `.vsix` shim

If you primarily want the **23 Tcl/Tk Forge snippets** in Neovim, you can adapt them manually:

1. Download the `.vsix` from the [Releases page](https://github.com/Kleinschock/tcl-tk-forge/releases)
2. Rename to `.zip` and extract — snippets are in `snippets/tcl.json`
3. Convert VS Code snippet format to your Neovim snippet plugin format ([LuaSnip](https://github.com/L3MON4D3/LuaSnip), [UltiSnips](https://github.com/SirVer/ultisnips), etc.)

The VS Code snippet format uses `$1`, `$2` for tab stops and `${1:placeholder}` for placeholders with defaults — both are directly supported by LuaSnip's VS Code loader:

```lua
-- LuaSnip can load VS Code-format snippet files directly:
require("luasnip.loaders.from_vscode").lazy_load({
  paths = { "/path/to/extracted/vsix/" }
})
```

---

## File type detection

Add this to your Neovim config to ensure `.tcl`, `.tk`, `.tm` files are detected correctly:

```lua
vim.filetype.add({
  extension = {
    tcl = "tcl",
    tk  = "tcl",
    tm  = "tcl",
    exp = "tcl",
  },
  filename = {
    tclIndex   = "tcl",
    ["pkgIndex.tcl"] = "tcl",
  },
})
```

---

## Minimal working config (lazy.nvim)

```lua
return {
  {
    "nvim-treesitter/nvim-treesitter",
    opts = {
      ensure_installed = { "tcl" },
      highlight = { enable = true },
    },
  },
  {
    "neovim/nvim-lspconfig",
    config = function()
      require("lspconfig").tcl_lsp.setup({})
    end,
  },
}
```
