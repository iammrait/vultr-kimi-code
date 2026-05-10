import * as vscode from 'vscode';
import { AuthManager } from '../auth/authManager';
import { Configuration } from '../configuration';
import { Logger } from '../logging';
import {
  ChatCompletionMessage,
  ChatCompletionRequest,
  ChatCompletionResponse,
  ModelsResponse,
} from './types';
import { StreamingParser } from './streamingParser';
import { createHashId } from '../util/hash';

interface CacheEntry {
  response: ChatCompletionResponse;
  timestamp: number;
}

export class VultrClient {
  private readonly statusBarItem: vscode.StatusBarItem;
  private readonly cache = new Map<string, CacheEntry>();
  private activeAbortController: AbortController | undefined;

  constructor(
    private readonly authManager: AuthManager,
    private readonly configuration: Configuration,
    private readonly logger: Logger,
  ) {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100,
    );
    this.statusBarItem.text = 'Kimi by Mr Ait: Idle';
    this.statusBarItem.tooltip = 'Vultr Kimi Code by Mr Ait';
    this.statusBarItem.show();
  }

  private updateStatus(text: string, isBusy: boolean): void {
    this.statusBarItem.text = isBusy ? `$(sync~spin) ${text}` : text;
  }

  async testConnection(): Promise<void> {
    const apiKey = await this.authManager.ensureApiKey();
    if (!apiKey) {
      return;
    }

    try {
      this.updateStatus('Kimi by Mr Ait: Testing…', true);
      const response = await fetch(`${this.configuration.baseUrl}/models`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });

      if (response.status === 401) {
        vscode.window.showErrorMessage(
          'Vultr Kimi Code: Unauthorized. Check your API key.',
        );
        return;
      }

      if (!response.ok) {
        vscode.window.showErrorMessage(
          `Vultr Kimi Code: Failed to reach Vultr models endpoint (${response.status}).`,
        );
        return;
      }

      const json = (await response.json()) as ModelsResponse;
      const modelCount = json.data.length;
      vscode.window.showInformationMessage(
        `Vultr Kimi Code: Connected. ${modelCount} models available.`,
      );
    } catch (error) {
      this.logger.error('Failed to test Vultr connection', error);
      vscode.window.showErrorMessage(
        `Vultr Kimi Code: Connection test failed: ${String(error)}`,
      );
    } finally {
      this.updateStatus('Kimi by Mr Ait: Ready', false);
    }
  }

  async listModels(): Promise<ModelsResponse> {
    const apiKey = await this.authManager.ensureApiKey();
    if (!apiKey) {
      throw new Error('Vultr API key is required');
    }

    const response = await fetch(`${this.configuration.baseUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (response.status === 401) {
      throw new Error('Unauthorized (401): Invalid or expired API key.');
    }

    if (!response.ok) {
      throw new Error(
        `Failed to list models (${response.status} ${response.statusText}).`,
      );
    }

    const json = (await response.json()) as ModelsResponse;
    return json;
  }

  cancelActiveRequest(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = undefined;
      this.updateStatus('Kimi by Mr Ait: Cancelled', false);
    }
  }

  async chat(
    messages: ChatCompletionMessage[],
    options: {
      stream?: boolean;
      onToken?: (token: string) => void;
      onEnd?: (response: ChatCompletionResponse) => void;
      onError?: (error: unknown) => void;
    } = {},
  ): Promise<ChatCompletionResponse | undefined> {
    const apiKey = await this.authManager.ensureApiKey();
    if (!apiKey) {
      return undefined;
    }

    const model = this.configuration.model;
    const stream = this.configuration.enableStreaming && options.stream;

    const requestBody: ChatCompletionRequest = {
      model,
      messages,
      stream,
      temperature: this.configuration.temperature,
      max_tokens: this.configuration.maxTokens,
    };

    const cacheKey = createHashId(
      JSON.stringify({ model, stream: !!stream, messages }),
    );
    if (!stream) {
      const cached = this.cache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < 60_000) {
        this.logger.info('Serving chat response from cache');
        options.onEnd?.(cached.response);
        return cached.response;
      }
    }

    try {
      this.updateStatus(`Kimi by Mr Ait: ${stream ? 'Streaming…' : 'Thinking…'}`, true);

      this.activeAbortController = new AbortController();

      const response = await fetch(
        `${this.configuration.baseUrl}/chat/completions`,
        {
          method: 'POST',
          signal: this.activeAbortController.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(requestBody),
        },
      );

      if (response.status === 401) {
        vscode.window.showErrorMessage(
          'Vultr Kimi Code: Unauthorized. Check your Vultr Inference API key.',
        );
        return undefined;
      }

      if (response.status === 429) {
        vscode.window.showErrorMessage(
          'Vultr Kimi Code: Rate limited (429). Please wait and try again.',
        );
        return undefined;
      }

      if (!response.ok) {
        vscode.window.showErrorMessage(
          `Vultr Kimi Code: Request failed (${response.status} ${response.statusText}).`,
        );
        return undefined;
      }

      if (!stream) {
        const json = (await response.json()) as ChatCompletionResponse;
        this.cache.set(cacheKey, { response: json, timestamp: Date.now() });
        options.onEnd?.(json);
        return json;
      }

      if (!response.body) {
        throw new Error('Streaming response body is empty');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let collectedText = '';

      const parser = new StreamingParser({
        onToken: (text: string): void => {
          collectedText += text;
          options.onToken?.(text);
        },
        onEnd: (final: ChatCompletionResponse): void => {
          this.cache.set(cacheKey, { response: final, timestamp: Date.now() });
          options.onEnd?.(final);
        },
        onError: (error: unknown): void => {
          options.onError?.(error);
        },
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        const chunk = decoder.decode(value, { stream: true });
        parser.feed(chunk);
      }

      parser.complete(collectedText, model);
      return undefined;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return undefined;
      }
      this.logger.error('Chat request failed', error);
      options.onError?.(error);
      vscode.window.showErrorMessage(
        `Vultr Kimi Code: Chat request failed: ${String(error)}`,
      );
      return undefined;
    } finally {
      this.activeAbortController = undefined;
      this.updateStatus('Kimi by Mr Ait: Ready', false);
    }
  }
}