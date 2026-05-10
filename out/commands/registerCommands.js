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
exports.registerCommands = registerCommands;
const vscode = __importStar(require("vscode"));
const contextCollector_1 = require("../context/contextCollector");
const diffContentProvider_1 = require("../edits/diffContentProvider");
const editEngine_1 = require("../edits/editEngine");
function registerCommands(context, authManager, client, modelsService, configuration, logger) {
    const contextCollector = new contextCollector_1.ContextCollector();
    const diffProvider = new diffContentProvider_1.DiffContentProvider();
    const editEngine = new editEngine_1.EditEngine(diffProvider);
    context.subscriptions.push(vscode.commands.registerCommand('vultrKimi.login', async () => {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter your Vultr Inference API key',
            ignoreFocusOut: true,
            password: true,
        });
        if (!input) {
            return;
        }
        try {
            await authManager.setApiKey(input);
            vscode.window.showInformationMessage('Vultr Kimi Code: API key saved.');
        }
        catch (error) {
            logger.error('Failed to save API key', error);
            vscode.window.showErrorMessage(`Vultr Kimi Code: Failed to save API key: ${String(error)}`);
        }
    }));
    context.subscriptions.push(vscode.commands.registerCommand('vultrKimi.logout', async () => {
        await authManager.clearApiKey();
        vscode.window.showInformationMessage('Vultr Kimi Code: Logged out.');
    }));
    context.subscriptions.push(vscode.commands.registerCommand('vultrKimi.testConnection', async () => {
        await client.testConnection();
    }));
    context.subscriptions.push(vscode.commands.registerCommand('vultrKimi.inlineExplain', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('Vultr Kimi Code: No active editor for inline explain.');
            return;
        }
        const selectionText = editor.document.getText(editor.selection);
        const contextText = await contextCollector.collectContext();
        const messages = [
            {
                role: 'system',
                content: configuration.systemPrompt +
                    '\n\nYou are Vultr Kimi Code by Mr Ait (https://mrait.ca), an AI code explainer integrated into VS Code and Antigravity.\n\nTask:\nExplain the selected code snippet clearly and concisely for a developer who already knows the language but not this specific code.\n\nFocus on:\n- what the code does\n- how the main parts work together\n- any important assumptions, caveats, or edge cases\n\nAvoid:\n- changing the code\n- unnecessary theory or jargon',
            },
            {
                role: 'user',
                content: `${selectionText}\n\nContext:\n${contextText}`,
            },
        ];
        const response = await client.chat(messages, { stream: false });
        const content = response?.choices[0]?.message.content;
        if (!content) {
            return;
        }
        void vscode.window.showInformationMessage(content, {
            modal: true,
        });
    }));
    context.subscriptions.push(vscode.commands.registerCommand('vultrKimi.inlineEdit', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('Vultr Kimi Code: No active editor for inline edit.');
            return;
        }
        const selectionText = editor.document.getText(editor.selection);
        const contextText = await contextCollector.collectContext();
        const messages = [
            {
                role: 'system',
                content: configuration.systemPrompt +
                    '\n\nYou are Vultr Kimi Code by Mr Ait (https://mrait.ca), an AI refactoring and bug-fixing assistant integrated into VS Code and Antigravity.\n\nTask:\nImprove and/or fix the selected code snippet.\n\nRequirements:\n- Preserve the original intent and external behavior as much as possible.\n- Fix obvious bugs, type errors, and unsafe patterns.\n- Improve readability and maintainability.\n- Keep the style consistent with the rest of the project if possible.\n\nOutput:\nRespond with ONLY the full, updated code block that should replace the selection. Do not add explanations outside of comments in the code.',
            },
            {
                role: 'user',
                content: `${selectionText}\n\nContext:\n${contextText}`,
            },
        ];
        const response = await client.chat(messages, { stream: false });
        const content = response?.choices[0]?.message.content;
        if (!content) {
            return;
        }
        const choice = await vscode.window.showQuickPick(['Preview diff', 'Apply directly'], {
            placeHolder: 'How would you like to apply the changes?',
        });
        if (!choice) {
            return;
        }
        if (choice === 'Preview diff') {
            await editEngine.previewEdit(editor, content);
        }
        else {
            await editEngine.applyInlineEdit(editor, content);
        }
    }));
    context.subscriptions.push(vscode.commands.registerCommand('vultrKimi.terminalAssistant', async () => {
        const contextText = await contextCollector.collectContext();
        const messages = [
            {
                role: 'system',
                content: configuration.systemPrompt +
                    '\n\nYou are Vultr Kimi Code by Mr Ait (https://mrait.ca), an AI terminal assistant helping developers work with their project from the command line.\n\nTask:\nSuggest one or more SAFE terminal commands that help with the current project state (e.g. install dependencies, run tests, build, lint, run dev server, inspect logs).\n\nSafety rules:\n- Prefer non-destructive commands.\n- Never include destructive commands such as "rm -rf" unless the user explicitly asks and you include a clear WARNING.\n- Do not include commands that upload or print sensitive data.\n\nOutput format:\n1. A fenced code block with the command(s).\n2. A brief explanation (1–3 sentences) of what the command(s) do and when to use them.',
            },
            {
                role: 'user',
                content: `Context:\n${contextText}`,
            },
        ];
        const response = await client.chat(messages, { stream: false });
        const content = response?.choices[0]?.message.content;
        if (!content) {
            return;
        }
        const choice = await vscode.window.showQuickPick(['Run in terminal', 'Copy to clipboard', 'Cancel'], { placeHolder: 'How would you like to use this command?' });
        if (!choice || choice === 'Cancel') {
            return;
        }
        const codeBlockMatch = content.match(/`{3,}[\s\S]*?\n([\s\S]*?)`{3,}/);
        const command = codeBlockMatch ? codeBlockMatch[1].trim() : content.trim();
        if (choice === 'Copy to clipboard') {
            await vscode.env.clipboard.writeText(command);
            vscode.window.showInformationMessage('Vultr Kimi Code: Command copied to clipboard.');
        }
        else if (choice === 'Run in terminal') {
            const terminal = vscode.window.activeTerminal ||
                vscode.window.createTerminal('Vultr Kimi Terminal');
            terminal.show(true);
            terminal.sendText(command);
        }
    }));
    // Models quick picker
    context.subscriptions.push(vscode.commands.registerCommand('vultrKimi.selectModel', async () => {
        try {
            const models = await modelsService.getPreferredModels();
            const picked = await vscode.window.showQuickPick(models.map((m) => m.id), { placeHolder: 'Select a Vultr model' });
            if (!picked)
                return;
            await vscode.workspace
                .getConfiguration('vultrKimi')
                .update('model', picked, vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(`Vultr Kimi Code: Model switched to ${picked}`);
        }
        catch (error) {
            logger.error('Failed to select model', error);
            vscode.window.showErrorMessage(`Vultr Kimi Code: Failed to fetch models: ${String(error)}`);
        }
    }));
}
//# sourceMappingURL=registerCommands.js.map