import * as vscode from 'vscode';

export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string, error?: unknown): void;
}

export function createLogger(): Logger {
  const channel = vscode.window.createOutputChannel('Vultr Kimi Code');

  function redactSecrets(input: string): string {
    return input.replace(/[A-Za-z0-9_-]{20,}/g, '***');
  }

  return {
    info(message: string): void {
      channel.appendLine(`[INFO] ${redactSecrets(message)}`);
    },
    warn(message: string): void {
      channel.appendLine(`[WARN] ${redactSecrets(message)}`);
    },
    error(message: string, error?: unknown): void {
      const errorMessage =
        error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? '');
      channel.appendLine(`[ERROR] ${redactSecrets(message)} - ${redactSecrets(errorMessage)}`);
    },
  };
}
