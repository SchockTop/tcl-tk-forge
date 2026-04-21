# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-04-21

### Added
- TextMate grammar (`syntaxes/tcl.tmLanguage.json`) with correct handling of:
  - Comments following opening braces
  - Brace-packed closing sequences
  - `[subst]`/heredoc-style content
  - `expr` sub-language substitutions
  - Namespace qualifiers and shebang lines
- Language configuration: auto-close brackets, folding, block comment toggle
- 23 snippets covering procs, namespaces, control flow, TclOO, and Tk widgets
- Workspace symbol index — scans all `.tcl`/`.tk`/`.tm`/`.itcl`/`.test` files on activation, updates incrementally on save
- Document outline provider (Explorer sidebar) with namespace nesting
- Workspace symbol search (`Ctrl+T`) across all indexed files
- Go-to-definition (`F12`) for user-defined procs and namespaces
- Hover documentation for 108 built-in commands with manpage links; also shows user-proc signatures and definition locations
- Completion provider: built-in commands, user procs/namespaces, and context-aware Tk option flags (`-relief`, `-padx`, etc.)
- Diagnostics: unbalanced brace/bracket detection (configurable)
- Settings: `tclTkForge.manpageBase`, `tclTkForge.indexGlob`, `tclTkForge.indexExcludeGlob`, `tclTkForge.diagnostics.balance`
- Test harness (`harness/`) with 12 grammar corpus fixtures and scanner/index/diagnostics assertion suites

[Unreleased]: https://github.com/Kleinschock/tcl-tk-forge/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Kleinschock/tcl-tk-forge/releases/tag/v0.1.0
