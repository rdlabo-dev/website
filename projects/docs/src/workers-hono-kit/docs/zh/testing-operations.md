---
title: "测试与运维"
sourceRevision: "39493fcf5bc68faf5f4d6309f9050b7749cf90ae34e620bb0d4381a0e61d689b"
---
# 测试与运维

测试辅助工具、队列批量处理、可操作的 CLI，以及 Hono Workers 应用的信任边界。

## 测试入口点

生产代码不会加载 `@rdlabo/workers-hono-kit/testing`。其中的数据库辅助函数是 `@rdlabo/workers-mysql/testing` 已弃用的兼容性导出；Firebase、HTTP、Stripe、KV 和 Queue 测试替身仍由 Hono Kit 提供。

| 辅助函数                                                          | 用途                                                                   |
| --------------------------------------------------------------- | --------------------------------------------------------------------- |
| `createTestDb()`                                                | 使用 Drizzle 迁移构建测试数据库。                       |
| `FakeFirebaseVerifier`                                          | 验证在内存中注册的 Firebase 令牌。                          |
| `createPoolDatabase()` / `createNoopDatabase()`                 | 为测试提供数据库实现。                           |
| `authHeaders()` / `registerFirebaseToken()` / `provisionUser()` | 准备需要身份验证的路由测试。                                    |
| `configurableFake()`                                            | 创建部分测试替身，使用未配置的成员时明确报错。 |
| `fakeKv()` / `fakeQueue()`                                      | 使用内存中的 Workers 绑定替身。                                  |
| Stripe 测试夹具工厂                                        | 创建带类型的事件、会话、订阅、价格和意图对象。    |

由于 `/testing` 静态重新导出了 DB 辅助函数，因此每个使用 `/testing` 的组件都必须安装 `@rdlabo/workers-mysql` 和 `drizzle-orm`，包括那些不使用 DB 辅助函数的组件。

## 队列

`sendInChunks()` 将队列中的消息发送限制在 Workers 子请求的限制范围内。`processBatch()` 按顺序处理消息批次，将并发子请求的数量限制在一个以内；明确标记为 `queueDisposition: 'discard'` 的错误会被确认，而其他故障则会进行重试。`createQueueErrorHandler()` 增加了日志记录和可选的最终尝试报告功能。

## 运维 CLI

Hono Kit 发布的命令可用于同步开发用 AWS 凭据、检查子请求扇出、检查实时功能的构建产物，以及查询 Durable Object 指标。数据库基线由 `workers-mysql-db-baseline` 管理，兼容期内原有的 `workers-hono-kit-db-baseline` 命令会委派给它。更改基础设施前请运行当前安装版本附带的 CLI。

## 信任边界

AWS、Firebase、AI Gateway、Stripe 以及数据库客户端均由消费应用进行配置。请勿将特定域的凭证、模式或授权策略放在共享工具中。仅使用 `createRolePolicy()` 用于与存储无关的角色和关系映射；应用仍拥有其自身的角色和权限。

## 下一步

有关导出表格，请参阅[测试 API](./api-testing.md)；有关命令详情，请参阅[CLI](./cli.md)；有关完整包图，请参阅[API](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/api)。
