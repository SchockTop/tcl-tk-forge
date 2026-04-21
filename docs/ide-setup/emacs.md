# Emacs Setup Guide

Emacs ships with `tcl-mode` built in, and can be paired with a Tcl Language Server for hover docs, go-to-definition, and diagnostics via `eglot` (built-in since Emacs 29) or `lsp-mode`.

---

## Built-in: `tcl-mode`

`tcl-mode` activates automatically for `.tcl` files. It provides:

- Basic syntax highlighting
- Indentation (limited — Tcl's grammar is hard for generic indenters)
- REPL integration (`C-c C-t` launches `tclsh`)
- `M-x tcl-help-on-word` — opens the Tcl manpage for the word at point (requires `man`)

No configuration is required for `tcl-mode` itself.

---

## Adding LSP support

### Option A: eglot (built-in, Emacs 29+)

`eglot` is Emacs's built-in LSP client since Emacs 29. First install `tcl-lsp`:

```bash
pipx install tcl-lsp
```

Then in your Emacs config:

```elisp
(with-eval-after-load 'eglot
  (add-to-list 'eglot-server-programs
               '(tcl-mode . ("tcl-lsp"))))

(add-hook 'tcl-mode-hook #'eglot-ensure)
```

After reloading, open a `.tcl` file — eglot starts the language server automatically.

**Key bindings added by eglot:**

| Action | Key |
|--------|-----|
| Hover documentation | `C-c C-d` or `M-x eglot-help-at-point` |
| Go to definition | `M-.` |
| Find references | `M-?` |
| Rename symbol | `M-x eglot-rename` |
| Format buffer | `M-x eglot-format-buffer` |

### Option B: lsp-mode

`lsp-mode` is a popular third-party LSP client with richer UI (breadcrumbs, sideline hints, etc.).

```elisp
;; Using use-package + straight/elpaca:
(use-package lsp-mode
  :commands lsp
  :hook (tcl-mode . lsp)
  :init
  (setq lsp-keymap-prefix "C-c l"))
```

Register `tcl-lsp` with lsp-mode:

```elisp
(with-eval-after-load 'lsp-mode
  (lsp-register-client
   (make-lsp-client
    :new-connection (lsp-stdio-connection "tcl-lsp")
    :major-modes '(tcl-mode)
    :server-id 'tcl-lsp)))
```

---

## Indentation improvement

`tcl-mode`'s indentation is regex-based and often wrong on Tcl's multi-argument commands. A partial workaround is to use `aggressive-indent-mode` with conservative settings, or to disable auto-indent and rely on `tclfmt` for formatting:

```bash
pipx install tclint  # includes tclfmt
```

```elisp
;; Format with tclfmt on save (optional):
(defun my/tclfmt-buffer ()
  (when (eq major-mode 'tcl-mode)
    (let ((tmpfile (make-temp-file "tclfmt" nil ".tcl")))
      (write-region (point-min) (point-max) tmpfile)
      (call-process "tclfmt" nil nil nil "--write" tmpfile)
      (insert-file-contents tmpfile nil nil nil t)
      (delete-file tmpfile))))

(add-hook 'before-save-hook #'my/tclfmt-buffer)
```

---

## Treesitter (Emacs 29+ built-in)

Emacs 29 ships with `treesit` support. A Tcl grammar can be compiled and used for significantly better highlighting:

```bash
# Clone and compile the grammar (one-time setup):
git clone https://github.com/nickel-lang/tree-sitter-tcl
cd tree-sitter-tcl
gcc -shared -fPIC -o libtree-sitter-tcl.so src/parser.c
cp libtree-sitter-tcl.so ~/.emacs.d/tree-sitter/
```

```elisp
(add-to-list 'treesit-language-source-alist
             '(tcl "https://github.com/nickel-lang/tree-sitter-tcl"))

(setq major-mode-remap-alist
      '((tcl-mode . tcl-ts-mode)))
```

Note: Tcl TreeSitter grammar support in Emacs is less mature than in Neovim. `tcl-mode` remains the more reliable choice for day-to-day editing.

---

## Minimal working config summary

```elisp
;; tcl-mode is built-in — nothing to install.

;; eglot (Emacs 29+) — minimal LSP setup:
(with-eval-after-load 'eglot
  (add-to-list 'eglot-server-programs '(tcl-mode . ("tcl-lsp"))))
(add-hook 'tcl-mode-hook #'eglot-ensure)

;; Optional: default indent width
(setq tcl-indent-level 4)
```
