---
title: Getting Started
---

## Playground

Choose **Playground** above to run TypeScript or Python in your browser. Start with **Mock model**. No installation or API key is needed. Python downloads its runtime on first use. Switching SDKs or demos starts a new conversation.

Try **Restaurant** to check availability, **Inventory** to look up stock, or **Shared** to compare tools with the same permissions. Choose **Walkthrough** → **Preview** to see stock drop from 12 bottles to 11 in the preview. **Reserve** asks for confirmation without saving the change. On desktop, drag the dividers or focus them and use the arrow keys. Press Enter to reset a divider. Open **Inspector** to see tool calls and review decisions. Switch from **Chat** to **MCP** to inspect public inputs and outputs without calling a model or tool. Select **Server setup** to see how the server receives the tools. Return to **Chat** to resume your conversation and draft.

OpenRouter and Vercel AI Gateway send the conversation and tool results directly to the provider and may incur multiple charges per message. Use sample data and a temporary key with a spending limit.

## Try chat and MCP offline

Ask “A table for four tonight?” in chat and over MCP. Both call the same lookup once. Choose either SDK. The scripted model needs no API key.

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach fae175c3bca73418ea6a757f9bd021fcb621dbc8
```

Run from the repository root.

### TypeScript

Node.js 22+ · npm

```sh
npm ci
node examples/typescript/tables.mjs
```

### Python

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

```sh
# From the repository root with Rust installed
python -m pip install './sdk/python[chat,mcp]'
python -I examples/python/shared.py
```

Both SDKs print the same times.

```text
Chat: 7 pm or 8 pm
MCP: 7 pm or 8 pm
```

## Connect a live model

[TypeScript](/docs/typescript) · [Python](/docs/python) · [SDK differences](/docs/sdk-differences)

## From a quote to a booking change

A booking for two costs ¥11,500. Quoting ¥19,500 for four leaves it unchanged. Drafting a form for three saves nothing. To confirm three at ¥15,500, recheck the preview and ask again if the terms changed. Check permissions and the booking version, then store the receipt and the change in one transaction with a unique operation ID to prevent duplicate writes on retry.

[Developer guide](/docs/developer-guide)

## Further reading

| Topic | TypeScript | Python |
| --- | --- | --- |
| Tools | [TypeScript · Tools](/docs/typescript-tools) | [Python · Tools](/docs/python-tools) |
| Model providers | [TypeScript · Model providers](/docs/typescript-providers) | [Python · Model providers](/docs/python-providers) |
| MCP server | [TypeScript · MCP server](/docs/typescript-mcp) | [Python · MCP server](/docs/python-mcp) |
| Conversations | [TypeScript · Conversations](/docs/typescript-conversations) | [Python · Conversations](/docs/python-conversations) |
| Approval and recovery | [TypeScript · Approval and recovery](/docs/typescript-confirmation) | [Python · Approval and recovery](/docs/python-confirmation) |
| Examples | [TypeScript · Examples](/docs/typescript-examples) | [Python · Examples](/docs/python-examples) |
| API reference | [TypeScript · API reference](/docs/typescript-api) | [Python · API reference](/docs/python-api) |

Shared concepts · [Architecture](/docs/architecture) · [Tool contract](/docs/tool-contract)

### TypeScript SDK

- **Model providers** · [Chat Completions](/docs/typescript-providers-chat-completions) · [Workers AI](/docs/typescript-providers-cloudflare) · [OpenRouter](/docs/typescript-providers-openrouter) · [Vercel AI SDK](/docs/typescript-providers-vercel)
- **Input and context** · [Attachments](/docs/typescript-client-input) · [Context](/docs/typescript-context) · [Structured output](/docs/typescript-structured) · [HTTP](/docs/typescript-http)
- **Execution** · [Execution](/docs/typescript-execution) · [Invocation](/docs/typescript-invocation) · [Storage](/docs/typescript-store-recipes) · [Usage](/docs/typescript-usage) · [Tool migration](/docs/typescript-tool-migration)
- **UI** · [Screen integration](/docs/typescript-screen) · [Headless UI](/docs/typescript-headless-ui) · [Restaurant example](/docs/typescript-restaurant)
