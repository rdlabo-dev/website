---
title: "在 SQLite 中存储对话（TypeScript）"
sourceRevision: 350c76bf4a382e81507d09177d0be0ef11ec9d3ce3603a6353080d04c25bf609
---

即使 SDK 已生成对话摘要，也能搜索原始消息。将 [`sqlite.ts`](../../examples/storage/sqlite.ts) 放入应用目录，用以下代码替换内存存储。

```ts
import { DatabaseSync } from 'node:sqlite'
import { sqliteStorage } from './sqlite'

const db = new DatabaseSync('chat.sqlite')
const userId = 'U1' // 已通过身份验证的用户 ID
const storage = sqliteStorage(db, userId)
```

`sqliteStorage()` 函数创建表并返回实现 [`ThreadStorage`](../reference/typescript-storage.md#threadstorage) 的对象。下面介绍 `save()` 和 `load()` 为保存和读取[两轮对话](../typescript/storage.md)而执行的 SQL。

## 设计数据表

以下两张表是一种可选设计。也可以将相同字段映射到现有表。

每个线程以 SDK 生成的全局唯一 `thread_id` 为主键。仅在线程行中存储所有者的 `user_id`。每条消息通过 `thread_id` 引用所属线程，因此不同对话的 `message_id` 都可从 1 开始。

用户可能有多笔预订。每次操作（包括审批和恢复）都要检查线程是否属于目标预订。若用户 ID 仅在租户内唯一，请在线程上保存 `tenant_id`，并在每次读取和更新时核对两个 ID。

| 示例表 | 应用存储的内容 |
| --- | --- |
| `agent_inside_threads` | 主键为 `thread_id`。每行包含 `user_id`、`state`、`version` 和用于压缩历史记录的可选摘要。 |
| `agent_inside_messages` | 主键为 `(thread_id, message_id)`。每行包含角色、文本以及消息进入和离开对话时的版本。 |

其他数据库请参阅示例实现和[设置说明](../../examples/storage/README.md#your-own-repository)。

| 数据库 | 示例仓储实现 | 示例模式 |
| --- | --- | --- |
| PostgreSQL | [pg](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [mysql2](../../examples/storage/mysql.ts) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [node:sqlite](../../examples/storage/sqlite.ts) | 由示例创建 |

## 保存线程和新消息

首次保存时线程版本为 0。`save()` 方法用 `BEGIN IMMEDIATE` 启动事务，创建版本为 1 的线程。若 ID 已存在，则结束事务，不写入任何内容并返回 `false`。

```sql
INSERT INTO agent_inside_threads (user_id, thread_id, state, version, compression)
VALUES (?, ?, ?, 1, ?)
ON CONFLICT(thread_id) DO NOTHING;
```

在同一事务中，为 `added` 中的每条消息执行一次此语句。绑定线程 ID、消息 ID、角色、原文和新版本（首次保存为 1）。

```sql
INSERT INTO agent_inside_messages
  (thread_id, message_id, role, content, added_version, removed_version)
VALUES (?, ?, ?, ?, ?, NULL);
```

所有插入成功后才提交。遇到异常时回滚，并将异常传播给调用者。

后续保存时，在事务中执行以下语句。绑定新状态、摘要（或 `NULL`）、已验证用户 ID、线程 ID 和所读版本。

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

如果没有匹配行，不做任何更改并返回 `false`。否则标记已离开活跃历史的消息。绑定新版本、更新后的线程 ID 和剩余消息 ID 的 JSON 数组，例如 `[3,4]`。

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

使用前面的 `INSERT` 添加新消息并提交。即使 `added` 为空，也要提交线程更新。

例如，在版本 3 中汇总消息 1 和 2 时，会为两行设置 `removed_version = 3`。已获取版本 2 的读取方仍能读取两条消息。打开版本 3 的读取方会收到摘要和剩余原始消息。

## 加载活跃消息和线程状态

当 `agent.restore()` 获取对话时，SQLite 适配器的 `load()` 方法分两步读取保存的行。

先根据已验证用户 ID 和请求的线程 ID 查找线程。若没有匹配行，返回 `undefined`。否则将结果保留为 `row`。

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

接着获取所读版本中的活跃消息。绑定相同的用户和线程 ID，两次版本检查都使用 `row.version`。即使其他请求在两次查询之间保存新版本，线程及其消息仍保持一致。

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

查询使用 `json_quote`，确保 Node.js 即使遇到 NUL 字符也能读取完整消息。用 `JSON.parse` 解码带引号的文本。

最后将 `row` 与第二次查询返回的有序消息（`rows`）合并，重建线程。示例使用上文的列名。[sqlite.ts](../../examples/storage/sqlite.ts) 中的实现为 `messageId` 使用 SQL 别名并忽略无效摘要。

```ts
const thread = {
  state: row.state,
  version: row.version,
  messages: rows.map(m => ({
    messageId: Number(m.message_id),
    role: m.role,
    content: JSON.parse(m.content),
  })),
  ...(row.compression == null ? {} : { compression: JSON.parse(row.compression) }),
}
```

消息数可能与保存次数不同。始终使用 `row.version` 作为线程版本。

旧消息可能未经摘要就离开线程。用已保存的版本决定 `load()` 应返回哪些消息。

## 分页读取存档

`agent.restore()` 方法返回当前线程保留的历史和最新结果。要显示压缩期间离开线程的消息，请直接查询消息表。

请求每一页时检查预订访问权限。第一页省略 `message_id < ?`，绑定已验证用户 ID 和线程 ID。请求下一页时，将屏幕上最小的消息 ID 作为第三个参数传入。

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

用 `JSON.parse` 解码带引号的文本。显示前将每页倒序排列。对两张表应用相同的保留和删除规则。
