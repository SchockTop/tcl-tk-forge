// Diagnostics — publishes brace/bracket imbalance reported by the scanner as
// warnings. The scanner already computes these totals per scan (it has to, to
// pop frames correctly), so this is pure plumbing: turn the two integers into
// a `vscode.Diagnostic` anchored to the end of the file.
//
// We deliberately do not try to localise the imbalance to a specific line —
// doing that correctly (tracking the first unmatched opener or the first
// spurious closer) would need a second pass over the source. A single EOF
// marker is enough to catch the "I forgot a `}`" case, which is the whole
// point of the feature.

import * as vscode from "vscode";
import type { ScanResult } from "./scanner";
import { formatBalanceMessages } from "./diagnostics-format";

export class TclDiagnostics {
  private readonly collection: vscode.DiagnosticCollection;

  constructor() {
    this.collection = vscode.languages.createDiagnosticCollection("tcl");
  }

  dispose(): void {
    this.collection.dispose();
  }

  clear(uri: vscode.Uri): void {
    this.collection.delete(uri);
  }

  /** Publish diagnostics derived from a scan result. `lineCount` is the
   *  document's current line count — we anchor the EOF diagnostic there. */
  publish(uri: vscode.Uri, result: ScanResult, lineCount: number): void {
    const msgs = formatBalanceMessages(result);
    if (msgs.length === 0) {
      this.collection.delete(uri);
      return;
    }
    const anchor = new vscode.Range(
      Math.max(0, lineCount - 1), 0,
      Math.max(0, lineCount - 1), Number.MAX_SAFE_INTEGER
    );
    this.collection.set(
      uri,
      msgs.map((m) => new vscode.Diagnostic(anchor, m, vscode.DiagnosticSeverity.Warning))
    );
  }
}
