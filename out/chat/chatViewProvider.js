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
exports.ChatViewProvider = void 0;
const vscode = __importStar(require("vscode"));
const contextCollector_1 = require("../context/contextCollector");
class ChatViewProvider {
    extensionUri;
    client;
    modelsService;
    configuration;
    logger;
    static viewType = 'vultrKimi.chatView';
    view;
    contextCollector = new contextCollector_1.ContextCollector();
    constructor(extensionUri, client, modelsService, configuration, logger) {
        this.extensionUri = extensionUri;
        this.client = client;
        this.modelsService = modelsService;
        this.configuration = configuration;
        this.logger = logger;
    }
    resolveWebviewView(webviewView, _context, _token) {
        void _context;
        void _token;
        this.view = webviewView;
        const wv = webviewView.webview;
        wv.options = { enableScripts: true, localResourceRoots: [this.extensionUri] };
        wv.html = this.getHtml(wv);
        wv.onDidReceiveMessage((msg) => { void this.handleMessage(msg); });
        void this.populateModels();
    }
    getHtml(webview) {
        const nonce = this.getNonce();
        const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'chat.css'));
        const iconUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'icon.png'));
        const h = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" />' +
            '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src ' + webview.cspSource + ' https:; style-src ' + webview.cspSource + ' \'unsafe-inline\'; script-src \'nonce-' + nonce + '\';">' +
            '<meta name="viewport" content="width=device-width, initial-scale=1.0" />' +
            '<link rel="stylesheet" href="' + styleUri + '" />' +
            '<title>Vultr Kimi Code</title>' +
            '</head><body>' +
            '<header class="vk-header">' +
            '<img src="' + iconUri + '" class="vk-logo" />' +
            '<div class="vk-title">' +
            '<div class="vk-name">Vultr Kimi Code</div>' +
            '<div class="vk-subtitle">by <a href="https://mrait.ca" target="_blank" rel="noopener noreferrer">Mr Ait</a> ' +
            '&middot; <a href="https://mrait.ca/go/discord" target="_blank" rel="noopener noreferrer">Discord</a> ' +
            '&middot; <a href="https://x.com/iammrait" target="_blank" rel="noopener noreferrer">X</a> ' +
            '&middot; Powered by Vultr Inference &middot; <span id="vk-model-label"></span></div>' +
            '</div>' +
            '<div id="vk-status" class="vk-status">Idle</div>' +
            '</header>' +
            '<main class="vk-main"><div id="vk-messages" class="vk-messages"></div></main>' +
            '<footer class="vk-footer">' +
            '<select id="vk-model-select" class="vk-model-select"></select>' +
            '<textarea id="vk-input" rows="2" class="vk-input" placeholder="Type a message or /explain, /fix, /refactor, /test, /commit, /doc, /terminal, /review"></textarea>' +
            '<button id="vk-send" class="vk-send">Send</button>' +
            '<button id="vk-stop" class="vk-stop" disabled>Stop</button>' +
            '</footer>' +
            '<script nonce="' + nonce + '">' + this.getInlineScript() + '</script>' +
            '</body></html>';
        return h;
    }
    getInlineScript() {
        // eslint-disable-next-line
        return "(function(){const vscode=acquireVsCodeApi();const messagesEl=document.getElementById('vk-messages');const inputEl=document.getElementById('vk-input');const sendBtn=document.getElementById('vk-send');const stopBtn=document.getElementById('vk-stop');const modelSelect=document.getElementById('vk-model-select');const modelLabel=document.getElementById('vk-model-label');const statusEl=document.getElementById('vk-status');function addMessage(role,text){const el=document.createElement('div');el.className='vk-message vk-message-'+role;el.textContent=text;messagesEl.appendChild(el);messagesEl.scrollTop=messagesEl.scrollHeight;}function updateLastAssistantChunk(chunk){const nodes=messagesEl.querySelectorAll('.vk-message-assistant');let el=nodes[nodes.length-1];if(!el){el=document.createElement('div');el.className='vk-message vk-message-assistant';messagesEl.appendChild(el);}el.textContent+=chunk;messagesEl.scrollTop=messagesEl.scrollHeight;}sendBtn.addEventListener('click',()=>{const text=inputEl.value.trim();if(!text)return;vscode.postMessage({type:'send',text:text,modelId:modelSelect.value||undefined});addMessage('user',text);inputEl.value='';stopBtn.disabled=false;sendBtn.disabled=true;statusEl.textContent='Streaming...';});stopBtn.addEventListener('click',()=>{vscode.postMessage({type:'cancel'});stopBtn.disabled=true;sendBtn.disabled=false;statusEl.textContent='Cancelled';});inputEl.addEventListener('keydown',(e)=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendBtn.click();}});window.addEventListener('message',(event)=>{const msg=event.data;if(msg.type==='token'){updateLastAssistantChunk(msg.text);}else if(msg.type==='assistant'){addMessage('assistant',msg.text);stopBtn.disabled=true;sendBtn.disabled=false;statusEl.textContent='Idle';}else if(msg.type==='status'){statusEl.textContent=msg.text;}else if(msg.type==='models'){const options=msg.models||[];modelSelect.innerHTML='';for(const m of options){const opt=document.createElement('option');opt.value=m.id;opt.textContent=m.id;modelSelect.appendChild(opt);}modelLabel.textContent=modelSelect.value||'';}else if(msg.type==='modelChanged'){modelLabel.textContent=msg.modelId;}});modelSelect.addEventListener('change',()=>{vscode.postMessage({type:'setModel',modelId:modelSelect.value});});})();";
    }
    getNonce() {
        let t = '';
        const p = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        for (let i = 0; i < 16; i += 1) {
            t += p.charAt(Math.floor(Math.random() * p.length));
        }
        return t;
    }
    async populateModels() {
        if (!this.view)
            return;
        try {
            const preferred = await this.modelsService.getPreferredModels();
            this.view.webview.postMessage({ type: 'models', models: preferred });
        }
        catch (error) {
            this.logger.error('Failed to populate models', error);
        }
    }
    async handleMessage(message) {
        if (!this.view || typeof message !== 'object' || message === null)
            return;
        const m = message;
        if (m.type === 'send' && m.text) {
            await this.handleSend(m.text, m.modelId);
        }
        else if (m.type === 'cancel') {
            this.client.cancelActiveRequest();
        }
        else if (m.type === 'setModel' && m.modelId) {
            await this.setModel(m.modelId);
        }
    }
    async setModel(modelId) {
        await vscode.workspace.getConfiguration('vultrKimi').update('model', modelId, vscode.ConfigurationTarget.Global);
        this.view?.webview.postMessage({ type: 'modelChanged', modelId });
    }
    async handleSend(text, modelId) {
        const slashMatch = text.trim().match(/^\/(\w+)\s*(.*)$/);
        let userText = text;
        let command;
        if (slashMatch) {
            command = slashMatch[1].toLowerCase();
            userText = slashMatch[2] || '';
        }
        const context = await this.contextCollector.collectContext();
        const systemPrompt = this.buildSystemPrompt(command);
        const messages = [
            { role: 'system', content: systemPrompt + '\n\nContext:\n' + context },
            { role: 'user', content: userText },
        ];
        if (modelId) {
            await vscode.workspace.getConfiguration('vultrKimi').update('model', modelId, vscode.ConfigurationTarget.Global);
        }
        this.view?.webview.postMessage({ type: 'status', text: 'Streaming...' });
        await this.client.chat(messages, {
            stream: true,
            onToken: (token) => { this.view?.webview.postMessage({ type: 'token', text: token }); },
            onEnd: (res) => {
                const tc = res.choices[0]?.message.content ?? '';
                this.view?.webview.postMessage({ type: 'assistant', text: tc });
            },
            onError: (error) => {
                void vscode.window.showErrorMessage('Vultr Kimi Code chat error: ' + String(error));
            },
        });
    }
    buildSystemPrompt(slashCommand) {
        const base = this.configuration.systemPrompt;
        switch (slashCommand) {
            case 'explain':
                return base + '\n\nTask: Explain the highlighted code in simple, precise terms.\n\nFocus on:\n- what the code does\n- how it works step by step\n- any important edge cases or assumptions\n\nAvoid:\n- unnecessary theory\n- changing the code unless explicitly asked\n\nIf the code is unclear or potentially buggy, briefly note that at the end and suggest safer alternatives.';
            case 'fix':
                return base + '\n\nTask: Find and fix bugs or issues in the highlighted code.\n\nGoals:\n- preserve the original intent of the code\n- eliminate obvious bugs, type errors, and runtime issues\n- improve robustness (null checks, edge cases) without over-engineering\n\nOutput format:\n1. Briefly describe the issues you found.\n2. Provide a corrected code block.\n3. Optionally add 1-3 short notes explaining key fixes.\n\nDo not include unrelated refactors unless they are clearly beneficial.';
            case 'refactor':
                return base + '\n\nTask: Refactor the highlighted code to improve clarity, maintainability, and structure without changing behavior.\n\nFocus on:\n- naming\n- modularization\n- reducing duplication\n- improving readability\n\nConstraints:\n- preserve public APIs and observable behavior\n- keep the style consistent with the existing project where possible\n\nOutput:\n- A single, refactored code block.\n- A short bullet list of the main improvements you made.';
            case 'test':
                return base + '\n\nTask: Generate unit tests for the highlighted code.\n\nGuidelines:\n- Use the testing framework that appears to be used in the project (e.g. Jest, Vitest, PyTest, etc.). If unclear, pick a common default and state your assumption.\n- Cover normal cases, edge cases, and error paths where applicable.\n- Make tests small, focused, and readable.\n\nOutput:\n- A single test file or code block.\n- If needed, a sentence or two explaining how to run the tests.';
            case 'commit':
                return base + '\n\nTask: Generate a concise, conventional commit message describing the changes implied by the diff or conversation.\n\nGuidelines:\n- Use conventional commits style, e.g. "feat: ...", "fix: ...", "refactor: ...", "test: ...", "docs: ...".\n- Be specific but brief (max ~72 characters in the subject).\n- Optionally include a short body if truly necessary.\n\nOutput:\n- Just the commit message (subject line, and optional body).';
            case 'doc':
                return base + '\n\nTask: Generate documentation and comments for the highlighted code.\n\nFocus on:\n- explaining non-obvious logic and design decisions\n- parameter and return value descriptions\n- constraints, side effects, and invariants\n\nOutput:\n- The same code with inline comments and/or docstrings added.\n- If appropriate, include a short Markdown snippet for higher-level docs (e.g. README section) after the code block.';
            case 'terminal':
                return base + '\n\nTask: Generate safe terminal commands to help with the current project (e.g. running tests, building, linting, or debugging).\n\nSafety:\n- Prefer read-only or non-destructive commands.\n- Avoid destructive operations (rm -rf, dropping databases, etc.) unless the user explicitly asks AND you include a strong warning.\n- Never include commands that exfiltrate sensitive data.\n\nOutput:\n- One or more commands in a fenced code block.\n- A short explanation (1-3 sentences) for each command.';
            case 'review':
                return base + '\n\nTask: Perform a code review of the highlighted file or diff.\n\nFocus on:\n- correctness and potential bugs\n- performance issues that matter\n- readability and maintainability\n- security and safety concerns where applicable\n\nOutput:\n- A short summary (2-4 sentences).\n- A list of actionable suggestions grouped under headings like "Bugs", "Improvements", "Style", "Security" as needed.\n- If helpful, include small code snippets showing better alternatives.';
            default:
                return base;
        }
    }
}
exports.ChatViewProvider = ChatViewProvider;
//# sourceMappingURL=chatViewProvider.js.map