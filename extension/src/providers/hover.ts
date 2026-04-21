import * as vscode from "vscode";
import type { WorkspaceIndex } from "../index";
import { lookupBuiltin } from "../data/builtins";

const TCL_IDENTIFIER = /(?:::)?[A-Za-z_][\w]*(?:::[A-Za-z_][\w]*)*/g;

export class TclHoverProvider implements vscode.HoverProvider {
  constructor(private readonly index: WorkspaceIndex) {}

  provideHover(document: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
    const word = readIdentifierAt(document, position);
    if (!word) return undefined;

    const md = new vscode.MarkdownString();
    md.isTrusted = true;
    md.supportHtml = false;

    // 1. User-defined proc?
    const userHits = this.index.findProc(word);
    if (userHits.length > 0) {
      for (const { sym, file } of userHits) {
        md.appendCodeblock(`proc ${sym.name} {${sym.detail ?? ""}}`, "tcl");
        md.appendMarkdown(
          `\nDefined in \`${shortPath(file.path)}\` line ${sym.selectionRange.start.line + 1}.\n\n`
        );
      }
      return new vscode.Hover(md);
    }

    // 2. Built-in?
    const base = vscode.workspace
      .getConfiguration("tclTkForge")
      .get<string>("manpageBase", "https://www.tcl-lang.org/man/tcl8.6");
    const builtin = lookupBuiltin(word);
    if (builtin) {
      md.appendCodeblock(builtin.signature, "tcl");
      md.appendMarkdown(`\n${builtin.summary}\n\n`);
      md.appendMarkdown(`[📖 ${builtin.name}(n)](${base}/${builtin.manpage})`);
      return new vscode.Hover(md);
    }
    return undefined;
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

function shortPath(p: string): string {
  const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (root && p.startsWith(root)) return p.slice(root.length + 1);
  return p;
}
