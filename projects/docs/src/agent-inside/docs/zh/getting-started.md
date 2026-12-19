---
title: 快速入门
sourceRevision: 7c5639d879f7d270da6264ebd51ecd2f2bd5a757974698bc138a2f03b0628c17
---

## Playground

点击上方的 **Playground**，即可在浏览器中试用 TypeScript 或 Python。先选择 **模拟模型**，无需安装或提供 API 密钥。首次使用 Python 时会下载运行环境。切换 SDK 或演示会开始新对话。

用 **Restaurant** 查询空桌，用 **Inventory** 查看库存，或用 **Shared** 比较相同权限下的工具。选择 **Walkthrough** → **预览**，查看预订后库存将如何从 12 瓶变为 11 瓶。选择 **预订** 会要求确认，但不会保存更改。在桌面端，可以拖动分隔线，也可以将焦点移到分隔线上后使用方向键调整大小。按 Enter 键可恢复原位。打开 **Inspector** 查看工具调用和审核结果。从 **Chat** 切换到 **MCP**，即可查看公开的输入和输出，无需调用模型或工具。选择 **服务器配置** 查看服务器如何接收工具。返回 **Chat** 即可继续之前的对话并恢复草稿。

使用 OpenRouter 或 Vercel AI Gateway 时，浏览器会将对话和工具结果直接发送给提供商。发送一条消息可能产生多笔费用。请使用示例数据和设有消费上限的临时密钥。

## 离线试用聊天和 MCP

通过聊天和 MCP 询问“今晚有四人桌吗？”。两种方式各调用一次相同的查询函数。任选一个 SDK 即可。模型按脚本响应，无需 API 密钥。

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach 83aaf0adb0e242c769e5e1297bde68071578d708
```

在仓库根目录运行命令。

### TypeScript

Node.js 22+ · npm

```sh
npm ci
node examples/typescript/tables.mjs
```

### Python

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

```sh
# 安装 Rust 后在仓库根目录执行
python -m pip install './sdk/python[chat,mcp]'
python -I examples/python/shared.py
```

两个 SDK 输出相同的时间。

```text
Chat: 7 pm or 8 pm
MCP: 7 pm or 8 pm
```

## 连接在线模型

[TypeScript](/docs/typescript) · [Python](/docs/python) · [SDK 差异](/docs/sdk-differences)

## 从报价到修改预订

两人预订的费用为 11,500 日元。为四人报价 19,500 日元或在表单中草拟三人的变更都不会修改预订。确认三人 15,500 日元的变更时，重新检查预览。若条件有变，请再次请求批准。检查权限和预订版本，用唯一操作 ID 在同一事务中保存回执和变更，避免重试时重复写入。

[开发指南](/docs/developer-guide)

## 延伸阅读

| 主题 | TypeScript | Python |
| --- | --- | --- |
| 工具 | [TypeScript · 工具](/docs/typescript-tools) | [Python · 工具](/docs/python-tools) |
| 模型提供商 | [TypeScript · 模型提供商](/docs/typescript-providers) | [Python · 模型提供商](/docs/python-providers) |
| MCP 服务器 | [TypeScript · MCP 服务器](/docs/typescript-mcp) | [Python · MCP 服务器](/docs/python-mcp) |
| 对话 | [TypeScript · 对话](/docs/typescript-conversations) | [Python · 对话](/docs/python-conversations) |
| 审批与恢复 | [TypeScript · 审批与恢复](/docs/typescript-confirmation) | [Python · 审批与恢复](/docs/python-confirmation) |
| 示例 | [TypeScript · 示例](/docs/typescript-examples) | [Python · 示例](/docs/python-examples) |
| API 参考 | [TypeScript · API 参考](/docs/typescript-api) | [Python · API 参考](/docs/python-api) |

通用概念 · [架构](/docs/architecture) · [工具契约](/docs/tool-contract)

### TypeScript SDK

- **模型提供商** · [Chat Completions](/docs/typescript-providers-chat-completions) · [Workers AI](/docs/typescript-providers-cloudflare) · [OpenRouter](/docs/typescript-providers-openrouter) · [Vercel AI SDK](/docs/typescript-providers-vercel)
- **输入与上下文** · [附件](/docs/typescript-client-input) · [上下文](/docs/typescript-context) · [结构化输出](/docs/typescript-structured) · [HTTP](/docs/typescript-http)
- **执行** · [执行](/docs/typescript-execution) · [调用](/docs/typescript-invocation) · [存储](/docs/typescript-store-recipes) · [用量](/docs/typescript-usage) · [工具迁移](/docs/typescript-tool-migration)
- **UI** · [界面集成](/docs/typescript-screen) · [Headless UI](/docs/typescript-headless-ui) · [餐厅示例](/docs/typescript-restaurant)
