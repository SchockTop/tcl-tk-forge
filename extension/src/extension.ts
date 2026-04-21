import * as vscode from "vscode";
import { WorkspaceIndex } from "./index";
import { TclDocumentSymbolProvider } from "./providers/documentSymbol";
import { TclWorkspaceSymbolProvider } from "./providers/workspaceSymbol";
import { TclDefinitionProvider } from "./providers/definition";
import { TclHoverProvider } from "./providers/hover";
import { TclCompletionProvider } from "./providers/completion";
import { TclDiagnostics } from "./diagnostics";

const SELECTOR: vscode.DocumentSelector = { language: "tcl", scheme: "file" };

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const index = new WorkspaceIndex();
  const diagnostics = new TclDiagnostics();
  context.subscriptions.push({ dispose: () => diagnostics.dispose() });

  // Initial indexing pass.
  const cfg = vscode.workspace.getConfiguration("tclTkForge");
  const includeGlob = cfg.get<string>("indexGlob", "**/*.{tcl,tk,tm,itcl,test}");
  const excludeGlob = cfg.get<string>(
    "indexExcludeGlob",
    "**/{node_modules,.git,out,dist,build}/**"
  );
  const diagnosticsEnabled = (): boolean =>
    vscode.workspace.getConfiguration("tclTkForge").get<boolean>("diagnostics.balance", true);

  const updateFile = (uri: vscode.Uri, text: string, version?: number): void => {
    const entry = index.setFile(uri.fsPath, text, version);
    if (diagnosticsEnabled()) {
      const lineCount = text.split(/\r?\n/).length;
      diagnostics.publish(uri, entry.result, lineCount);
    } else {
      diagnostics.clear(uri);
    }
  };

  const uris = await vscode.workspace.findFiles(includeGlob, excludeGlob);
  await Promise.all(
    uris.map(async (uri) => {
      try {
        const bytes = await vscode.workspace.fs.readFile(uri);
        const text = new TextDecoder("utf-8").decode(bytes);
        updateFile(uri, text);
      } catch {
        /* unreadable file — skip */
      }
    })
  );

  // Incremental updates.
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.languageId !== "tcl") return;
      updateFile(e.document.uri, e.document.getText(), e.document.version);
    }),
    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (doc.languageId !== "tcl") return;
      updateFile(doc.uri, doc.getText(), doc.version);
    }),
    vscode.workspace.onDidDeleteFiles((e) => {
      for (const uri of e.files) {
        index.deleteFile(uri.fsPath);
        diagnostics.clear(uri);
      }
    })
  );

  // Watchers for files opened via the file system (not via the editor).
  const watcher = vscode.workspace.createFileSystemWatcher(includeGlob);
  context.subscriptions.push(watcher);
  const onChanged = async (uri: vscode.Uri) => {
    try {
      const bytes = await vscode.workspace.fs.readFile(uri);
      const text = new TextDecoder("utf-8").decode(bytes);
      updateFile(uri, text);
    } catch {
      /* gone */
    }
  };
  watcher.onDidCreate(onChanged);
  watcher.onDidChange(onChanged);
  watcher.onDidDelete((uri) => {
    index.deleteFile(uri.fsPath);
    diagnostics.clear(uri);
  });

  // Providers.
  context.subscriptions.push(
    vscode.languages.registerDocumentSymbolProvider(
      SELECTOR,
      new TclDocumentSymbolProvider(index)
    ),
    vscode.languages.registerWorkspaceSymbolProvider(new TclWorkspaceSymbolProvider(index)),
    vscode.languages.registerDefinitionProvider(SELECTOR, new TclDefinitionProvider(index)),
    vscode.languages.registerHoverProvider(SELECTOR, new TclHoverProvider(index)),
    vscode.languages.registerCompletionItemProvider(
      SELECTOR,
      new TclCompletionProvider(index),
      "-",
      "$",
      ":"
    )
  );
}

export function deactivate(): void {
  /* noop */
}
