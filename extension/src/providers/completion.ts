import * as vscode from "vscode";
import type { WorkspaceIndex } from "../index";
import { BUILTINS, OPTION_FLAGS } from "../data/builtins";

export class TclCompletionProvider implements vscode.CompletionItemProvider {
  constructor(private readonly index: WorkspaceIndex) {}

  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
    _token: vscode.CancellationToken,
    context: vscode.CompletionContext
  ): vscode.CompletionItem[] {
    const line = document.lineAt(position.line).text;
    const linePrefix = line.slice(0, position.character);

    // Option-flag completion when the user typed `-`.
    if (context.triggerCharacter === "-" || /\s-$/.test(linePrefix)) {
      return this.optionFlags(linePrefix);
    }

    // Otherwise: built-ins + user procs.
    const items: vscode.CompletionItem[] = [];

    for (const b of BUILTINS) {
      const item = new vscode.CompletionItem(b.name, vscode.CompletionItemKind.Function);
      item.detail = b.signature;
      item.documentation = new vscode.MarkdownString(b.summary);
      items.push(item);
    }

    for (const file of this.index.allFiles()) {
      for (const sym of file.result.symbols) {
        if (sym.kind !== "proc" && sym.kind !== "namespace") continue;
        const item = new vscode.CompletionItem(
          sym.name,
          sym.kind === "namespace"
            ? vscode.CompletionItemKind.Module
            : vscode.CompletionItemKind.Function
        );
        item.detail = sym.kind === "proc" ? `proc (${sym.detail ?? ""})` : "namespace";
        items.push(item);
      }
    }

    return items;
  }

  private optionFlags(linePrefix: string): vscode.CompletionItem[] {
    // Walk backwards to find the command that owns this argument list. Look
    // for the nearest unnested command token — roughly the first word after
    // the nearest unmatched `[` or `;` or line start.
    const commandMatch =
      /(?:^|[\[;{])\s*((?:ttk::|tk_)?[A-Za-z_][\w]*)\b/g;
    let lastName = "";
    let m: RegExpExecArray | null;
    while ((m = commandMatch.exec(linePrefix))) {
      lastName = m[1];
    }
    // package require is two words — handle the common multi-word case.
    const pkgReq = /\bpackage\s+require\b/.test(linePrefix);
    const key = pkgReq ? "package require" : lastName;
    const flags = OPTION_FLAGS[key] ?? OPTION_FLAGS["*"];
    return flags.map((f) => {
      const ci = new vscode.CompletionItem(f, vscode.CompletionItemKind.Property);
      ci.insertText = f.startsWith("-") ? f.slice(1) : f; // user typed `-` already
      return ci;
    });
  }
}
