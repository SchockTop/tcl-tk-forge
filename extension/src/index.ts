// Workspace symbol index.
//
// Keeps a per-file ScanResult in memory, rebuilt whenever the file changes.
// Providers query it for cross-file lookups (go-to-definition, workspace
// symbols, hover-on-user-proc, completion on user-defined procs).
//
// This module has no `vscode` imports — the extension shell is responsible
// for feeding it file paths and contents and for wiring up watchers. That
// keeps the index trivially unit-testable in the harness.

import { scan, type ScanResult, type ExtractedSymbol } from "./scanner";

export interface IndexedFile {
  path: string;
  result: ScanResult;
  version: number; // monotonically increasing, used for change detection
}

export class WorkspaceIndex {
  private files = new Map<string, IndexedFile>();

  setFile(path: string, text: string, version = 0): IndexedFile {
    const result = scan(text);
    const entry: IndexedFile = { path, result, version };
    this.files.set(path, entry);
    return entry;
  }

  deleteFile(path: string): void {
    this.files.delete(path);
  }

  hasFile(path: string): boolean {
    return this.files.has(path);
  }

  getFile(path: string): IndexedFile | undefined {
    return this.files.get(path);
  }

  allFiles(): IndexedFile[] {
    return [...this.files.values()];
  }

  /**
   * Find all symbols matching a predicate across the whole workspace.
   */
  findSymbols(pred: (sym: ExtractedSymbol, file: IndexedFile) => boolean): Array<{
    sym: ExtractedSymbol;
    file: IndexedFile;
  }> {
    const out: Array<{ sym: ExtractedSymbol; file: IndexedFile }> = [];
    for (const file of this.files.values()) {
      for (const sym of file.result.symbols) {
        if (pred(sym, file)) out.push({ sym, file });
      }
    }
    return out;
  }

  /**
   * Find a proc definition by its fully-qualified name. If the search name
   * is unqualified, also try matching procs whose *tail* matches.
   */
  findProc(name: string): Array<{ sym: ExtractedSymbol; file: IndexedFile }> {
    const qualified = name.startsWith("::") ? name : `::${name}`;
    const bareName = name.replace(/^::/, "");
    const tail = bareName.split("::").pop()!;

    return this.findSymbols((s) => {
      if (s.kind !== "proc") return false;
      const sq = s.name.startsWith("::") ? s.name : `::${s.name}`;
      if (sq === qualified) return true;
      // Allow unqualified lookup to hit any matching tail.
      if (!name.includes("::") && (s.name === tail || s.name.endsWith(`::${tail}`))) {
        return true;
      }
      return false;
    });
  }

  /** Symbols matching a substring, for WorkspaceSymbolProvider. */
  searchSymbols(query: string, limit = 100): Array<{
    sym: ExtractedSymbol;
    file: IndexedFile;
  }> {
    const q = query.toLowerCase();
    const out: Array<{ sym: ExtractedSymbol; file: IndexedFile }> = [];
    for (const file of this.files.values()) {
      for (const sym of file.result.symbols) {
        if (sym.kind === "proc" || sym.kind === "namespace") {
          if (sym.name.toLowerCase().includes(q)) {
            out.push({ sym, file });
            if (out.length >= limit) return out;
          }
        }
      }
    }
    return out;
  }
}
