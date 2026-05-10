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
exports.ContextCollector = void 0;
const vscode = __importStar(require("vscode"));
const child_process_1 = require("child_process");
const path = __importStar(require("path"));
const util_1 = require("util");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
const MAX_CONTEXT_CHARS = 10_000;
const MAX_FILE_SNIPPET_CHARS = 1000;
class ContextCollector {
    async collectContext() {
        const parts = [];
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const doc = editor.document;
            const selection = editor.selection;
            const fullText = doc.getText();
            parts.push(`Active file: ${doc.fileName}`);
            if (!selection.isEmpty) {
                parts.push('Selected code:\n' +
                    doc.getText(selection).slice(0, MAX_FILE_SNIPPET_CHARS));
            }
            else {
                parts.push('Active file snippet:\n' + fullText.slice(0, MAX_FILE_SNIPPET_CHARS));
            }
            const diagnostics = vscode.languages
                .getDiagnostics(doc.uri)
                .slice(0, 20)
                .map((d) => `${d.severity}: ${d.message} @ ${d.range.start.line + 1}`);
            if (diagnostics.length > 0) {
                parts.push('Diagnostics:\n' + diagnostics.join('\n'));
            }
        }
        const workspaceSnippets = await this.collectWorkspaceSnippets();
        if (workspaceSnippets) {
            parts.push('Workspace snippets:\n' + workspaceSnippets);
        }
        const gitDiff = await this.collectGitDiff();
        if (gitDiff) {
            parts.push('Git diff snippet:\n' + gitDiff);
        }
        const terminalLogs = this.collectTerminalLogs();
        if (terminalLogs) {
            parts.push('Recent terminal output:\n' + terminalLogs);
        }
        let result = parts.join('\n\n');
        if (result.length > MAX_CONTEXT_CHARS) {
            result = result.slice(-MAX_CONTEXT_CHARS);
        }
        return result;
    }
    async collectWorkspaceSnippets() {
        const folder = vscode.workspace.workspaceFolders?.[0];
        if (!folder) {
            return undefined;
        }
        const files = await vscode.workspace.findFiles('**/*.{ts,tsx,js,jsx,py,go,rs,java,cs}', '**/node_modules/**', 50);
        const snippets = [];
        for (const file of files) {
            const doc = await vscode.workspace.openTextDocument(file);
            snippets.push(`File: ${path.relative(folder.uri.fsPath, file.fsPath)}
${doc.getText().slice(0, 400)}`);
            if (snippets.join('\n\n').length > MAX_CONTEXT_CHARS / 2) {
                break;
            }
        }
        return snippets.join('\n\n');
    }
    async collectGitDiff() {
        const folder = vscode.workspace.workspaceFolders?.[0];
        if (!folder) {
            return undefined;
        }
        try {
            const { stdout } = await execAsync('git diff --unified=3', {
                cwd: folder.uri.fsPath,
            });
            if (!stdout.trim()) {
                return undefined;
            }
            return stdout.slice(0, 2000);
        }
        catch {
            return undefined;
        }
    }
    collectTerminalLogs() {
        const terminal = vscode.window.terminals[0];
        if (!terminal) {
            return undefined;
        }
        // VS Code exposes a proposed onDidWriteTerminalData API; for safety,
        // we rely on user-provided logs via selection when needed.
        return undefined;
    }
}
exports.ContextCollector = ContextCollector;
//# sourceMappingURL=contextCollector.js.map