---
title: "快速入门"
sourceRevision: "8be3ec9d53ccfc01cd119064d7e4d732b1959f192b4fcdf92351ee72e5147d2c"
---
# @rdlabo/workers-hono-kit

Cloudflare Workers API 的共享 Hono 构建模块：弱 ETags、NestJS 风格的验证和错误体、Firebase 认证中间件、AWS 辅助功能、AI Gateway 连接、Stripe、KV、队列、实时以及离线合约。

[在本地尝试使用 Hono API](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/quickstart)：发送一个健康检查请求，检查其失效的 ETag，并查看缺失路由的 JSON 响应。首次练习不需要 Cloudflare 账户或开放端口。

## 安装

```sh
npm install @rdlabo/workers-hono-kit
```

该软件包采用 ESModule 格式，包含 TypeScript 声明，并需要 Node.js 20 或更高版本以支持工具使用。Stripe 直接包含在其中。npm 会安装所需的 Hono、验证、认证、AWS 以及 AI Gateway 相关组件；那些配置为不自动安装组件的包管理器需要手动添加这些组件。

```sh
npm install hono zod @hono/zod-validator jose aws4fetch ai-gateway-provider
```

其他可选的对等依赖和软件包保持独立：

| 能力              | 安装                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| AI SDK 模型封装   | `ai`                                                                                                               |
| MySQL 与 Hyperdrive    | [`@rdlabo/workers-mysql`](https://docs.rdlabo.dev/projects/workers-mysql/docs/readme) 以及可选的 `drizzle-orm` |
| IANA 时区工具 | [`@rdlabo/workers-timezone`](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme)                        |

从 `0.12.0` 起，`/testing` 保留静态的数据库兼容导出。因此每个使用 `/testing` 的项目都必须安装 `@rdlabo/workers-mysql` 和 `drizzle-orm`，即使只用到了 Firebase 或 KV 测试替身。

版本 `0.12.0` 将根级 MySQL 导出移到了独立包中，并整合到了 `/mysql` 适配器中。现有用户应在升级前参考[MySQL 迁移指南](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer)。

## 快速入门

下面是一个最小 Hono 应用，使用弱 ETag、共享错误响应体，以及 JSON 格式的 404 响应 `{ message: 'Cannot METHOD path', error: 'Not Found', statusCode: 404 }`：

```ts
import { Hono } from 'hono';
import { createAppErrorHandler, finalizeResponse, notFoundHandler } from '@rdlabo/workers-hono-kit';

const app = new Hono();

app.use('*', finalizeResponse());
app.onError(createAppErrorHandler());
app.notFound(notFoundHandler);

app.get('/health', (c) => c.json({ ok: true }));

export default app;
```

## 选择入口点

| 导入                                   | 职责                                                       |
| ---------------------------------------- | -------------------------------------------------------------------- |
| `@rdlabo/workers-hono-kit`               | HTTP、身份验证、Firebase、AWS、AI、Stripe、KV 和队列的基础工具      |
| `@rdlabo/workers-hono-kit/mysql`         | `@rdlabo/workers-mysql` 的 Hono 容器适配器                   |
| `@rdlabo/workers-hono-kit/offline`       | 离线副本的数据传输、游标、日志和兼容性约定   |
| `@rdlabo/workers-hono-kit/realtime`      | Durable Object WebSocket 与重试工具                           |
| `@rdlabo/workers-hono-kit/testing`       | 身份验证工具、测试替身、Stripe 夹具和兼容性测试导出项 |
| `@rdlabo/workers-hono-kit/db`            | `@rdlabo/workers-mysql` 的已弃用兼容路径            |
| `@rdlabo/workers-hono-kit/business-time` | `@rdlabo/workers-timezone` 的已弃用兼容路径         |

根入口点不会加载 MySQL、Drizzle 或仅基于 Node 的迁移模块。使用 MySQL 的消费者会安装独立的包，该包包含 `mysql2`；Hono 特有的配置则保留在 `/mysql` 适配器中。

### 已弃用的兼容导入路径

Kit 的 `/db`、`/business-time` 和 `/testing` 中与数据库相关的导出（`createTestDb`、连接池／空操作数据库替身以及共享的 `Database` 类型）均在符号上标有 `@deprecated`，指向 `@rdlabo/workers-mysql`／`@rdlabo/workers-timezone`。新代码优先使用这些包。兼容别名仍保留相同的运行时对象与签名，目前没有移除计划。本次迁移并未弃用 Kit 自身的辅助工具，例如 `reopenGuardedPaymentFailedSet`、`/mysql` 的 `createContainerRuntime`，以及 Firebase／身份验证／KV／Stripe 测试工具。

### 社交登录（Google / Apple）

Root 函数 `verifyGoogleIdentityToken`、`verifyAppleIdentityToken`、`hasFirebaseProviderIdentity` 和 `createAppleClientSecret` 可用于重复使用的 OIDC 主体验证、Firebase 身份匹配以及 Apple `client_secret` 签名。应用负责保留 HTTP 响应的所有权、数据持久化以及提供者令牌的交换或撤销功能。

`hasFirebaseProviderIdentity` 需要 **验证过的** Firebase ID 令牌。当某个端点需要通过该提供商进行登录时（用户已关联 **且** `firebase.sign_in_provider` 匹配），请传递 `requireSignInProvider: true`。对于链接/解除链接检查，或者同时接受通过其他提供商建立的会话的联合登录/链接端点，请将其设置为 `false`（默认值）。此策略属于应用。

```ts
import { hasFirebaseProviderIdentity, verifyGoogleIdentityToken } from '@rdlabo/workers-hono-kit';

// firebaseVerifier 是应用已配置的 FirebaseVerifier。
const verifiedFirebaseToken = await firebaseVerifier.verifyIdToken(firebaseIdToken);
const subject = await verifyGoogleIdentityToken(googleIdToken, GOOGLE_CLIENT_IDS);
// 登录：要求当前已通过 Google 登录
if (!hasFirebaseProviderIdentity(verifiedFirebaseToken, 'google.com', subject, true)) {
  return c.json({ error: 'Google identity mismatch' }, 401);
}
// 关联或解除关联：只需确认 subject 存在
// hasFirebaseProviderIdentity(verifiedFirebaseToken, 'google.com', subject)
```

## 文档

- [HTTP 与身份验证](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/http-auth)
- [数据层与 MySQL 迁移](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer)
- [实时与离线功能](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/realtime-offline)
- [测试与运维](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/testing-operations)
- [软件包与 API 参考](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/api)

<!-- rdlabo-docs-omit -->

**完整文档：** [https://docs.rdlabo.dev/projects/workers-hono-kit](https://docs.rdlabo.dev/projects/workers-hono-kit)

候选工件和发布控制已在[开发文档](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/development)中记录。

## 维护者

- [rdlabo](https://rdlabo.dev/)

## 许可证

[MIT](./LICENSE) © rdlabo-dev

<!-- /rdlabo-docs-omit -->
