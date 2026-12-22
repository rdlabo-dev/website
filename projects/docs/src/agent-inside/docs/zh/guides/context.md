---
title: "上下文"
sourceRevision: c861c96a708713b4e154806899913e1a3a99c2ae896c23c3a53bd925f33d35c1
---

客人在查看 West 门店时问：“有多少个座位？”模型需要知道门店名称，而工具需要知道已通过身份验证的客人有哪些权限。

| 字段 | 传入的内容 | 生成模型和审核模型能否看到？ |
| --- | --- | --- |
| `context` | 当前调用者可用的服务和权限 | 不能，除非工具返回这些信息 |
| `ephemeral` | 本轮的公开信息，例如选中的门店 | 能 |
| `instructions` | 可信的规则，例如“以日元报价” | 能 |
| `prior` | 提供给 `agent.run` 的历史问答对 | 能 |

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## 对话历史

使用 `prior` 传入应用管理的历史记录，例如 `[["Dinner?", "How many guests?"]]`。线程和 [HTTP](http.md) 各自管理自己的历史记录。请在服务器端调用 `handle` 时设置 `context`、`instructions` 和 `ephemeral`。

这些字段不会作为对话历史保存。回复和调用提案可能重复模型看到的信息。

## 限制

界面数据与历史对话合计不得超过 16 KiB。包括指令在内的指导信息序列化后不得超过 64 KiB。添加附件前，包含工具定义在内的整个模型请求也不得超过 64 KiB。
