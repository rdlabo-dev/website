---
title: "迁移与测试"
sourceRevision: "ea35881385d08fa78a530a9c4bf6e5348e5d7291c9111fae03356f6b18733a53"
---
# 迁移与测试

这些辅助工具适用于 Node.js 工具，而非 Worker 请求包。请从相应的入口点导入它们。消费者负责迁移、凭据、测试夹具以及数据库配置。

## Drizzle 配置

`/drizzle` 导出的 `workersDrizzleConfig` 使用 snake-case 命名生成 MySQL 的 Drizzle Kit 配置。请显式提供 `database`、`schema` 和 `out` 路径。`workersDrizzleConfig` 会自动读取 `DB_SECRET`：一旦设置，其中的连接信息优先于显式传入的 `database`、主机、端口、用户和密码，也优先于 `DB_*` 环境变量。迁移前请核实此密钥对应的目标，仅指定本地 `database` 选项不能将连接限制在该数据库。`resolveDbSecret()` 读取 `DB_SECRET` 的 JSON（`host`、`username`、`password`、`dbname` 和可选的 `port`）。未设置时返回 `undefined`，输入无效则抛出异常。切勿提交数据库凭据或将其写入日志。

## 为现有数据库建立迁移基线

`baselineMigrations({ db, migrationsFolder })` 来自 `/migrations`，它记录了首次执行的迁移操作，**无需执行其对应的数据库模式 SQL 代码**。该操作不会验证现有的数据库模式是否与该 SQL 代码匹配。在调用此函数之前，需要对比两者，备份目标数据库，并确认所有凭据的正确性。

对于新的数据库，运行常规的 Drizzle 迁移工具，而不是基线迁移工具。基线迁移工具会拒绝处理空数据库或意外的迁移历史记录，如果基线标记已经存在，则基线迁移工具会执行空操作。

已安装的 CLI 是 `workers-mysql-db-baseline --migrations ./drizzle`。它使用 `DB_SECRET` 或 `DB_HOST`、`DB_PORT`、`DB_USER`、`DB_PASSWORD` 和 `DB_NAME`。此命令会写入迁移元数据；这不是干运行。 `/baseline-cli` 导出 `runBaselineCli` 用于工具集成。

## 本地测试

`createTestDb({ dbName, migrationsFolder, connection })` 来自 `/testing`，返回了辅助工具。使用独立的一次性数据库和明确的本地连接设置。

- `resetSchema()` **删除并重新创建数据库**，然后应用迁移操作。
- `truncateAll(pool)` 会删除表的内容，但会保留迁移记录。
- `seed(pool, table, row)` 插入一条测试数据。
- `createTestPool()` 创建一个测试池；在测试完成后使用 `pool.end()` 关闭该池。
- `mysqlReachable()` 检查连通性，不验证数据库模式是否正确。

切勿将这些辅助工具指向共享数据或生产数据。不同的测试运行应使用不同的数据库名称。`createPoolDatabase({ pool, orm })` 用于读取/写入操作，并在 `dispose()` 中关闭该数据库。`createNoopDatabase()` 在意外写入或事务时返回空结果并抛出异常；它是一个示例函数，并非针对 MySQL 的验收测试。

有关可用的类型，请参阅[API](https://docs.rdlabo.dev/projects/workers-mysql/docs/api)。
