# Vultr Kimi Code by Mr Ait

[![Open VSX](https://img.shields.io/badge/Open%20VSX-iammrait.vultr--kimi--code-blue?logo=eclipse)](https://open-vsx.org/extension/iammrait/vultr-kimi-code)

Vultr Kimi Code by **Mr Ait** is an AI coding assistant for VS Code and Antigravity, powered by the Vultr Inference OpenAI-compatible API (e.g. moonshotai/Kimi-K2.6).

- Website: https://mrait.ca
- Discord: https://mrait.ca/go/discord

## Install

### VS Code
Search Vultr Kimi Code in the Extensions panel or install from [Open VSX](https://open-vsx.org/extension/iammrait/vultr-kimi-code).

### Antigravity
Open the Command Palette (Ctrl+Shift+P / Cmd+Shift+P) and run:
`
ext install iammrait.vultr-kimi-code
`
Or open Extensions → ... → Install from VSIX and select the downloaded .vsix.

## Requirements

- VS Code 1.90+ or Antigravity (VS Code fork with Open VSX).
- A Vultr Inference API key.

## Authentication

You can provide your Vultr Inference API key in two ways:

- Environment variable: VULTR_API_KEY
- Secure storage:
  - Run the command **Vultr Kimi: Login** and paste your API key.
  - The key is stored via VS Code SecretStorage / OS keychain.

Keys are never logged and are redacted from internal logs.

## Commands

- **Vultr Kimi: Login** – store API key securely.
- **Vultr Kimi: Logout** – remove stored API key.
- **Vultr Kimi: Test Connection** – verify access to GET /models.
- **Vultr Kimi: Explain Selection** – explain highlighted code.
- **Vultr Kimi: Edit Selection** – refactor / fix highlighted code, with diff preview.
- **Vultr Kimi: Terminal Assistant** – generate helpful shell commands.
- **Vultr Kimi: Select Model** – pick a model from GET /models.

## Chat Sidebar

Open the **Vultr Kimi** view in the Activity Bar, then use the **Kimi Chat** panel.

Supported slash commands:

- /explain
- /fix
- /refactor
- /test
- /commit
- /doc
- /terminal
- /review

## Configuration

Settings (search for Vultr Kimi):

- ultrKimi.baseUrl – API base URL (default https://api.vultrinference.com/v1).
- ultrKimi.model – default model (e.g. moonshotai/Kimi-K2.6).
- ultrKimi.temperature – sampling temperature.
- ultrKimi.maxTokens – max generated tokens.
- ultrKimi.systemPrompt – base system prompt.
- ultrKimi.enableStreaming – streaming vs non-streaming.
- ultrKimi.enableTelemetry – local, non-sensitive usage logging.

## Building and Packaging

- Build: 
pm run build
- Lint: 
pm run lint
- Watch: 
pm run watch
- Package VSIX: 
pm run package

To install the generated .vsix:

- In VS Code: **Extensions** → **…** → **Install from VSIX…**
- In Antigravity: use the Open VSX / VSIX installation flow.

## Publishing

### VS Code Marketplace

1. Install sce globally or use the dev dependency.
2. Set up a publisher and PAT (see VS Code Marketplace docs).
3. Run:

   `ash
   npm run publish:vscode
   `

### Open VSX / Antigravity

1. Obtain OPENVSX_PAT.
2. Run:

   `ash
   OPENVSX_PAT=your-token ./scripts/publish-openvsx.sh
   `

Antigravity users can then install *Vultr Kimi Code* directly from the Open VSX registry.

## Security

- API keys are stored via SecretStorage and never printed to logs.
- Prompts are sanitized to avoid leaking secrets in telemetry.
- Responses are validated and errors handled gracefully (401, 429, network issues, malformed JSON).

## License

MIT – see [LICENSE](./LICENSE).
