---
title: "API"
sourceRevision: "7d9ef6a8d879caff5a8c4970ce625e6825a1c4c434e165ebd02b616b08608fda"
---
# API

公共导出函数按导入路径分组。已安装的 TypeScript 声明提供了完整的泛型签名。生命周期和重试行为的实现从 [Runtime](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime) 开始。

## `@rdlabo/workers-mysql`

#### `function` createHyperdriveDatabase

接受 `{ primaryHyperdrive, replicaHyperdrive, createOrm, connectionOptions? }` 并返回 `HyperdriveDatabase<TDrizzle>`。`read<Row>` 使用副本；`query<Rows>` 和 `readTransaction` 使用主数据库；`write` 和 `transaction` 等待 ORM 回调的完成。`dispose` 是一个无操作的方法。

#### `function` createMysqlDatabase

接受 `{ orm, replica }` 并返回 `Database<TDrizzle>`。调用者拥有现有的句柄。`databaseFrom(orm, replica)` 是位置上的等价函数。

#### `function` hyperdriveConnectionOptions

`hyperdriveConnectionOptions(hyperdrive, extra?)` 从结构化的 `HyperdriveLike` 绑定中创建 mysql2 选项。有关默认值，请参阅 [Drizzle 和日期](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle)。

#### `function` withMysqlConnections

`withMysqlConnections({ primary, replica }, ctx, fn, connectionOptions?)` 同时打开两个连接，并等待 `fn({ primary, replica })` 的执行结果。`ctx` 被保留下来以保持兼容性，并非为了明确的资源清理。

#### `function` retryWhenDeadlock

`retryWhenDeadlock(fn, retries = 3, delay = 100)` 会重试出现 `ER_LOCK_DEADLOCK` 的情况，包括其引发的子错误。 `retries` 表示最大重试次数；每次重试的等待时间会线性增加 `delay` 毫秒。其他错误会被重新抛出。完整的回调函数可能会再次执行。

#### 写入结果与日期

`insertIdOf`、`affectedRowsOf` 和 `insertedIdsOf` 提取了 mysql2/Drizzle 的写入结果。`MYSQL_TIMEZONE`、`toJstDate`、`jstTimestampParams`、`jstDatetimeParams` 和 `jstDateParams` 实现了独立的固定-JST 数据交换协议。

导出类型：`Database`、`DisposableDatabase`、`HyperdriveDatabase`、`ReadTransaction`、`QueryRunner`、`TxOf`、`CreateMysqlDatabaseOptions`、`CreateHyperdriveDatabaseOptions`、`Connection`、`Pool`、`HyperdriveLike`、`ExecutionContextLike`和`DzWriteResult`。

## `@rdlabo/workers-mysql/drizzle`

需要可选的 Drizzle 合作伙伴。导出 `jstTimestamp`、`jstDatetime`、`jstDate`、`jstOnUpdateNow`、`DRIZZLE_ORM_OPTIONS`、`workersDrizzleConfig` 和 `resolveDbSecret`。类型：`WorkersDrizzleConfigOptions` 和 `ResolvedDbSecret`。`honoDrizzleConfig` 和 `HonoDrizzleConfigOptions` 仍然是过时的别名。配置/秘密解析适用于 Node.js 工具；列辅助函数在 Worker 模式中使用。

## `@rdlabo/workers-mysql/migrations`

仅限 Node.js：`baselineMigrations`、`readBaselineEntry` 和 `resolveDbSecret`。类型：`BaselineMigrationsOptions`、`BaselineResult`、`BaselineEntry` 和 `ResolvedDbSecret`。请参阅 [迁移和测试](https://docs.rdlabo.dev/projects/workers-mysql/docs/tooling) 中的安全要求。

## `@rdlabo/workers-mysql/testing`

Node.js 测试辅助函数：`createTestDb`、`createPoolDatabase` 和 `createNoopDatabase`。类型：`TestDb`、`CreateTestDbOptions`、`TestDbConnection`、`CreatePoolDatabaseOptions`、`Database`、`DisposableDatabase`、`QueryRunner` 和 `TxOf`。

## `@rdlabo/workers-mysql/baseline-cli`

`runBaselineCli(): Promise<void>` 使用进程参数和环境变量来执行基线命令。建议使用已安装的 `workers-mysql-db-baseline` 可执行文件进行命令行操作。
