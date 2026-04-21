# Contributing to Tcl/Tk Forge

Thank you for your interest in contributing! This guide covers everything you need to get from zero to a working development environment and your first pull request.

## Table of Contents

- [Project layout](#project-layout)
- [Prerequisites](#prerequisites)
- [Development setup](#development-setup)
- [Running the extension locally](#running-the-extension-locally)
- [Running the test harness](#running-the-test-harness)
- [Making changes](#making-changes)
- [Pull request guidelines](#pull-request-guidelines)
- [Reporting bugs](#reporting-bugs)

---

## Project layout

```
tcl-tk-forge/
├── extension/          The VS Code extension (TypeScript + esbuild)
│   ├── src/            Source code
│   │   ├── extension.ts          Activation entry point
│   │   ├── scanner.ts            Tcl scanner (regex + brace-depth)
│   │   ├── index.ts              Workspace symbol index
│   │   ├── diagnostics.ts        Brace/bracket balance checker
│   │   ├── data/builtins.ts      108 built-in command descriptors
│   │   └── providers/            VS Code language provider implementations
│   ├── syntaxes/       TextMate grammar
│   ├── snippets/       Snippet definitions
│   └── dist/           Compiled output (generated — do not edit)
└── harness/            Node-based self-test tool (no VS Code required)
    ├── corpus/         Sample .tcl files used as test input
    ├── assertions/     Expected tokenisation results (JSON)
    └── scanner-assertions/  Expected scanner results (JSON)
```

---

## Prerequisites

- **Node.js** 20 or later — [nodejs.org](https://nodejs.org/)
- **VS Code** 1.80 or later — for running and debugging the extension
- **Git**

---

## Development setup

```bash
# 1. Clone the repository
git clone https://github.com/Kleinschock/tcl-tk-forge.git
cd tcl-tk-forge

# 2. Install extension dependencies
cd extension
npm install

# 3. Install harness dependencies (optional — for tests)
cd ../harness
npm install
```

---

## Running the extension locally

1. Open the **root** `tcl-tk-forge/` folder in VS Code (not the `extension/` subfolder).
2. Press **`F5`** — this launches a new **Extension Development Host** window with the extension loaded.
3. Open any `.tcl` file in the host window and exercise the features.

To rebuild after making source changes:
```bash
cd extension
npm run build       # one-shot build
npm run watch       # rebuild on save
```

The `watch` script rebuilds automatically; the Extension Development Host reloads the extension on the next `F5` or via **Developer: Reload Window** (`Ctrl+Shift+P`).

To check types without building:
```bash
npm run typecheck
```

---

## Running the test harness

The harness runs entirely in Node — no VS Code instance required:

```bash
cd harness
npm test              # grammar + scanner + index tests
npm run test:grammar  # TextMate tokenisation only
npm run test:scanner  # Tcl scanner only
npm run test:index    # Workspace index only
npm run test:diagnostics  # Diagnostics only
```

A passing run exits with code `0` and prints a summary table. Failures print a diff of expected vs. actual token output.

**Adding a new test case:**
1. Add a `.tcl` file to `harness/corpus/`.
2. Run `node run.js --json` to generate the baseline assertion file in `harness/assertions/`.
3. Verify the output looks correct, then commit both files.

---

## Making changes

### Grammar (`syntaxes/tcl.tmLanguage.json`)
The grammar is a standard TextMate JSON grammar. After editing:
1. Rebuild the extension (`npm run build` in `extension/`).
2. Run `npm run test:grammar` in `harness/` to verify no regressions.
3. Add a corpus fixture if you're fixing a previously broken pattern.

### Built-in command data (`extension/src/data/builtins.ts`)
Each entry needs: `name`, `signature`, `summary`, `manpage` (path relative to `manpageBase`). Follow the existing format.

### Scanner (`extension/src/scanner.ts`)
The scanner is the core of indexing and diagnostics. Changing it should always be accompanied by updated scanner-assertion fixtures in `harness/scanner-assertions/`.

---

## Pull request guidelines

- **One concern per PR** — grammar fix, new snippet, new provider feature, etc.
- **Include a test** — add or update a harness corpus/assertion file for any grammar or scanner change.
- **Update CHANGELOG.md** — add an entry under `[Unreleased]` following the existing format.
- **Keep commits clean** — squash fixup commits before requesting review.
- **CI must pass** — the GitHub Actions workflow runs on every PR; a failing build blocks merge.

---

## Reporting bugs

Use the [GitHub issue tracker](https://github.com/Kleinschock/tcl-tk-forge/issues). The bug report template will ask for:
- A minimal `.tcl` snippet that reproduces the problem
- What you expected vs. what happened
- Your VS Code version and OS

For grammar bugs, a screenshot of the broken highlighting is very helpful.
