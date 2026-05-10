"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StreamingParser = void 0;
class StreamingParser {
    callbacks;
    buffer = '';
    constructor(callbacks) {
        this.callbacks = callbacks;
    }
    feed(chunk) {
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
                    const parsed = JSON.parse(data);
                    const textParts = [];
                    for (const choice of parsed.choices) {
                        if (choice.delta.content) {
                            textParts.push(choice.delta.content);
                        }
                    }
                    if (textParts.length > 0) {
                        this.callbacks.onToken(textParts.join(''));
                    }
                }
                catch (error) {
                    this.callbacks.onError(error);
                }
            }
        }
    }
    complete(collectedText, model, usage) {
        const choice = {
            index: 0,
            message: {
                role: 'assistant',
                content: collectedText,
            },
            finish_reason: 'stop',
        };
        const final = {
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
exports.StreamingParser = StreamingParser;
//# sourceMappingURL=streamingParser.js.map