// Tcl scanner — extracts top-level declarations from a file.
//
// This is not a real Tcl parser. It's a line-oriented regex scanner with
// brace-depth tracking, deliberately simple and fast. It recognises:
//
//   - `proc NAME {ARGS} { BODY }`
//   - `namespace eval NAME { BODY }`
//   - `variable NAME ?VALUE?`             (at any depth)
//   - `set NAME ?VALUE?`                  (at top level, best-effort)
//   - `package require NAME ?VERSION?`
//   - `package provide NAME VERSION`
//   - `source PATH`
//
// For each declaration we produce a symbol with its name range (line + col
// span on the file it was declared on) and an enclosing "body range"
// covering the braces, so outline folding looks right.
//
// Everything here is pure: no `vscode` imports, so the harness can execute
// it in plain Node without the VS Code runtime.

export type SymbolKind =
  | "proc"
  | "namespace"
  | "variable"
  | "set"
  | "package-require"
  | "package-provide"
  | "source";

export interface Position {
  line: number; // 0-indexed
  character: number;
}

export interface Range {
  start: Position;
  end: Position;
}

export interface ExtractedSymbol {
  kind: SymbolKind;
  name: string;
  /** Range of the identifier itself — used for go-to-definition target. */
  selectionRange: Range;
  /** Full range of the declaration including braces — used for outline folding. */
  fullRange: Range;
  /** `proc` arguments as a raw string, or package version, or source path. */
  detail?: string;
  /** Namespace containing this symbol, e.g. `::foo::bar`. Empty string = global. */
  container: string;
}

export interface ScanResult {
  symbols: ExtractedSymbol[];
  /** Number of unbalanced braces at EOF — 0 means well-formed. Positive = too many `{`. */
  braceImbalance: number;
  /** Number of unbalanced brackets at EOF. */
  bracketImbalance: number;
}

// -----------------------------------------------------------------------------
// Tokenisation helpers

/**
 * Strip a trailing line comment from a source line. Honors that `#` is a
 * comment only when in command position (start of line, possibly after `;`).
 * Returns the line with any trailing comment replaced by spaces so column
 * positions remain stable.
 */
function stripComment(line: string): string {
  // fast path: no #
  const hashIdx = line.indexOf("#");
  if (hashIdx === -1) return line;

  // comment at start of line (after optional whitespace)
  if (/^\s*#/.test(line)) {
    return line.replace(/^(\s*)#.*$/, (_m, sp) => sp + " ".repeat(line.length - sp.length));
  }
  // after a semicolon terminator
  const m = line.match(/;\s*#/);
  if (m && m.index !== undefined) {
    const keep = line.slice(0, m.index + 1); // keep through the `;`
    return keep + " ".repeat(line.length - keep.length);
  }
  return line;
}

/**
 * Scan a line counting brace and bracket delta, ignoring braces inside
 * double-quoted strings. Returns the net delta for braces and brackets.
 *
 * Simplification: we treat `\{` / `\}` as escaped (ignored) and treat braces
 * inside `"..."` strings as literals. Braces inside braces are of course
 * counted because they ARE nested scopes.
 */
function countDeltas(line: string): { brace: number; bracket: number } {
  let brace = 0;
  let bracket = 0;
  let inString = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "\\") {
      i++; // skip next char
      continue;
    }
    if (inString) {
      if (c === '"') inString = false;
      continue;
    }
    switch (c) {
      case '"':
        inString = true;
        break;
      case "{":
        brace++;
        break;
      case "}":
        brace--;
        break;
      case "[":
        bracket++;
        break;
      case "]":
        bracket--;
        break;
    }
  }
  return { brace, bracket };
}

// -----------------------------------------------------------------------------
// Scanner

// Tcl allows hyphens in identifiers — common in procs like `format-date`.
const IDENT = String.raw`[A-Za-z_][\w\-]*`;
const QUAL = String.raw`(?:::)?${IDENT}(?:::${IDENT})*`;

