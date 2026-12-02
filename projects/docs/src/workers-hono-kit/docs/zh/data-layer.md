---
title: "数据层"
sourceRevision: "2fb4d16d1612fd92be0715cf1e8798e50afe18e3d59cc5ede6828bbe5abfb776"
---
# 数据层

适用于 Workers 的独立 MySQL / Hyperdrive 访问功能，以及轻量级的 Hono 容器适配器。已修复 `+09:00` 存储辅助功能与 IANA 显示时区无关的问题。

从 `@rdlabo/workers-mysql` 导入数据库辅助工具。该包会直接安装 `mysql2`。仅在使用 `/drizzle` 或 `/testing` 入口点时才需要添加 `drizzle-orm`。旧的 `@rdlabo/workers-hono-kit/db` 路径是一种已弃用的兼容性重新导出。

使用 `mysql2` 的 Workers 必须启用其所需的 Node.js 网络 API：

```toml
# wrangler.toml
compatibility_flags = ["nodejs_compat"]
```

```sh
npm install @rdlabo/workers-mysql drizzle-orm
npm install -D @types/node@20
```

对于候选 tarball 的安装，请参见[开发版](./development.md)。

## Hyperdrive 数据库

`createHyperdriveDatabase()` 会异步打开 Hyperdrive 绑定中的主连接和副本连接。关于读写路径、重试边界以及调用生命周期，请参阅 [Workers MySQL 运行时](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime)。

```ts
import { createHyperdriveDatabase } from '@rdlabo/workers-mysql';
import { DRIZZLE_ORM_OPTIONS } from '@rdlabo/workers-mysql/drizzle';
import { drizzle } from 'drizzle-orm/mysql2';

const db = createHyperdriveDatabase({
  primaryHyperdrive: env.DB_PRIMARY,
  replicaHyperdrive: env.DB_REPLICA,
  createOrm: (primary) => drizzle(primary, { schema, ...DRIZZLE_ORM_OPTIONS }),
});

const rows = await db.read<Item>('SELECT * FROM items WHERE id = ?', [id]);
const freshRows = await db.query<Item[]>('SELECT * FROM items WHERE id = ?', [id]);
await db.write((dz) => dz.insert(items).values(input));
await db.transaction((tx) => tx.insert(items).values(input));

const snapshot = await db.readTransaction(async ({ orm, query }) => ({
  items: await orm.select().from(items),
  count: await query<{ count: number }[]>('SELECT COUNT(*) count FROM items'),
}));
```

MySQL 对每次事务尝试都强制执行 `READ ONLY` 策略。Drizzle 并没有提供独立的只读事务类型，因此当应用同时希望在编译时实现此策略时，可以将 `orm` 封装在一个仅支持 SELECT 操作的接口中。

请勿在 `readTransaction()` 的回调内递归调用它。各次调用共享一条串行快照通道，嵌套调用会一直等待自己的外层事务结束。若需提供可嵌套的快照辅助函数，请复用外层读取器。

构建较底层的 mysql2 连接时使用 `hyperdriveConnectionOptions()`。JavaScript 日期转换的默认时区为 `+09:00`；这不会改变 MySQL 会话的时区。

希望使用标准请求容器的 Hono 应用，需要单独使用轻量级适配器：

```ts
import { createContainerRuntime } from '@rdlabo/workers-hono-kit/mysql';
```

## 写入与重试

- `retryWhenDeadlock()` 会尝试解决 `ER_LOCK_DEADLOCK` 问题，每次尝试之间的等待时间为 `delay × attempt`。
- `insertIdOf()`、`affectedRowsOf()`和`insertedIdsOf()`可以规范化 mysql2 的写入结果。
- `withMysqlConnections()` 会并行打开主连接和副本连接，以执行某个特定范围的操作。

## Drizzle 与 JST 辅助函数

使用 `jstTimestamp`、`jstDatetime` 和 `jstDate` 来实现共享日期功能。将更新时间戳与 `jstOnUpdateNow()` 结合使用，因为自定义时间戳类型无法访问 Drizzle 的 `.onUpdateNow()` 方法。对于十进制列，直接使用 Drizzle 的 `decimal(name, { precision, scale, mode: 'number' })` 方法。

通用业务时间转换与数据库固定使用 `+09:00` 的传输约定相互独立。请直接安装 `@rdlabo/workers-timezone`，并从 Kit 已弃用的 `/business-time` 兼容路径迁移至该包的标准入口。

```sh
npm install @rdlabo/workers-timezone
```

```ts
import { addBusinessDays, toBusinessDateTime } from '@rdlabo/workers-timezone';

toBusinessDateTime(new Date('2026-07-05T21:00:00Z'));
// '2026-07-06 06:00:00'

addBusinessDays('2026-07-06', 3);
// '2026-07-09'
```

## 从 workers-hono-kit 迁移

在 `0.12.0` 版本中，包边界是一个破坏性变更。在升级之前，请更新这些导入语句：

| 当前导入路径                                          | 替代项                                           |
| ------------------------------------------------------- | ----------------------------------------------------- |
| 从 Kit 根入口导入的 `createContainerRuntime`              | `@rdlabo/workers-hono-kit/mysql`                      |
| 从 Kit 根入口导入的 `retryWhenDeadlock`                   | `@rdlabo/workers-mysql`                               |
| 从 `@rdlabo/workers-hono-kit/db` 导入的数据库工具           | `@rdlabo/workers-mysql`、`/drizzle` 或 `/migrations` |
| 从 `@rdlabo/workers-hono-kit/testing` 导入的数据库测试工具 | `@rdlabo/workers-mysql/testing`                       |

旧的 `/db` 和与 DB 相关的 `/testing` 导出功能仍然可用，以保持向后兼容性。它们的各自功能和类型都带有 `@deprecated` 标记，指向独立的包。目前没有计划移除这些功能。Kit 自带的 `/mysql` 适配器并未被弃用。由于 `/testing` 静态重新导出了 DB 辅助功能，因此所有使用 `/testing` 的消费者都必须安装 MySQL 包和 `drizzle-orm`，包括那些使用非 DB 辅助功能的消费者，如 Firebase 或 KV 虚拟数据。

## 下一步

继续访问[Realtime and Offline](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/realtime-offline)，或查看[`@rdlabo/workers-mysql`](https://docs.rdlabo.dev/projects/workers-mysql/docs/readme)中的独立包使用指南。
