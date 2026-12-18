---
title: 快速入门
sourceRevision: e4f09ae3dcf4ef692199397381588985c5f5576ce0d79d10a0f8c9f97266d39a
---

## 离线试用聊天和 MCP

通过聊天和 MCP 询问“今晚有四人桌吗？”。两种方式各调用一次相同的查询函数。任选一个 SDK 即可。模型按脚本响应，无需 API 密钥。

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach 53cc4a556f5aadfcffd7ca4561cdaab699c7591a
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
| 工具 | [TypeScript · 工具](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tools.md) | [Python · 工具](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/tools.md) |
| 模型提供商 | [TypeScript · 模型提供商](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/README.md) | [Python · 模型提供商](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/providers/README.md) |
| MCP 服务器 | [TypeScript · MCP 服务器](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/mcp.md) | [Python · MCP 服务器](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/mcp.md) |
| 对话 | [TypeScript · 对话](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/conversations.md) | [Python · 对话](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/conversations.md) |
| 审批与恢复 | [TypeScript · 审批与恢复](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/confirmation.md) | [Python · 审批与恢复](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/confirmation.md) |
| 示例 | [TypeScript · 示例](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/examples.md) | [Python · 示例](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/examples.md) |
| API 参考 | [TypeScript · API 参考](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/api.md) | [Python · API 参考](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/api.md) |

通用概念 · [架构](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/architecture.md) · [工具契约](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/tool-contract.md)

### TypeScript SDK

- **模型提供商** · [Chat Completions](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/chat-completions.md) · [Workers AI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/cloudflare.md) · [OpenRouter](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/openrouter.md) · [Vercel AI SDK](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/vercel.md)
- **输入与上下文** · [附件](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/client-input.md) · [上下文](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/context.md) · [结构化输出](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/structured.md) · [HTTP](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/http.md)
- **执行** · [执行](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/execution.md) · [调用](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/invocation.md) · [存储](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/store-recipes.md) · [用量](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/usage.md) · [工具迁移](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tool-migration.md)
- **UI** · [界面集成](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/screen.md) · [Headless UI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/headless-ui.md) · [餐厅示例](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/restaurant.md)