const RE_PROC = new RegExp(
  String.raw`(^|[;{\[])\s*(proc)\s+(${QUAL})\s+(\{[^{}]*\}|\S+)`
);
const RE_NAMESPACE_EVAL = new RegExp(
  String.raw`(^|[;{\[])\s*(namespace)\s+eval\s+(${QUAL})`
);
const RE_VARIABLE = new RegExp(
  String.raw`(^|[;{\[])\s*(variable)\s+(${IDENT})`
);
const RE_SET = new RegExp(
  String.raw`(^|[;{\[])\s*(set)\s+(${QUAL})`
);
const RE_PACKAGE_REQUIRE =
  /(^|[;{\[])\s*package\s+require\s+(?:-exact\s+)?([A-Za-z_][\w:.-]*)(?:\s+([\d.]+))?/;
const RE_PACKAGE_PROVIDE =
  /(^|[;{\[])\s*package\s+provide\s+([A-Za-z_][\w:.-]*)\s+([\d.]+)/;
const RE_SOURCE = /(^|[;{\[])\s*source\s+(?:-encoding\s+\S+\s+)?([^\s;{}\[\]]+)/;

export function scan(text: string): ScanResult {
  const lines = text.split(/\r?\n/);
  const symbols: ExtractedSymbol[] = [];

  // Track nesting: a stack of open contexts. Each entry records the kind
  // (proc/namespace) and the brace depth at which it was opened. When the
  // depth falls back to that value we pop.
  interface Frame {
    kind: "proc" | "namespace";
    name: string; // fully qualified
    braceDepthAtOpen: number;
    startLine: number;
    startCol: number;
    nameRange: Range;
    detail?: string;
  }
  const frames: Frame[] = [];
  let braceDepth = 0;
  let bracketDepth = 0;

  const containerOf = (): string => {
    // Build the container name from the nearest enclosing namespace frame.
    for (let i = frames.length - 1; i >= 0; i--) {
      if (frames[i].kind === "namespace") return frames[i].name;
    }
    return "";
  };

  const qualify = (name: string): string => {
    if (name.startsWith("::")) return name;
    const c = containerOf();
    if (!c) return name;
    return `${c}::${name}`;
  };

  for (let lineNo = 0; lineNo < lines.length; lineNo++) {
    const rawLine = lines[lineNo];
    const line = stripComment(rawLine);

    // Match all declarations that can appear on this line BEFORE updating
    // brace depth — the declaration's `{` opens a new block AFTER being
    // matched.

    // proc
    {
      const m = line.match(RE_PROC);
      if (m && m.index !== undefined) {
        const name = m[3];
        const argsText = m[4];
        const prefix = m[0].slice(0, m[0].length - m[3].length - (argsText.length + 1));
        const startCol = (m.index ?? 0) + prefix.length;
        const nameRange: Range = {
          start: { line: lineNo, character: startCol },
          end: { line: lineNo, character: startCol + name.length },
        };
        const sym: ExtractedSymbol = {
          kind: "proc",
          name: qualify(name),
          selectionRange: nameRange,
          fullRange: nameRange, // extended when the block closes
          detail: argsText.startsWith("{") ? argsText.slice(1, -1).trim() : argsText,
          container: containerOf(),
        };
        symbols.push(sym);

        // If the body `{` is on this line, push a frame; else we still push
        // one — typical Tcl places `{` on the same line as `proc`.
        const openBraceRel = line.indexOf("{", m.index + m[0].length - argsText.length + argsText.length);
        if (openBraceRel !== -1) {
          frames.push({
            kind: "proc",
            name: sym.name,
            braceDepthAtOpen: braceDepth, // before we process this line's deltas
            startLine: lineNo,
            startCol: m.index + m[1].length,
            nameRange,
            detail: sym.detail,
          });
        }
      }
    }

    // namespace eval
    {
      const m = line.match(RE_NAMESPACE_EVAL);
      if (m && m.index !== undefined) {
        const name = m[3];
        const qualified = name.startsWith("::") ? name : qualify(name);
        // Compute column where name begins.
        const prefix = m[0].slice(0, m[0].length - name.length);
        const startCol = m.index + prefix.length;
        const nameRange: Range = {
          start: { line: lineNo, character: startCol },
          end: { line: lineNo, character: startCol + name.length },
        };
        symbols.push({
          kind: "namespace",
          name: qualified,
          selectionRange: nameRange,
          fullRange: nameRange,
          container: containerOf(),
        });
        frames.push({
          kind: "namespace",
          name: qualified,
          braceDepthAtOpen: braceDepth,
          startLine: lineNo,
          startCol: m.index + m[1].length,
          nameRange,
        });
      }
    }

    // variable
    {
      const m = line.match(RE_VARIABLE);
      if (m && m.index !== undefined) {
        const name = m[3];
        const prefix = m[0].slice(0, m[0].length - name.length);
        const startCol = m.index + prefix.length;
        const range: Range = {
          start: { line: lineNo, character: startCol },
          end: { line: lineNo, character: startCol + name.length },
        };
        symbols.push({
          kind: "variable",
          name: qualify(name),
          selectionRange: range,
          fullRange: range,
          container: containerOf(),
        });
      }
    }

    // set (top-level only, to avoid polluting index with every local)
    if (frames.length === 0) {
      const m = line.match(RE_SET);
      if (m && m.index !== undefined) {
        const name = m[3];
        const prefix = m[0].slice(0, m[0].length - name.length);
        const startCol = m.index + prefix.length;
        const range: Range = {
          start: { line: lineNo, character: startCol },
          end: { line: lineNo, character: startCol + name.length },
        };
        symbols.push({
          kind: "set",
          name: qualify(name),
          selectionRange: range,
          fullRange: range,
          container: "",
        });
      }
    }

    // package require
    {
      const m = line.match(RE_PACKAGE_REQUIRE);
      if (m && m.index !== undefined) {
        const name = m[2];
        const version = m[3];
        const start = line.indexOf(name, m.index);
        const range: Range = {
          start: { line: lineNo, character: start },
          end: { line: lineNo, character: start + name.length },
        };
        symbols.push({
          kind: "package-require",
          name,
          selectionRange: range,
          fullRange: range,
          detail: version,
          container: "",
        });
      }
    }

    // package provide
    {
      const m = line.match(RE_PACKAGE_PROVIDE);
      if (m && m.index !== undefined) {
        const name = m[2];
        const version = m[3];
        const start = line.indexOf(name, m.index);
        const range: Range = {
          start: { line: lineNo, character: start },
          end: { line: lineNo, character: start + name.length },
        };
        symbols.push({
          kind: "package-provide",
          name,
          selectionRange: range,
          fullRange: range,
          detail: version,
          container: "",
        });
      }
    }

    // source
    {
      const m = line.match(RE_SOURCE);
      if (m && m.index !== undefined) {
        const path = m[2];
        const start = line.indexOf(path, m.index);
        const range: Range = {
          start: { line: lineNo, character: start },
          end: { line: lineNo, character: start + path.length },
        };
        symbols.push({
          kind: "source",
          name: path,
          selectionRange: range,
          fullRange: range,
          container: containerOf(),
        });
      }
    }

    // --- Update brace/bracket depth for this line's closers. ---------------
    const delta = countDeltas(line);
    braceDepth += delta.brace;
    bracketDepth += delta.bracket;

    // Pop any frames whose braces just closed.
    while (frames.length > 0 && braceDepth <= frames[frames.length - 1].braceDepthAtOpen) {
      const f = frames.pop()!;
      // Find matching symbol (by kind+name+startLine) and extend its fullRange.
      for (let i = symbols.length - 1; i >= 0; i--) {
        const s = symbols[i];
        if (
          ((f.kind === "proc" && s.kind === "proc") ||
            (f.kind === "namespace" && s.kind === "namespace")) &&
          s.name === f.name &&
          s.selectionRange.start.line === f.startLine
        ) {
          s.fullRange = {
            start: { line: f.startLine, character: f.startCol },
            end: { line: lineNo, character: rawLine.length },
          };
          break;
        }
      }
    }
  }

  return {
    symbols,
    braceImbalance: braceDepth,
    bracketImbalance: bracketDepth,
  };
}
