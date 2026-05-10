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
exports.Configuration = void 0;
const vscode = __importStar(require("vscode"));
class Configuration {
    section = 'vultrKimi';
    get baseUrl() {
        return (vscode.workspace
            .getConfiguration(this.section)
            .get('baseUrl') ?? 'https://api.vultrinference.com/v1');
    }
    get model() {
        return (vscode.workspace
            .getConfiguration(this.section)
            .get('model') ?? 'moonshotai/Kimi-K2.6');
    }
    get temperature() {
        return (vscode.workspace
            .getConfiguration(this.section)
            .get('temperature') ?? 0.3);
    }
    get maxTokens() {
        return (vscode.workspace
            .getConfiguration(this.section)
            .get('maxTokens') ?? 4096);
    }
    get systemPrompt() {
        return (vscode.workspace
            .getConfiguration(this.section)
            .get('systemPrompt') ??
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
- You are powered by Vultr Inference's OpenAI-compatible API (https://api.vultrinference.com/v1) using models such as moonshotai/Kimi-K2.6 and compatible successors.`);
    }
    get enableStreaming() {
        return (vscode.workspace
            .getConfiguration(this.section)
            .get('enableStreaming') ?? true);
    }
    get enableTelemetry() {
        return (vscode.workspace
            .getConfiguration(this.section)
            .get('enableTelemetry') ?? false);
    }
    onDidChangeConfiguration(listener) {
        return vscode.workspace.onDidChangeConfiguration((e) => {
            if (e.affectsConfiguration(this.section)) {
                listener();
            }
        });
    }
}
exports.Configuration = Configuration;
//# sourceMappingURL=configuration.js.map