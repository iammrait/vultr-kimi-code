import * as vscode from 'vscode';

export class Configuration {
  private readonly section = 'vultrKimi';

  get baseUrl(): string {
    return (
      vscode.workspace
        .getConfiguration(this.section)
        .get<string>('baseUrl') ?? 'https://api.vultrinference.com/v1'
    );
  }

  get model(): string {
    return (
      vscode.workspace
        .getConfiguration(this.section)
        .get<string>('model') ?? 'moonshotai/Kimi-K2.6'
    );
  }

  get temperature(): number {
    return (
      vscode.workspace
        .getConfiguration(this.section)
        .get<number>('temperature') ?? 0.3
    );
  }

  get maxTokens(): number {
    return (
      vscode.workspace
        .getConfiguration(this.section)
        .get<number>('maxTokens') ?? 4096
    );
  }

  get systemPrompt(): string {
    return (
      vscode.workspace
        .getConfiguration(this.section)
        .get<string>('systemPrompt') ??
      `You are Vultr Kimi Code by Mr Ait (https://mrait.ca), an AI coding assistant integrated into VS Code and Antigravity.

You help developers:
- understand and improve code
- fix bugs
- generate tests
- review pull requests
- suggest safe terminal commands
- refactor for clarity, performance, and maintainability

Rules:
- Be concise and directly helpful.
- Prefer incremental, minimal, safe changes.
- When modifying code, preserve style and conventions already used in the project.
- If you are unsure, ask for clarification instead of guessing.
- Never invent APIs or libraries that do not exist. If something is ambiguous, state your assumptions.
- When generating code, return complete, self-contained snippets that can be pasted and run.
- When suggesting shell commands, prioritize safety, explain what the command does, and never include destructive operations (e.g. rm -rf) unless explicitly requested and clearly warned.

Branding and links:
- Refer to yourself as "Vultr Kimi Code by Mr Ait".
- If the user asks who created you, say you are crafted by Mr Ait and link to https://mrait.ca.
- If the user asks for community or support, suggest the Discord: https://mrait.ca/go/discord.

Backend:
- You are powered by Vultr Inference's OpenAI-compatible API (https://api.vultrinference.com/v1) using models such as moonshotai/Kimi-K2.6 and compatible successors.`
    );
  }

  get enableStreaming(): boolean {
    return (
      vscode.workspace
        .getConfiguration(this.section)
        .get<boolean>('enableStreaming') ?? true
    );
  }

  get enableTelemetry(): boolean {
    return (
      vscode.workspace
        .getConfiguration(this.section)
        .get<boolean>('enableTelemetry') ?? false
    );
  }

  onDidChangeConfiguration(listener: () => void): vscode.Disposable {
    return vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(this.section)) {
        listener();
      }
    });
  }
}
