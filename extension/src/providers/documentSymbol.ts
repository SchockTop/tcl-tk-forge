import * as vscode from "vscode";
import type { WorkspaceIndex } from "../index";
import { scan, type ExtractedSymbol } from "../scanner";

export class TclDocumentSymbolProvider implements vscode.DocumentSymbolProvider {
  constructor(private readonly index: WorkspaceIndex) {}

  provideDocumentSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
    // Use the freshest scan — index may lag for unsaved edits.
    const result = scan(document.getText());
    // Re-use the freshly-scanned result in the index so other providers don't
    // double-scan when invoked in the same tick.
    this.index.setFile(document.uri.fsPath, document.getText(), document.version);

    return buildTree(result.symbols);
  }
}

function kindOf(s: ExtractedSymbol): vscode.SymbolKind {
  switch (s.kind) {
    case "proc":
      return vscode.SymbolKind.Function;
    case "namespace":
      return vscode.SymbolKind.Namespace;
    case "variable":
    case "set":
      return vscode.SymbolKind.Variable;
    case "package-require":
    case "package-provide":
      return vscode.SymbolKind.Package;
    case "source":
      return vscode.SymbolKind.File;
  }
}

function toVsRange(r: {
  start: { line: number; character: number };
  end: { line: number; character: number };
}): vscode.Range {
  return new vscode.Range(
    new vscode.Position(r.start.line, r.start.character),
    new vscode.Position(r.end.line, r.end.character)
  );
}

/**
 * Turn the flat symbol list into a nested outline: namespaces contain procs
 * and variables; everything else sits at the top level.
 */
function buildTree(symbols: ExtractedSymbol[]): vscode.DocumentSymbol[] {
  // Sort by start line so containers are visited before their children.
  const sorted = [...symbols].sort(
    (a, b) =>
      a.fullRange.start.line - b.fullRange.start.line ||
      a.fullRange.start.character - b.fullRange.start.character
  );

  const nodes = sorted.map((s) => {
    const detail = s.detail ? `(${s.detail})` : s.kind;
    const node = new vscode.DocumentSymbol(
      displayName(s),
      detail,
      kindOf(s),
      toVsRange(s.fullRange),
      toVsRange(s.selectionRange)
    );
    return { sym: s, node };
  });

  const roots: vscode.DocumentSymbol[] = [];
  for (const { sym, node } of nodes) {
    // Find the innermost namespace whose fullRange strictly contains sym.
    let parent: vscode.DocumentSymbol | undefined;
    for (const candidate of nodes) {
      if (candidate.sym === sym) continue;
      if (candidate.sym.kind !== "namespace") continue;
      const cr = candidate.sym.fullRange;
      const sr = sym.fullRange;
      if (
        (cr.start.line < sr.start.line ||
          (cr.start.line === sr.start.line && cr.start.character <= sr.start.character)) &&
        (cr.end.line > sr.end.line ||
          (cr.end.line === sr.end.line && cr.end.character >= sr.end.character))
      ) {
        parent = candidate.node;
      }
    }
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}

function displayName(s: ExtractedSymbol): string {
  // In the outline we prefer the tail: ::foo::bar::baz -> baz.
  const tail = s.name.split("::").filter(Boolean).pop() ?? s.name;
  return tail || s.name;
}
