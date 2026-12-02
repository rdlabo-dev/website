---
title: "API"
sourceRevision: "4a34d16b06a8bbf30748b57cf908d6f0167c55c183257849dad0cbb9fbc35c6d"
---
`@rdlabo/workers-hono-kit` v0.13.1 以及独立的 MySQL 和 timezone 包的公共入口点映射。

#### `module` @rdlabo/workers-hono-kit

与 Workers 兼容的 Hono 以及基础设施辅助工具；无需依赖 MySQL 运行环境。

Root SocialAuth 的导出功能包括 `verifyGoogleIdentityToken`、`verifyAppleIdentityToken`、`hasFirebaseProviderIdentity` 和 `createAppleClientSecret`，此外还有 `AppleClientSecretConfig`、`APPLE_IDENTITY_ISSUER` 和 `GOOGLE_IDENTITY_ISSUERS`。身份令牌验证会在检查签名、发行者、受众和有效期后返回提供者主体。`hasFirebaseProviderIdentity` 仅检查已验证的 Firebase 负载，并不验证 Firebase JWT。有关应用拥有的登录/链接策略，请参阅 [Social auth](/docs/getting-started)。

`FirebaseVerifier` 提供了 `getUser`、`getUsers` 和 `getUserByEmail` 这些账户查询方法；`IdentityToolkit` 则提供了相应的 `lookup`、`lookupMany` 和 `lookupByEmail` 方法。`FirebaseUserRecord` 包含 `uid` 以及可选的 `email` 和 `disabled` 字段；被标记为禁用的账户会被返回以供应用评估。缺失的用户会返回 `null`，或者从批次中省略，而提供者出现故障时则会抛出异常。详情请参阅[HTTP 和认证](/docs/http-auth)。

#### `module` @rdlabo/workers-mysql

Workers 中使用 MySQL 和 Hyperdrive 的标准数据层。

#### `module` @rdlabo/workers-mysql/drizzle

可选的 Drizzle 配置和 JST 列。

#### `module` @rdlabo/workers-mysql/migrations

Node.js 迁移与现有数据库基线工具。

#### `module` @rdlabo/workers-mysql/testing

本地 MySQL/Drizzle 测试数据库与测试替身。

#### `module` @rdlabo/workers-timezone

标准 IANA 日历和日期时间转换。

#### `module` @rdlabo/workers-hono-kit/mysql

为 MySQL 包提供的 Hono 容器适配器。

#### `module` @rdlabo/workers-hono-kit/db

已弃用的 MySQL 包兼容性重新导出。

#### `module` @rdlabo/workers-hono-kit/business-time

已弃用的兼容性重新导出功能；需要 `@rdlabo/workers-timezone`。

#### `module` @rdlabo/workers-hono-kit/offline

与具体数据表无关的 REST／数据库方法转换器和副本传输工具。

#### `module` @rdlabo/workers-hono-kit/realtime

Durable Object WebSocket 与重试工具。

#### `module` @rdlabo/workers-hono-kit/testing

基于 Drizzle 的测试数据库、测试替身、夹具和绑定替身。

有关使用方法，请参阅[数据层](/docs/data-layer)、[实时与离线模式](/docs/realtime-offline)以及[测试与运营](/docs/testing-operations)。
