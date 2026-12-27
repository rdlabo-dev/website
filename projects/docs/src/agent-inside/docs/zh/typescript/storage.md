---
title: "存储（TypeScript）"
sourceRevision: 58da7731391f0157eaf23248316952ea5f33e2f8418e515c58a23694cbacb5d5
---

调用 `memoryStorage()` 创建内存对话存储。

```ts id=storage-memory
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
```

Agent Inside 在此存储中保存对话历史和智能体的执行状态。助手消息的 `tools` 也可能包含最近查询的输入和输出。请将结果限制为可安全保存并发回模型的数据。参阅[会保留哪些信息](../reference/context.md#conversation-history)。

<!-- text=storage-conversation -->
在同一段对话（线程）中，先问[余位查询智能体](README.md#2-use-the-tool-in-chat)“今晚有四人桌吗？”，再问“六个人呢？”。

```ts id=storage-conversation
const messages = ['Can you seat four tonight?', 'What about six?']

let threadId: string | undefined

for (const message of messages) {
  const reply = await agent.run(message, {
    storage,
    threadId,
  })
  threadId = reply.threadId

  if (reply.status === 'completed') {
    console.log(reply.output)
  }
}
```

存储中保留了首轮问答，智能体因此知道“六个人呢？”指的是今晚的余位。

每次问答算一轮。下面通过这两轮介绍存储的工作原理，以及如何为应用选择格式和后端。

## 恢复丢失的首次答复

默认由 SDK 生成线程 ID。如果需要恢复首次答复，请在应用中生成新的 UUID，并在发送前将其与请求一起保存。使用限定了访问范围且重启后仍能保留数据的存储。

```ts id=storage-first-request
const newThreadId = crypto.randomUUID()
// 调用智能体之前，将 newThreadId 保存到用户会话中。
const first = await agent.run('Can you seat four tonight?', { storage, newThreadId })
```

仅在通过 `run` 或 `stream` 首次提问时使用 `newThreadId`。继续已有对话时使用 `threadId`。如果答复丢失，请用保存的 UUID 和相同范围的存储[恢复对话](agent.md#retrieve-a-conversation)。重试前请检查已保存的请求及其结果。

使用已保存的 UUID 重复创建线程会引发 `thread_conflict`。并发请求都可能调用模型或执行只读工具，但只有一个能创建线程。没有记录可能表示首个请求仍在处理。请先检查原操作再发送其他变更。

## 存储的工作原理

传入的 `storage` 对象（用于 `agent.run()`）实现 [`ThreadStorage`](../reference/typescript-storage.md#threadstorage)。

只要新存储实现相同的两个方法，就能切换格式和后端，无需改变 `agent.run()` 的调用方式。

| 异步方法 | 功能 | 返回值 |
| --- | --- | --- |
| `load(id)` | 按线程 ID 读取对话历史和执行状态 | `Thread`，线程不存在时为 `undefined` |
| `save(id, thread, added)` | 一起保存线程状态和新消息 | 成功返回 `true`，写入冲突返回 `false` |

SDK 自动调用这两个方法。它用 `save()` 保存首轮问答。收到“六个人呢？”后调用 `load()` 读取同一线程，答复后调用 `save()` 更新线程。

每次成功保存后线程版本加一。首次答复后为 1，第二次后为 2。

在 `context` 中传入用户 ID 不会限制线程访问。应用必须检查权限并限制用户可读写的线程。

## 选择存储格式

对话变长后，SDK 可能[汇总早期问答以压缩发送给模型的历史记录](../reference/context.md#long-conversations)。聊天界面可能仍需显示原始问题“今晚有四人桌吗？”。

根据压缩后是否需要原始消息来选择格式。

| 格式 | 存储单位 | 压缩后 |
| --- | --- | --- |
| [快照](#save-thread-snapshots) | 每个线程一条记录 | 覆盖快照会移除被汇总消息的原文 |
| [规范化记录](#normalize-threads-and-messages) | 线程状态和每条消息单独记录 | 追加消息可保留原文供搜索 |

两种情况下 `load()` 都返回 `Thread`。例如 SQLite 可把快照存在一行，也可将数据规范化后分散到多张表。

### 保存线程快照

要继续对话，请按参数 `thread`（传给 `save()`）中的内容一起保存执行状态和消息。快照包含当时的完整线程，已包含新消息，无需单独保存 `added`。

为运行环境选择快照存储。

| 函数 | 后端 | 典型用途 |
| --- | --- | --- |
| [`memoryStorage()`](#store-conversations-in-memory) | 内存 | 本地开发和测试 |
| [`redisStorage()`](#store-conversations-in-redis-or-valkey) | Redis / Valkey | 跨服务器共享对话 |
| [`durableStorage()`](#store-conversations-in-cloudflare-durable-objects) | Cloudflare Durable Objects | 在 Durable Object 内运行智能体 <!-- feature=storage-durable-objects --> |
| [`webStorage()`](#store-conversations-in-the-browser-with-indexeddb) | IndexedDB | 纯浏览器演示 <!-- feature=storage-indexeddb --> |

#### 在内存中存储对话

每次调用 `memoryStorage()` 都会创建新存储。要继续对话，后续提问请复用同一实例。

进程退出时，内存中的对话会消失。若连续请求可能由不同进程处理（如无服务器应用），请使用 Redis 等共享存储。

#### 在 Redis 或 Valkey 中存储对话

<!-- text=storage-redis -->
Redis 和 Valkey 都使用 [`redisStorage()`](../../examples/storage/README.md#redis-and-valkey)。将已连接的客户端作为 `client` 传入，在 `prefix` 中包含已验证用户 ID。

```diff id=storage-redis
- import { memoryStorage } from '@agent-inside/core'
+ import { redisStorage } from '@agent-inside/core/redis'

- const storage = memoryStorage()
+ const userId = 'U1' // Authenticated user ID
+ const storage = redisStorage(client, { prefix: `user:${userId}` })
```

用户 U1 的键为 `user:U1:<thread ID>`。若服务器 A 处理了四人桌问题，服务器 B 可使用同一前缀和线程 ID 回答“六个人呢？”。

切换存储不会迁移内存中的对话。如需重启后保留对话，请检查 Redis 或 Valkey 的持久化设置。

#### 在 Cloudflare Durable Objects 中存储对话

<!-- feature=storage-durable-objects -->

如果智能体在 Durable Object 内运行，将对象的存储传给 [`durableStorage()`](../../examples/storage/README.md#cloudflare-durable-objects)。Durable Object 构造函数的首个参数是 `ctx`。

```diff id=storage-durable-objects
- import { memoryStorage } from '@agent-inside/core'
+ import { durableStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = durableStorage(ctx.storage)
```

例如，若每个用户对应一个 Durable Object，请将“今晚有四人桌吗？”和“六个人呢？”都发给该用户的对象。

`durableStorage()` 在同一事务中检查并更新线程版本。Cloudflare Workers KV 无法提供该操作所需的一致性保证。

#### 用 IndexedDB 在浏览器中存储对话

<!-- feature=storage-indexeddb -->

浏览器演示中，使用 [`webStorage()`](../../examples/storage/README.md#browser-demos) 在页面重新加载后保留对话。

```diff id=storage-indexeddb
- import { memoryStorage } from '@agent-inside/core'
+ import { webStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = webStorage({ prefix: 'restaurant-demo' })
```

要在另一标签页继续对话，请在同一浏览器打开同源页面，使用相同前缀和线程 ID。

用户可以修改浏览器存储的数据。演示时请使用虚构预订并模拟更新。

### 规范化线程和消息

按用户列出对话与按预订分组的应用，每个线程所需的信息不同。

应用需求和现有数据模型决定表和列。SDK 允许自行设计模式，请基于自己的表实现 `ThreadStorage`。

以上两轮后，[SQLite 示例](#sqlite-example)存储的内容如下。为便于阅读，将线程 ID 简写为 `T1` 并省略了一些列。

`agent_inside_threads` 表中有一行属于 U1。SDK 尚未压缩历史，因此 `compression` 为 `NULL`。

| thread_id | user_id | version | compression |
| --- | --- | ---: | --- |
| T1 | U1 | 2 | `NULL` |

`agent_inside_messages` 表有四行，线程 ID 相同。`added_version` 列记录每条消息首次出现时的线程版本。

| thread_id | message_id | role | content | added_version |
| --- | ---: | --- | --- | ---: |
| T1 | 1 | user | 今晚有四人桌吗？ | 1 |
| T1 | 2 | assistant | 19:00 和 20:00 有空桌。 | 1 |
| T1 | 3 | user | 六个人呢？ | 2 |
| T1 | 4 | assistant | 20:00 有六人桌。 | 2 |

#### 实现 `ThreadStorage`

跟踪“六个人呢？”涉及的读写。

`load()` 读取线程 T1 的执行状态和版本 1 的活跃消息。此时 [`Thread`](../reference/typescript-storage.md#thread-fields) 只含消息 1 和 2，即最初的问题和答复。

智能体得到答复后，SDK 使用以下参数调用 `save()`。

<!-- text=storage-save -->
| 参数 | 值 |
| --- | --- |
| `id` | 线程 ID `T1` |
| `thread` | 更新后的执行状态和全部四条消息。`version` 字段仍保存旧版本 1 |
| `added` | 消息 3 和 4，即“六个人呢？”及其答复 |

插入 `thread.messages` 中的全部四条消息会重复前两个消息 ID。将版本递增到 2，只插入 `added` 中的两条消息即可得到上面的行。

压缩从 `thread.messages` 移除消息时，将该版本记录在 `removed_version` 中。这样 `load()` 可排除这条消息，而应用仍能搜索原文。

#### 防止更新冲突

假设两个请求都读取了同一线程的版本 1。先保存的请求将版本升到 2，另一个请求仍基于版本 1 更新。

为防止写入过时数据，`save()` 必须在同一事务中检查并更新版本、插入新消息。

- 仅当传入版本为 0 且线程不存在时创建。
- 仅当已存版本与传入版本一致时更新已有线程。
- 成功时递增版本、提交并返回 `true`。若有冲突，不做写入并返回 `false`。

本例中，对于第二个请求，`agent.run()` 会引发 `AgentError`，其中 `reason` 为 `thread_conflict`。决定下一步前请[检查最新状态](agent.md#handle-a-stopped-turn)。若存储后端本身发生故障，请传播 `save()` 的异常。

#### 没有新消息也要保存

用户以“把预订改为四人”开始新对话。首次审批前价格从 200 美元涨到 220 美元，用户批准新提案。SDK 会调用 `save()` 四次。

| SDK 保存时机 | 保存前版本 | `thread.messages` 中的 ID | `added` 中的 ID | 保存后版本 |
| --- | ---: | --- | --- | ---: |
| 展示 $200 的提案 | 0 | [1] | [1] | 1 |
| 展示调整后 $220 的提案 | 1 | [1] | [] | 2 |
| 批准后，选定一个请求更新预订 | 2 | [1] | [] | 3 |
| 记录预订更新结果 | 3 | [1, 2] | [2] | 4 |

即使 `added` 为空，第二次和第三次保存也会更新线程状态和版本。跳过任意一次都会丢失新价格或有权更新预订的请求记录。

#### SQLite 示例

[MySQL](../../examples/storage/mysql.ts) 和 [PostgreSQL](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) 示例基于应用表实现 `load()` 和 `save()`。下面介绍如何用 SQLite 切换到规范化存储。

<!-- text=storage-sqlite -->
将 [`sqlite.ts`](../../examples/storage/sqlite.ts) 放在应用代码旁，按下例导入。

```diff id=storage-sqlite
- import { memoryStorage } from '@agent-inside/core'
+ import { DatabaseSync } from 'node:sqlite'
+ import { sqliteStorage } from './sqlite'

- const storage = memoryStorage()
+ const db = new DatabaseSync('chat.sqlite')
+ const userId = 'U1' // Authenticated user ID
+ const storage = sqliteStorage(db, userId)
```

<!-- text=storage-sqlite-owner -->
`sqliteStorage()` 返回的存储仅读写同时匹配用户 ID 和线程 ID 的行。

运行开头的示例，再调用 `db.close()`。重新打开同一文件，为同一用户 ID 创建存储，将原线程 ID 传给 `load()`，即可取回全部四条消息。

[了解 SQLite 示例如何存储线程和消息](../examples/typescript-storage.md)

## 小结

用内置快照存储继续对话。如果压缩后仍需搜索原始消息，请将线程和消息规范化。

存储还保留智能体执行状态。[为修改预订请求审批](approval.md)时，用户可关闭应用，稍后再返回审核已保存的提案。
