import * as vscode from 'vscode';
import { DiffContentProvider } from './diffContentProvider';

export class EditEngine {
  constructor(private readonly diffProvider: DiffContentProvider) {}

  async applyInlineEdit(
    editor: vscode.TextEditor,
    newText: string,
  ): Promise<void> {
    const document = editor.document;
    const selection = editor.selection;
    const range = selection.isEmpty
      ? new vscode.Range(
          document.positionAt(0),
          document.positionAt(document.getText().length),
        )
      : new vscode.Range(selection.start, selection.end);

    const edit = new vscode.WorkspaceEdit();
    edit.replace(document.uri, range, newText);
    await vscode.workspace.applyEdit(edit);
  }

  async previewEdit(
    editor: vscode.TextEditor,
    newText: string,
  ): Promise<void> {
    const originalUri = editor.document.uri;
    const previewUri = this.diffProvider.registerPreview(
      originalUri,
      newText,
    );

    await vscode.commands.executeCommand(
      'vscode.diff',
      originalUri,
      previewUri,
      'Vultr Kimi: Proposed changes',
      {
        preview: true,
      },
    );
  }
}
