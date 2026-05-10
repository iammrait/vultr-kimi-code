import * as vscode from 'vscode';
import { AuthManager } from './auth/authManager';
import { VultrClient } from './api/vultrClient';
import { ModelsService } from './api/modelsService';
import { ChatViewProvider } from './chat/chatViewProvider';
import { DiffContentProvider } from './edits/diffContentProvider';
import { registerCommands } from './commands/registerCommands';
import { createLogger } from './logging';
import { Configuration } from './configuration';

let chatViewProvider: ChatViewProvider | undefined;
let vultrClient: VultrClient | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const logger = createLogger();
  const configuration = new Configuration();
  const authManager = new AuthManager(context.secrets, configuration, logger);

  vultrClient = new VultrClient(authManager, configuration, logger);
  const modelsService = new ModelsService(vultrClient, logger);

  const diffProvider = new DiffContentProvider();
  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider(
      DiffContentProvider.scheme,
      diffProvider,
    ),
  );

  chatViewProvider = new ChatViewProvider(
    context.extensionUri,
    vultrClient,
    modelsService,
    configuration,
    logger,
  );

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      ChatViewProvider.viewType,
      chatViewProvider,
      {
        webviewOptions: {
          retainContextWhenHidden: true,
        },
      },
    ),
  );

  registerCommands(context, authManager, vultrClient, modelsService, configuration, logger);

  logger.info('Vultr Kimi Code extension activated');
}

export function deactivate(): void {
  // VS Code handles cleanup via subscriptions
}
