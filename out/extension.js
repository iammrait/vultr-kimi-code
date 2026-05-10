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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const authManager_1 = require("./auth/authManager");
const vultrClient_1 = require("./api/vultrClient");
const modelsService_1 = require("./api/modelsService");
const chatViewProvider_1 = require("./chat/chatViewProvider");
const diffContentProvider_1 = require("./edits/diffContentProvider");
const registerCommands_1 = require("./commands/registerCommands");
const logging_1 = require("./logging");
const configuration_1 = require("./configuration");
let chatViewProvider;
let vultrClient;
async function activate(context) {
    const logger = (0, logging_1.createLogger)();
    const configuration = new configuration_1.Configuration();
    const authManager = new authManager_1.AuthManager(context.secrets, configuration, logger);
    vultrClient = new vultrClient_1.VultrClient(authManager, configuration, logger);
    const modelsService = new modelsService_1.ModelsService(vultrClient, logger);
    const diffProvider = new diffContentProvider_1.DiffContentProvider();
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider(diffContentProvider_1.DiffContentProvider.scheme, diffProvider));
    chatViewProvider = new chatViewProvider_1.ChatViewProvider(context.extensionUri, vultrClient, modelsService, configuration, logger);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider(chatViewProvider_1.ChatViewProvider.viewType, chatViewProvider, {
        webviewOptions: {
            retainContextWhenHidden: true,
        },
    }));
    (0, registerCommands_1.registerCommands)(context, authManager, vultrClient, modelsService, configuration, logger);
    logger.info('Vultr Kimi Code extension activated');
}
function deactivate() {
    // VS Code handles cleanup via subscriptions
}
//# sourceMappingURL=extension.js.map