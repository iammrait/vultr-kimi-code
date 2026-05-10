import * as vscode from 'vscode';
import { Logger } from '../logging';
import { Configuration } from '../configuration';

const SECRET_KEY = 'vultrKimi.apiKey';

export class AuthManager {
  constructor(
    private readonly secrets: vscode.SecretStorage,
    _configuration: Configuration,
    private readonly logger: Logger,
  ) {}

  async getApiKey(): Promise<string | undefined> {
    const envKey = process.env.VULTR_API_KEY;
    if (envKey && envKey.trim().length > 0) {
      return envKey.trim();
    }

    const stored = await this.secrets.get(SECRET_KEY);
    return stored ?? undefined;
  }

  async setApiKey(apiKey: string): Promise<void> {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      throw new Error('API key cannot be empty');
    }
    await this.secrets.store(SECRET_KEY, trimmed);
    this.logger.info('Vultr API key stored in SecretStorage');
  }

  async clearApiKey(): Promise<void> {
    await this.secrets.delete(SECRET_KEY);
    this.logger.info('Vultr API key removed from SecretStorage');
  }

  async ensureApiKey(): Promise<string | undefined> {
    const existing = await this.getApiKey();
    if (existing) {
      return existing;
    }

    const input = await vscode.window.showInputBox({
      prompt: 'Enter your Vultr Inference API key',
      ignoreFocusOut: true,
      password: true,
      placeHolder: 'vultr_xxxxxxxxxxxxxxxxxxxx',
      validateInput: (value: string): string | undefined =>
        value.trim().length === 0 ? 'API key is required' : undefined,
    });

    if (!input) {
      vscode.window.showWarningMessage('Vultr Kimi Code: API key is required to use the assistant.');
      return undefined;
    }

    await this.setApiKey(input);
    return input.trim();
  }
}
