"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.VultrClient = void 0;
const vscode = __importStar(require("vscode"));
const streamingParser_1 = require("./streamingParser");
const hash_1 = require("../util/hash");
class VultrClient {
    authManager;
    configuration;
    logger;
    statusBarItem;
    cache = new Map();
    activeAbortController;
    constructor(authManager, configuration, logger) {
        this.authManager = authManager;
        this.configuration = configuration;
        this.logger = logger;
        this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        this.statusBarItem.text = 'Kimi by Mr Ait: Idle';
        this.statusBarItem.tooltip = 'Vultr Kimi Code by Mr Ait';
        this.statusBarItem.show();
    }
    updateStatus(text, isBusy) {
        this.statusBarItem.text = isBusy ? `$(sync~spin) ${text}` : text;
    }
    async testConnection() {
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
                vscode.window.showErrorMessage('Vultr Kimi Code: Unauthorized. Check your API key.');
                return;
            }
            if (!response.ok) {
                vscode.window.showErrorMessage(`Vultr Kimi Code: Failed to reach Vultr models endpoint (${response.status}).`);
                return;
            }
            const json = (await response.json());
            const modelCount = json.data.length;
            vscode.window.showInformationMessage(`Vultr Kimi Code: Connected. ${modelCount} models available.`);
        }
        catch (error) {
            this.logger.error('Failed to test Vultr connection', error);
            vscode.window.showErrorMessage(`Vultr Kimi Code: Connection test failed: ${String(error)}`);
        }
        finally {
            this.updateStatus('Kimi by Mr Ait: Ready', false);
        }
    }
    async listModels() {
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
            throw new Error(`Failed to list models (${response.status} ${response.statusText}).`);
        }
        const json = (await response.json());
        return json;
    }
    cancelActiveRequest() {
        if (this.activeAbortController) {
            this.activeAbortController.abort();
            this.activeAbortController = undefined;
            this.updateStatus('Kimi by Mr Ait: Cancelled', false);
        }
    }
    async chat(messages, options = {}) {
        const apiKey = await this.authManager.ensureApiKey();
        if (!apiKey) {
            return undefined;
        }
        const model = this.configuration.model;
        const stream = this.configuration.enableStreaming && options.stream;
        const requestBody = {
            model,
            messages,
            stream,
            temperature: this.configuration.temperature,
            max_tokens: this.configuration.maxTokens,
        };
        const cacheKey = (0, hash_1.createHashId)(JSON.stringify({ model, stream: !!stream, messages }));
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
            const response = await fetch(`${this.configuration.baseUrl}/chat/completions`, {
                method: 'POST',
                signal: this.activeAbortController.signal,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify(requestBody),
            });
            if (response.status === 401) {
                vscode.window.showErrorMessage('Vultr Kimi Code: Unauthorized. Check your Vultr Inference API key.');
                return undefined;
            }
            if (response.status === 429) {
                vscode.window.showErrorMessage('Vultr Kimi Code: Rate limited (429). Please wait and try again.');
                return undefined;
            }
            if (!response.ok) {
                vscode.window.showErrorMessage(`Vultr Kimi Code: Request failed (${response.status} ${response.statusText}).`);
                return undefined;
            }
            if (!stream) {
                const json = (await response.json());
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
            const parser = new streamingParser_1.StreamingParser({
                onToken: (text) => {
                    collectedText += text;
                    options.onToken?.(text);
                },
                onEnd: (final) => {
                    this.cache.set(cacheKey, { response: final, timestamp: Date.now() });
                    options.onEnd?.(final);
                },
                onError: (error) => {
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
        }
        catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') {
                return undefined;
            }
            this.logger.error('Chat request failed', error);
            options.onError?.(error);
            vscode.window.showErrorMessage(`Vultr Kimi Code: Chat request failed: ${String(error)}`);
            return undefined;
        }
        finally {
            this.activeAbortController = undefined;
            this.updateStatus('Kimi by Mr Ait: Ready', false);
        }
    }
}
exports.VultrClient = VultrClient;
//# sourceMappingURL=vultrClient.js.map