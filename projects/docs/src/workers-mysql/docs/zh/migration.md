---
title: "迁移"
sourceRevision: "b0800c499ebb62ac033c7ee304692ea9d1a0984559726c5b0c1c68423f14c3c3"
---
# 迁移

数据库工具是独立于 `0.12.0` 版本的套件。可以直接安装 `@rdlabo/workers-mysql`；如果使用的是 Hono 集成，则保留 `@rdlabo/workers-hono-kit`。`mysql2` 已包含在内，而 `drizzle-orm` 仍然是 `/drizzle` 和 `/testing` 的可选组件。使用 TypeScript 的开发者需要参考[README](https://docs.rdlabo.dev/projects/workers-mysql/docs/readme)中的 Node 相关声明。

| 原导入路径                        | 新导入路径                         |
| -------------------------------------- | ---------------------------------- |
| Kit 根入口的 `createContainerRuntime`      | `@rdlabo/workers-hono-kit/mysql`   |
| Kit 根入口的 `retryWhenDeadlock`           | `@rdlabo/workers-mysql`            |
| Kit `/db` 的运行时与 JST 传输工具 | `@rdlabo/workers-mysql`            |
| Kit `/db` 的列和配置工具 | `@rdlabo/workers-mysql/drizzle`    |
| Kit `/db` 的基线工具             | `@rdlabo/workers-mysql/migrations` |
| Kit `/testing` 的数据库工具        | `@rdlabo/workers-mysql/testing`    |

旧的 `/db` 及 `/testing` 中的数据库相关路径会作为兼容性重新导出继续维护，均带有 `@deprecated` 提示，目前没有移除计划。新 Worker 代码不应导入旧的聚合入口 `/db`；应使用专用运行时入口，以免仅供 Node 使用的迁移代码被打包进 Worker。更新配置时，将 `honoDrizzleConfig` 改名为 `workersDrizzleConfig`。

此数据库包不需要依赖 No Hono。固定的 JST 存储合同也与可配置的商业时区分离；详见 [Drizzle 和日期](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle)。
