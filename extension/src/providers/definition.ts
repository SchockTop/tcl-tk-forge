import * as vscode from "vscode";
import type { WorkspaceIndex } from "../index";

// Identifier at the cursor may be a bare proc name, a ::qualified name, or a
// word inside `[cmd ...]`. We grab a Tcl-shaped word with optional :: segments.
const TCL_IDENTIFIER = /(?:::)?[A-Za-z_][\w]*(?:::[A-Za-z_][\w]*)*/g;

export class TclDefinitionProvider implements vscode.DefinitionProvider {
  constructor(private readonly index: WorkspaceIndex) {}

  provideDefinition(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.Definition | undefined {
    const word = readIdentifierAt(document, position);
    if (!word) return undefined;

    const hits = this.index.findProc(word);
    if (hits.length === 0) return undefined;

    return hits.map(
      ({ sym, file }) =>
        new vscode.Location(
          vscode.Uri.file(file.path),
          new vscode.Range(
            new vscode.Position(sym.selectionRange.start.line, sym.selectionRange.start.character),
            new vscode.Position(sym.selectionRange.end.line, sym.selectionRange.end.character)
          )
        )
    );
  }
}

function readIdentifierAt(doc: vscode.TextDocument, pos: vscode.Position): string | undefined {
  const line = doc.lineAt(pos.line).text;
  TCL_IDENTIFIER.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TCL_IDENTIFIER.exec(line))) {
    const start = m.index;
    const end = start + m[0].length;
    if (pos.character >= start && pos.character <= end) return m[0];
  }
  return undefined;
}
