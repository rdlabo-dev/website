---
title: "在 SQL 中存储线程和消息（Python）"
sourceRevision: 3e6723f0a093445c1d8c53fe99959cec4f8fa13c0f7c8ec921656198f817706f
---

## 设计数据表

以下两张表是一种可选设计。也可以将相同字段映射到现有表。本例中，预订和库存对话共用这两张表。

每个线程以 SDK 生成的全局唯一 `thread_id` 为主键。仅在线程行中存储所有者的 `user_id`。每条消息通过 `thread_id` 引用所属线程，因此不同对话的 `message_id` 都可从 1 开始。

用户可能有多笔预订。每次操作（包括审批和恢复）都要检查线程是否属于目标预订。若用户 ID 仅在租户内唯一，请在线程上保存 `tenant_id`，并在每次读取和更新时核对两个 ID。

| 示例表 | 应用存储的内容 |
| --- | --- |
| `agent_inside_threads` | 主键为 `thread_id`。每行包含 `user_id`、`state`、`version` 和用于压缩历史记录的可选摘要。 |
| `agent_inside_messages` | 主键为 `(thread_id, message_id)`。每行包含角色、文本以及消息进入和离开对话时的版本。 |

参阅所用数据库的示例和[设置说明](../../examples/storage/README.md#your-own-repository)。

| 数据库 | 示例仓储实现 | 示例模式 |
| --- | --- | --- |
| PostgreSQL | [asyncpg](../../examples/storage/postgres_store.py) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [aiomysql](../../examples/storage/mysql_store.py) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [sqlite3](../../examples/storage/sqlite_store.py) | 由示例创建 |

[消息转换代码](../../examples/storage/messages.py)将共用 SQL 格式映射到 Python 字段，并将存储摘要中的 `messageId` 转换为 `message_id`。

## 在 SQLite 中保存线程

[SQLite 适配器](../../examples/storage/sqlite_store.py)将每个线程与已验证用户关联。为 `agent` 配置[余位查询工具](../python/agent.md)。保持模型客户端打开，在同一异步函数中运行以下 Python 示例。此示例为用户 U1 保存一段对话。

```python
import sqlite3
from sqlite_store import SQLiteStorage

db = sqlite3.connect(":memory:", autocommit=True)
user_id = "U1"  # Authenticated user ID
storage = SQLiteStorage(db, user_id)
first = await agent.run("Can you seat four tonight?", storage=storage)
```

## 保存线程和新消息

首次答复后，SDK 调用 `save`，传入版本 0 和两条新消息。SQLite 适配器在一个事务中提交这些行。

| 表 | 首次答复后的行 |
| --- | --- |
| `agent_inside_threads` | 该用户和线程对应一行，保留 SDK 的 `state` 不变，版本为 1，`compression` 设为 `NULL`。 |
| `agent_inside_messages` | 两行，分别为 `added_version = 1` 和 `removed_version = NULL`。消息 1 是用户的问题，消息 2 是助手的答复。 |

版本为 0 时，开启事务并创建线程。若 ID 已存在，回滚并报告冲突。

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

仅在所有插入均成功后提交。后续调用也要每次保存使用一个事务。

1. 匹配用户、线程和[传入版本](../reference/python-storage.md#load-and-save)。保存新状态和摘要，并递增版本号。如果没有摘要，则清除旧摘要。
2. 对于此前活跃但未出现在 `thread["messages"]` 中的每条消息，将 `removed_version` 设为新版本。保留原文。
3. 仅插入 `added` 中的消息，将 `added_version` 设为新版本。一次性提交所有更改，否则回滚事务。

仅当现有 SQLite 线程的版本仍与读取版本相符时才更新。绑定新状态、摘要（或 `NULL`）、已验证用户 ID、线程 ID 和传入版本。

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

若没有匹配行，回滚并返回 `False`。否则标记已离开活跃历史的消息。绑定新版本、更新后的线程 ID 和剩余消息 ID 的 JSON 数组，例如 `[3,4]`。

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

使用前面的 `INSERT` 添加新消息并提交。即使 `added` 为空，也要提交线程更新。

例如，在版本 3 中汇总消息 1 和 2 时，会为两行设置 `removed_version = 3`。已获取版本 2 的读取方仍能读取两条消息。打开版本 3 的读取方会收到摘要和剩余原始消息。

## 加载活跃消息和线程状态

为同一条已打开的数据库连接创建新适配器。SDK 直接读取已保存的行，不调用模型。关闭此内存数据库会丢弃数据。

```python
if first.thread_id:
    reopened = SQLiteStorage(db, user_id)
    saved = await agent.restore(first.thread_id, storage=reopened)
    print(saved.history)
db.close()
```

历史记录依次包含问题和答复。以下是 SQLite 示例对 `load` 的实现。

先根据已验证用户 ID 和请求的线程 ID 查找线程。若没有匹配行，返回 `None`。否则将结果保留为 `row`。

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

接着获取所读版本中的活跃消息。绑定相同的用户和线程 ID，在两次版本检查中均使用 `row` 中的版本。即使另一个请求在两次查询间保存新版本，线程和消息仍保持一致。

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

最后将 `row` 与第二次查询返回的有序消息（`rows`）合并，重建线程。此示例展示 [messages.py](../../examples/storage/messages.py) 如何解码存储为 JSON 对象的注记，而无需解析压缩格式。运行时在加载轮次时验证封闭的 v1 格式，忽略不支持的注记。

```python
from messages import decode_notes

state, version, notes = row
thread = {
    "state": state,
    "version": version,
    "messages": [
        {"message_id": i, "role": role, "content": content}
        for i, role, content in rows
    ],
}
if notes is not None and (decoded := decode_notes(notes)) is not None:
    thread["compression"] = decoded
```

上面的余位查询结束时版本为 1。[预订变更](../python/storage.md#save-even-when-there-are-no-new-messages)也有两条消息，但要保存四次，因此线程达到版本 4 并保留回执。切勿根据消息数推断版本或根据确认文本重建回执。

压缩成功后，`load` 仅返回摘要覆盖的最后一条消息之后的原始消息。旧消息也可能未经摘要就离开对话，因此示例按已保存的版本选择消息。例如，SDK 可能在压缩失败后缩短历史记录，新请求也可能替换过期提案。

应用可以另行搜索完整存档。`agent.restore()` 方法返回保留的对话和最新结果。请对两张表都实施访问控制。

## 分页读取存档

显示历史记录时，在 `load` 之外单独查询存档。每次请求都要检查预订访问权限。绑定已验证用户 ID、线程 ID 和当前页最小的消息 ID。第一页省略游标条件。

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

显示前将每页倒序排列。存档包含已离开当前线程的消息。对两张表应用相同的保留和删除规则。

[存储 API](../reference/python-storage.md)
