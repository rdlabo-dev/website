---
title: "执行第一条 MySQL 查询"
sourceRevision: "9696e6e17e37926bb3ea5a7681970ca9543a7135bfc9f0ea93490d9cd43c8771"
---
通过软件包直接读取真实的 MySQL 结果，无需创建表格或应用架构。从而可以准确了解从本地 Node.js 连接切换到 Workers Hyperdrive 绑定时发生的所有变化。

## 1. 准备本地练习环境

您需要 Node.js 24、npm、Docker，以及一个未使用的本地端口 3307。这些命令会创建一个一次性使用的本地数据库。下面的密码仅用于此本地主机演示。

```sh
mkdir workers-mysql-demo
cd workers-mysql-demo
npm init -y
npm pkg set type=module
npm install @rdlabo/workers-mysql@0.12.2 mysql2@3 drizzle-orm@0.45
npm install --save-dev tsx@4 @types/node@24
```

该软件包内部包含了 mysql2。此外，此示例还直接导入了 mysql2 和 Drizzle，以创建由应用拥有的资源池，因此将它们声明为直接依赖项。

```sh
docker run --name workers-mysql-docs-demo --rm -d \
  -p 127.0.0.1:3307:3306 \
  -e MYSQL_ROOT_PASSWORD=local-demo \
  -e MYSQL_DATABASE=demo \
  mysql:8.4
```

等待服务启动。重复执行以下命令，直到显示 `mysqld is alive`：

```sh
docker exec workers-mysql-docs-demo mysqladmin ping -h 127.0.0.1 -uroot -plocal-demo
```

## 2. 查询并关闭连接

请将此文件保存为 `demo.ts`。在这个练习中，两个角色使用相同的本地池；这并未展示副本路由功能。

```ts
import { createPool } from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { createMysqlDatabase } from '@rdlabo/workers-mysql';

const pool = createPool({
  host: '127.0.0.1',
  port: 3307,
  user: 'root',
  password: 'local-demo',
  database: 'demo',
});
const db = createMysqlDatabase({ orm: drizzle(pool), replica: pool });

try {
  const rows = await db.read<{ value: number }>('SELECT ? AS value', [42]);
  console.log(rows[0]?.value);
} finally {
  await pool.end();
}
```

```sh
npx tsx demo.ts
```

预期输出：

```text
42
```

数据来自通过 `db.read()` 执行的参数化 `SELECT` 操作。没有创建或修改任何表格。如果遇到连接错误，请确认容器已准备就绪，并且端口 3307 可用。

在完成后停止一次性数据库。由于启动时使用了 `--rm` 参数，停止操作会删除容器及其演示数据。

```sh
docker stop workers-mysql-docs-demo
```

## 3. 迁移至 Workers 和 Hyperdrive

在 Node.js 中，应用拥有池并关闭它。在 Workers 中，启用 `nodejs_compat`，配置一个名为 `DB` 的 Hyperdrive 绑定以连接您的数据库，并在每次调用中创建数据库。

一旦绑定存在，下面的完整 Worker 将返回 `[{"value":42}]`。它为一个角色使用了一个绑定；由于示例使用了原始 SQL，因此不需要模式定义。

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
    const rows = await db.query<Array<{ value: number }>>('SELECT ? AS value', [42]);
    return Response.json(rows);
  },
};
```

使用 `query()` 进行主要的 SELECT 操作，使用 `read()` 进行副本读取。仅在需要类型化表查询时添加 ORM 模式。[运行时](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime) 解释了调用生命周期、快照读取和重试机制；[Drizzle 和日期](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle) 介绍了列和存储行为。

对于 Hono 请求容器，请添加 [kit `/mysql` 适配器](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer)。不要将已经重试过的数据库方法再次放入另一个重试循环中。事务回调可能会再次执行，因此请将电子邮件、支付和其他外部影响事务处理之外。
