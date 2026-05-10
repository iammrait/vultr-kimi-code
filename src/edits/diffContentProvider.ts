import * as vscode from 'vscode';

interface DiffEntry {
  targetUri: vscode.Uri;
  content: string;
}

export class DiffContentProvider implements vscode.TextDocumentContentProvider {
  static readonly scheme = 'vultr-kimi-diff';

  private readonly entries = new Map<string, DiffEntry>();
  private readonly onDidChangeEmitter =
    new vscode.EventEmitter<vscode.Uri>();

  readonly onDidChange = this.onDidChangeEmitter.event;

  provideTextDocumentContent(uri: vscode.Uri): string {
    const key = uri.toString();
    const entry = this.entries.get(key);
    return entry?.content ?? '';
  }

  registerPreview(target: vscode.Uri, content: string): vscode.Uri {
    const diffUri = vscode.Uri.parse(
      `${DiffContentProvider.scheme}:${target.toString()}`,
    );
    this.entries.set(diffUri.toString(), {
      targetUri: target,
      content,
    });
    this.onDidChangeEmitter.fire(diffUri);
    return diffUri;
  }
}
