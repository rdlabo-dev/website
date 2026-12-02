---
title: "快速入门"
sourceRevision: "a18d5386321e910a8df1ad6289265c5584a2bb19ae89c7fac01797b9e50481a8"
---
# @rdlabo/workers-mysql

Cloudflare Workers 的 MySQL 和 Hyperdrive 基础设施。实现调用范围内的主/副本访问、死锁重试机制、可选的 Drizzle 辅助功能，以及用于 Node.js 迁移/测试的工具，同时应用能够保留其模式和数据认证信息。

由于 `mysql2` 使用了 Node.js 的网络 API，因此 Worker 必须启用 Node.js 兼容性。

```toml
# wrangler.toml
compatibility_flags = ["nodejs_compat"]
```

## 安装

```bash
npm install @rdlabo/workers-mysql
```

`mysql2`作为直接依赖被包含在内。在使用 `/drizzle` 或 `/testing` 时，请添加 `drizzle-orm`。

```bash
npm install drizzle-orm
```

将 Drizzle 作为同级组件，可以为应用及其模式提供一种统一身份。

公共连接类型使用 Node.js 声明。`@types/node@>=20.19.43` 是必需的依赖项（在部署到 Workers 时也是如此）。TypeScript 应用应直接添加此声明，以便其全局声明在严格的包布局中可见，包括 pnpm。

```sh
npm install -D @types/node@20
# 如果使用 pnpm：
pnpm add -D @types/node@20
```

请使用与您的工具相匹配的适用主要版本。仅通过自动同级安装可能无法将这些全局声明暴露给 pnpm 下的 TypeScript 编译器。

## 从实际查询开始

[运行您的第一个 MySQL 查询](https://docs.rdlabo.dev/projects/workers-mysql/docs/quickstart)：启动一个临时的本地数据库，执行一个参数化的 `SELECT` 查询，并确认结果。之后，该指南将展示一个用于现有 Hyperdrive 绑定的完整 Worker 处理程序。

## 选择入口点

| 导入                             | 职责                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| `@rdlabo/workers-mysql`            | Workers MySQL 与 Hyperdrive 运行时、重试机制、写入结果功能，以及 JST 线路辅助工具 |
| `@rdlabo/workers-mysql/drizzle`    | Drizzle 配置和 JST 列辅助函数                                    |
| `@rdlabo/workers-mysql/migrations` | Node.js 迁移及现有数据库的基线工具                               |
| `@rdlabo/workers-mysql/testing`    | 本地 MySQL/Drizzle 测试数据库与测试替身                                     |

## 快速入门

在每个 Worker 调用中创建数据库。在这个片段中，`env` 包含了应用的 Hyperdrive 绑定，而 `schema` 则是其自己的 Drizzle 模式：

```ts
import { createHyperdriveDatabase } from '@rdlabo/workers-mysql';
import { DRIZZLE_ORM_OPTIONS } from '@rdlabo/workers-mysql/drizzle';
import { drizzle } from 'drizzle-orm/mysql2';

const db = createHyperdriveDatabase({
  primaryHyperdrive: env.PRIMARY,
  replicaHyperdrive: env.REPLICA,
  createOrm: (connection) => drizzle(connection, { schema, ...DRIZZLE_ORM_OPTIONS }),
});
```

在 `nodejs_compat` 启用的情况下，该包的根目录是 Workers-runtime-safe 的，不会加载 Drizzle 或仅适用于 Node 的迁移代码。

固定的 `+09:00` 存储辅助功能是一个 MySQL 网络合约。它们不遵循 [`@rdlabo/workers-timezone`](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme) 中提供的 IANA 显示时区。

## 集成 Hono

Hono 请求容器在`@rdlabo/workers-hono-kit/mysql`中使用适配器：

```ts
import { createContainerRuntime } from '@rdlabo/workers-hono-kit/mysql';
```

该适配器可在 Hono 套件 `0.12.0` 中获得。请同时安装这两个包：

```sh
npm install @rdlabo/workers-mysql @rdlabo/workers-hono-kit
```

## 文档

- [运行时间](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime) — 请求生命周期、主副本读取以及重试机制的安全性。
- [Drizzle and dates](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle) — 模式所有权、可选的对等存储以及固定的-JST 存储。
- [Migrations 和测试](https://docs.rdlabo.dev/projects/workers-mysql/docs/tooling) — Node.js 工具以及破坏性测试辅助工具。
- [API](https://docs.rdlabo.dev/projects/workers-mysql/docs/api) — 按入口点公开的导出内容。
- [迁移](https://docs.rdlabo.dev/projects/workers-mysql/docs/migration) — 工具包兼容性导入。

这些指南描述了此版本。如需安装版本，请使用相应的发布标签。

## 从 workers-hono-kit 迁移

版本 `0.12.0` 改变了导入边界。其旧的 `/db` 和与 DB 相关的 `/testing` 导出文件仍然可用，作为保持兼容性的路径，并带有 `@deprecated` 提示；这些导出文件没有计划被移除。有关导入映射的详细信息，请参见 [迁移说明](https://docs.rdlabo.dev/projects/workers-mysql/docs/migration)。
