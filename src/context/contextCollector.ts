import * as vscode from 'vscode';
import { exec } from 'child_process';
import * as path from 'path';
import { promisify } from 'util';

const execAsync = promisify(exec);

const MAX_CONTEXT_CHARS = 10_000;
const MAX_FILE_SNIPPET_CHARS = 1000;

export class ContextCollector {
  async collectContext(): Promise<string> {
    const parts: string[] = [];

    const editor = vscode.window.activeTextEditor;
    if (editor) {
      const doc = editor.document;
      const selection = editor.selection;
      const fullText = doc.getText();
      parts.push(`Active file: ${doc.fileName}`);

      if (!selection.isEmpty) {
        parts.push(
          'Selected code:\n' +
            doc.getText(selection).slice(0, MAX_FILE_SNIPPET_CHARS),
        );
      } else {
        parts.push(
          'Active file snippet:\n' + fullText.slice(0, MAX_FILE_SNIPPET_CHARS),
        );
      }

      const diagnostics = vscode.languages
        .getDiagnostics(doc.uri)
        .slice(0, 20)
        .map((d) => `${d.severity}: ${d.message} @ ${d.range.start.line + 1}`);
      if (diagnostics.length > 0) {
        parts.push('Diagnostics:\n' + diagnostics.join('\n'));
      }
    }

    const workspaceSnippets = await this.collectWorkspaceSnippets();
    if (workspaceSnippets) {
      parts.push('Workspace snippets:\n' + workspaceSnippets);
    }

    const gitDiff = await this.collectGitDiff();
    if (gitDiff) {
      parts.push('Git diff snippet:\n' + gitDiff);
    }

    const terminalLogs = this.collectTerminalLogs();
    if (terminalLogs) {
      parts.push('Recent terminal output:\n' + terminalLogs);
    }

    let result = parts.join('\n\n');
    if (result.length > MAX_CONTEXT_CHARS) {
      result = result.slice(-MAX_CONTEXT_CHARS);
    }
    return result;
  }

  private async collectWorkspaceSnippets(): Promise<string | undefined> {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) {
      return undefined;
    }
    const files = await vscode.workspace.findFiles(
      '**/*.{ts,tsx,js,jsx,py,go,rs,java,cs}',
      '**/node_modules/**',
      50,
    );
    const snippets: string[] = [];
    for (const file of files) {
      const doc = await vscode.workspace.openTextDocument(file);
      snippets.push(`File: ${path.relative(folder.uri.fsPath, file.fsPath)}
${doc.getText().slice(0, 400)}`);
      if (snippets.join('\n\n').length > MAX_CONTEXT_CHARS / 2) {
        break;
      }
    }
    return snippets.join('\n\n');
  }

  private async collectGitDiff(): Promise<string | undefined> {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) {
      return undefined;
    }
    try {
      const { stdout } = await execAsync('git diff --unified=3', {
        cwd: folder.uri.fsPath,
      });
      if (!stdout.trim()) {
        return undefined;
      }
      return stdout.slice(0, 2000);
    } catch {
      return undefined;
    }
  }

  private collectTerminalLogs(): string | undefined {
    const terminal = vscode.window.terminals[0];
    if (!terminal) {
      return undefined;
    }
    // VS Code exposes a proposed onDidWriteTerminalData API; for safety,
    // we rely on user-provided logs via selection when needed.
    return undefined;
  }
}
