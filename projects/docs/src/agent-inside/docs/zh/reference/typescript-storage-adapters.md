---
title: "存储适配器（TypeScript）"
sourceRevision: 88255904c3414becd800c0ebca45124764d8ab9d0b6717d597d9bff3bb8ff981
---

各函数返回实现 [`ThreadStorage`](typescript-storage.md#threadstorage) 接口的对象。将其作为 `storage` 放入 `agent.run()` 的第二个参数，以保存每个线程的最新快照。

| 存储 | 调用 | 导入来源 |
| --- | --- | --- |
| 内存 | [`memoryStorage()`](#memorystorage) | `@agent-inside/core` |
| Redis / Valkey | [`redisStorage(client, options?)`](#redisstorage) | `@agent-inside/core/redis` |
| Cloudflare Durable Objects | [`durableStorage(store, options?)`](#durablestorage) | `@agent-inside/core` |
| IndexedDB | [`webStorage(options?)`](#webstorage) | `@agent-inside/core` |

## 存储键

三种外部存储适配器都接受可选的 `options` 对象，类型为 `{ prefix?: string }`，默认值为 `{}`。

| `prefix` 属性 | 存储键 |
| --- | --- |
| 省略（默认为 `'agent-inside'`） | `agent-inside:<thread ID>` |
| `'user:U1'` | `user:U1:<thread ID>` |
| 空字符串 `''` | `<thread ID>` |

为隔离各用户的线程，请根据应用中已验证的身份生成前缀。重新加载线程时使用相同前缀。

## `memoryStorage()`

该函数不接受参数。每次调用都会新建一个 `Map`。在同一进程中，请为同一用户的对话复用一个实例。进程退出后数据消失。

## `redisStorage()`

第一个参数 `client` 必须是已连接的 `node-redis` 客户端，并提供 `eval(script, { keys, arguments })` 方法。第二个可选参数用于配置[存储键](#storage-keys)。

```ts
import { redisStorage } from '@agent-inside/core/redis'

const storage = redisStorage(client, { prefix: 'user:U1' })
```

读写都要执行 Lua 脚本。请连接到允许执行脚本的可写主节点。参阅 [Redis 和 Valkey 示例](../../examples/storage/README.md#redis-and-valkey)。

## `durableStorage()`

第一个参数 `store` 必填。在 Durable Object 中，传入 `ctx.storage` 及其 `get()` 和 `transaction()` 方法。第二个可选参数用于配置[存储键](#storage-keys)。

```ts
import { durableStorage } from '@agent-inside/core'

const storage = durableStorage(ctx.storage)
```

适配器在一个事务中检查版本并应用更新。将同一线程的请求路由到[同一个 Durable Object](../../examples/storage/README.md#cloudflare-durable-objects)。

## `webStorage()`

第一个可选参数用于配置[存储键](#storage-keys)。适配器使用对象存储 `threads`，位于 IndexedDB 的 `agent-inside:threads` 数据库中。若缺少 IndexedDB，调用函数时会抛出 `Error: IndexedDB is unavailable`。

浏览器用户可读取和修改快照。此适配器仅应用于[使用合成数据的演示](../../examples/storage/README.md#browser-demos)。
