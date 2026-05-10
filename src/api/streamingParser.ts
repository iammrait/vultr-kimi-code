import {
  ChatCompletionStreamEvent,
  ChatCompletionResponse,
  ChatCompletionResponseChoice,
  ChatCompletionResponseUsage,
} from './types';

export interface StreamingCallbacks {
  onToken: (text: string) => void;
  onEnd: (final: ChatCompletionResponse) => void;
  onError: (error: unknown) => void;
}

export class StreamingParser {
  private buffer = '';

  constructor(private readonly callbacks: StreamingCallbacks) {}

  feed(chunk: string): void {
    this.buffer += chunk;

    const events = this.buffer.split('\n\n');
    this.buffer = events.pop() ?? '';

    for (const rawEvent of events) {
      const lines = rawEvent
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      for (const line of lines) {
        if (!line.startsWith('data:')) {
          continue;
        }
        const data = line.slice('data:'.length).trim();
        if (data === '[DONE]') {
          return;
        }

        try {
          const parsed = JSON.parse(data) as ChatCompletionStreamEvent;
          const textParts: string[] = [];
          for (const choice of parsed.choices) {
            if (choice.delta.content) {
              textParts.push(choice.delta.content);
            }
          }
          if (textParts.length > 0) {
            this.callbacks.onToken(textParts.join(''));
          }
        } catch (error) {
          this.callbacks.onError(error);
        }
      }
    }
  }

  complete(
    collectedText: string,
    model: string,
    usage?: ChatCompletionResponseUsage,
  ): void {
    const choice: ChatCompletionResponseChoice = {
      index: 0,
      message: {
        role: 'assistant',
        content: collectedText,
      },
      finish_reason: 'stop',
    };
    const final: ChatCompletionResponse = {
      id: '',
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [choice],
      usage,
    };
    this.callbacks.onEnd(final);
  }
}