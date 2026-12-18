---
title: Getting Started
---

## Try chat and MCP offline

Ask “A table for four tonight?” in chat and over MCP. Both call the same lookup once. Choose either SDK. The scripted model needs no API key.

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach 53cc4a556f5aadfcffd7ca4561cdaab699c7591a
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
| Tools | [TypeScript · Tools](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tools.md) | [Python · Tools](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/tools.md) |
| Model providers | [TypeScript · Model providers](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/README.md) | [Python · Model providers](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/providers/README.md) |
| MCP server | [TypeScript · MCP server](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/mcp.md) | [Python · MCP server](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/mcp.md) |
| Conversations | [TypeScript · Conversations](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/conversations.md) | [Python · Conversations](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/conversations.md) |
| Approval and recovery | [TypeScript · Approval and recovery](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/confirmation.md) | [Python · Approval and recovery](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/confirmation.md) |
| Examples | [TypeScript · Examples](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/examples.md) | [Python · Examples](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/examples.md) |
| API reference | [TypeScript · API reference](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/api.md) | [Python · API reference](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/api.md) |

Shared concepts · [Architecture](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/architecture.md) · [Tool contract](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/tool-contract.md)

### TypeScript SDK

- **Model providers** · [Chat Completions](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/chat-completions.md) · [Workers AI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/cloudflare.md) · [OpenRouter](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/openrouter.md) · [Vercel AI SDK](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/vercel.md)
- **Input and context** · [Attachments](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/client-input.md) · [Context](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/context.md) · [Structured output](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/structured.md) · [HTTP](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/http.md)
- **Execution** · [Execution](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/execution.md) · [Invocation](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/invocation.md) · [Storage](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/store-recipes.md) · [Usage](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/usage.md) · [Tool migration](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tool-migration.md)
- **UI** · [Screen integration](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/screen.md) · [Headless UI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/headless-ui.md) · [Restaurant example](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/restaurant.md)
