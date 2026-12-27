---
title: "存储 API 参考（TypeScript）"
sourceRevision: 8441193669ab78f8d447928b12d89c27b895ab813d4d218f9496bc2e2fcb9aef
---

## `restore` 的返回值

将已保存的线程 ID 作为 `agent.restore()` 的第一个参数。第二个参数提供限定在原对话范围内的存储。若工具需要用户信息，请包含具有当前权限的 `context`。保持契约版本和已授权工具名不变。若聊天中没有保存的提案、已认领的写入或回执，可以[增加读取工具并继续对话](../migration.md#add-reads-to-a-saved-chat)。新增变更操作时请新建聊天。

`agent.restore()` 方法读取已保存的线程，不调用模型或工具。

- `history` 按顺序包含保留的消息。每条消息都含 `role`（`user` 或 `assistant`）和文本 `content`。
- `status` 和其他[结果字段](typescript-agent.md#result)描述最近保存的轮次。待审批提案与消息分开存放。提案处理完毕前，顾客的问题仍是最后一条消息。
- 如果提案已过期，`status` 为 `null`。仍可显示保留的消息。
- 即使问题和答复超过 16 KiB 的历史上限，`output` 中仍会保留已完成的答复。此时 `history` 为空。

## ThreadStorage

[内置存储适配器](typescript-storage-adapters.md)保存整个线程的快照。自定义存储实现也遵循相同的读写契约。

[SDK 类型](../../sdk/typescript/core/src/types.ts)定义两个异步方法。请将每个存储实例绑定到请求的[授权范围](../typescript/storage.md#how-storage-works)。SDK 会将原始线程 ID 传给这两个方法。

### `load` 和 `save`

```ts
import type { ThreadStorage, Thread, Message } from '@agent-inside/core'
```

| 方法 | 返回值 |
| --- | --- |
| `load(id: string)` | `Promise<Thread \| undefined>` |
| `save(id: string, thread: Thread, added: Message[])` | `Promise<boolean>` |

- `load` 返回一个已提交的[线程](#thread-fields)，若不存在则返回 `undefined`。
- `save` 在同一原子操作中检查版本并写入线程。版本为零时仅在线程不存在时创建。否则，存储的版本必须匹配。存储 `version + 1` 并在提交后返回 `true`。
- 若版本冲突，不写入任何数据并返回 `false`。存储失败时抛出异常。

## 线程字段

| 字段 | 存储内容 |
| --- | --- |
| `state` | 不透明的执行状态。原样保留字符串。 |
| `messages` | 按顺序原样保留当前消息。每条消息包含数字 `messageId`、`role`（值为 `user` 或 `assistant`）以及文本 `content`。ID 在线程内递增，可以不连续。 |
| `compression` | 可选的笔记对象。支持的 v1 格式包含所涵盖的最后一个助手 `messageId`、值为 1 的 `version`、一个 `summary` 和一个 `goals` 列表。每个目标有一个 `goal` 字符串和一个 `constraints` 列表。早期 SDK 写入的无版本笔记除缺少 `version` 外字段相同。返回存储的 JSON 对象，无需解释版本。省略不是有效 JSON 对象的值。无笔记时清除旧笔记。 |
| `version` | 已提交的保存次数。保存时表示写入前的预期版本，初始为零。 |

助手消息可包含可选的 `tools` 数组。每次查询包含 `name`、JSON 对象 `input`、已验证的 JSON `output` 和配置时才有的 `toolId`。每次保存时替换快照以清除过期条目。`added` 归档与恢复的聊天历史仅包含文本。从归档重建消息的存储（如规范化 SQL 示例）会丢失[查询上下文](context.md#conversation-history)。若只保留文本，请在保存消息时省略 `tools`。

如果将 `Compression` 规范化存入多张表，请将摘要涵盖的消息 ID、格式版本和摘要一起保存。保留 `CompressionGoal` 行的顺序以及每个目标下约束的顺序。加载时按原顺序重建列表，空列表也要保留。请在保存线程的同一事务中替换笔记和子表记录。保存时如果没有 `compression`，请删除先前的笔记及其子表记录。

运行时将无版本笔记按 v1 读取。新增字段需要新的格式版本。若笔记格式错误、包含未知字段或使用不支持的版本，运行时会忽略它们，并在下次保存时丢弃。保留的消息、待审批项、结果不确定的写入认领和回执仍可恢复。使用旧 SDK 的工作进程可能丢弃新版工作进程写入的笔记，因此更改格式时请协调升级。

线程的 `version` 统计保存次数，与智能体用于标识工具契约的 `version` 相互独立。

[将线程及其消息保存到 SQL 数据库](../examples/typescript-storage.md)
