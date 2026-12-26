---
title: "存储适配器（Python）"
sourceRevision: c18532c4d554298842bab6e34a1049cf6a946ab0e115988fb93f26f878fd3c98
---

各函数返回实现 [`ThreadStorage`](python-storage.md#threadstorage) 协议的对象。将其作为 `storage` 传给 `agent.run()`，保存每个线程的最新快照。

| 存储 | 调用 | 导入来源 |
| --- | --- | --- |
| 内存 | [`memory_storage()`](#memory_storage) | `agent_inside` |
| Redis / Valkey | [`redis_storage(client, *, prefix="agent-inside")`](#redis_storage) | `agent_inside.redis` |

## `memory_storage()`

该函数不接受参数。每次调用创建独立存储。在同一事件循环内，请为同一用户的对话复用一个实例。进程退出后数据消失。

```python
from agent_inside import memory_storage

storage = memory_storage()
```

## `redis_storage()`

| 参数 | 类型 | 必填 | 默认值 |
| --- | --- | --- | --- |
| `client` | 具有异步 `eval(script, numkeys, *keys_and_args)` 方法的客户端 | 是 | — |
| `prefix` | `str`，仅限关键字参数 | 否 | `"agent-inside"` |

读写都要执行 Lua 脚本。将 `redis.asyncio` 客户端连接到允许执行脚本的可写主节点。

```python
from agent_inside.redis import redis_storage

storage = redis_storage(client, prefix="user:U1")
```

为隔离各用户的线程，请根据应用中已验证的身份生成前缀。重新加载线程时使用相同前缀。

| `prefix` 参数 | 存储键 |
| --- | --- |
| 省略 | `agent-inside:<thread ID>` |
| `"user:U1"` | `user:U1:<thread ID>` |
| 空字符串 `""` | `<thread ID>` |

有关创建客户端和配置存储的步骤，参阅 [Redis 和 Valkey 示例](../../examples/storage/README.md#redis-and-valkey)。
