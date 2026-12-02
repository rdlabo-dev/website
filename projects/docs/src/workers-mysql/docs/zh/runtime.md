---
title: "运行时"
sourceRevision: "160cf590542b74abc21b2ac98e581f3f0d4e69e403c4e77e6b9f67d07fd6a28e"
---
# 运行时

在您的 Worker 中启用 `nodejs_compat`，并安装 [README](https://docs.rdlabo.dev/projects/workers-mysql/docs/readme) 中描述的依赖项。`mysql2` 已包含在内。该应用提供了 Hyperdrive 绑定、模式以及 ORM 工厂。

## 单次调用的生命周期

在每个调用中，在 `createHyperdriveDatabase` 函数内部进行创建，而不是在模块全局状态中。连接是延迟打开的，并由该数据库实例重复使用。运行时会清理调用连接；其兼容性 `dispose()` 方法是无操作的。

这个完整的 Worker 示例在两个角色中均使用了一种 Hyperdrive 绑定。具有副本的应用可以为 `replicaHyperdrive` 提供单独的绑定。

```ts
import { createHyperdriveDatabase, type HyperdriveLike } from '@rdlabo/workers-mysql';
import { DRIZZLE_ORM_OPTIONS } from '@rdlabo/workers-mysql/drizzle';
import { drizzle } from 'drizzle-orm/mysql2';

interface Env {
  DB: HyperdriveLike;
}

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    const db = createHyperdriveDatabase({
      primaryHyperdrive: env.DB,
      replicaHyperdrive: env.DB,
      createOrm: (connection) => drizzle(connection, DRIZZLE_ORM_OPTIONS),
    });
    const rows = await db.query<Array<{ value: number }>>('SELECT ? AS value', [1]);
    return Response.json(rows);
  },
};
```

## 读写路径

| 操作                   | 目标位置                 | 结果类型参数             |
| --------------------------- | --------------------------- | --------------------------------- |
| `read<Row>(sql, params?)`   | 只读副本                     | 一行；返回 `Row[]`          |
| `query<Rows>(sql, params?)` | 主库 SELECT              | 完整结果，例如 `Row[]` |
| `readTransaction(fn)`       | 主库一致性快照 | 回调结果                   |
| `write(fn)`                 | 主库 ORM                 | 等待回调完成后的结果           |
| `transaction(fn)`           | 主库事务         | 等待回调完成后的结果           |

使用`query`用于无法容忍副本延迟的读取操作。如果在 Hyperdrive 绑定上启用了查询缓存，则这是一个独立的配置问题。使用参数占位符，而不是插值 SQL。

`readTransaction` 在一个只读的快照上传递 `{ orm, query }`。其调用通过专用连接进行序列化；不要在回调函数中递归调用它。

## 重试的适用范围

数据库操作遇到死锁会自动重试。在回调中请返回或等待写入构建器或 Promise。整个事务回调都可能重新执行，因此应将发送邮件、付款等外部副作用放在事务之外。对于已支持重试的操作，请勿再套一层 `retryWhenDeadlock`。

Hyperdrive SELECTs 和只读事务在连接失败后，可以在新的连接上重复一次。而写入事务在连接丢失时不会重新执行：结果可能不确定。在重试此类请求之前，请确保应用具有幂等性。

`createMysqlDatabase({ orm, replica })` 和 `databaseFrom(orm, replica)` 会包装现有的句柄；调用者负责清理连接。它们暴露的是 `Database` 类，而不是额外的 Hyperdrive 主读方法。对于 Hono 容器，请使用 `@rdlabo/workers-hono-kit/mysql`（该工具包版本为 `0.12.0` 或更高版本）。

有关连接默认设置，请参见[Drizzle 和日期](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle)；有关导出功能，请参见[API](https://docs.rdlabo.dev/projects/workers-mysql/docs/api)。
