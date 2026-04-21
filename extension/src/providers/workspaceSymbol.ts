import * as vscode from "vscode";
import type { WorkspaceIndex } from "../index";

export class TclWorkspaceSymbolProvider implements vscode.WorkspaceSymbolProvider {
  constructor(private readonly index: WorkspaceIndex) {}

  provideWorkspaceSymbols(query: string): vscode.SymbolInformation[] {
    return this.index.searchSymbols(query).map(({ sym, file }) => {
      const kind =
        sym.kind === "namespace"
          ? vscode.SymbolKind.Namespace
          : vscode.SymbolKind.Function;
      const range = new vscode.Range(
        new vscode.Position(sym.selectionRange.start.line, sym.selectionRange.start.character),
        new vscode.Position(sym.selectionRange.end.line, sym.selectionRange.end.character)
      );
      return new vscode.SymbolInformation(
        sym.name,
        kind,
        sym.container,
        new vscode.Location(vscode.Uri.file(file.path), range)
      );
    });
  }
}
