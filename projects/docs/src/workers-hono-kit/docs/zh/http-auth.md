---
title: "HTTP 与身份验证"
sourceRevision: "cf585e3d9c0da2d81e5be748898922b3b7efd1e322683a5674f7aeb84b7f2d92"
---
# HTTP 与身份验证

验证、Firebase 认证、共享的 NestJS 风格错误体，以及 Hono Workers API 的响应最终化处理。

## 验证

`validate(target, schema, options?)` 将 Zod 模式适配到 Hono 格式，并返回一个类似 NestJS `ValidationPipe` 的 `400` 响应。可以使用 `createValidate({ sentry })` 来绑定可选的报告功能。

```ts
import { createValidate, zNumOptional } from '@rdlabo/workers-hono-kit';
import { z } from 'zod';

const validate = createValidate({ sentry });
const querySchema = z.object({ page: zNumOptional() });

app.get('/items', validate('query', querySchema), async (c) => {
  const query = c.req.valid('query');
  return c.json(await listItems(query.page));
});
```

## 身份验证

`createAuthMiddleware()` 会读取令牌头信息，验证 Firebase ID 令牌，可选地处理应用用户 ID，并将结果存储在 Hono 上下文中。如果需要缓存的远程 JWKS 验证，可以使用 `createRemoteFirebaseVerifier(projectId)`；如果需要在 Identity Toolkit 的 `getUser`、`getUsers`、`getUserByEmail` 和 `deleteUser` 操作中使用，则应使用 `createServiceAccountVerifier()`。

`getUser`、`getUsers`和`getUserByEmail`返回`FirebaseUserRecord`（`uid`，可选`email`和`disabled`）。该工具会返回被禁用的账户；调用者可以决定是否拒绝这些账户。账户创建时间不会获取。电子邮件查找会使用主电子邮件地址，并且与 UID 查找共享 OAuth 令牌缓存。缺失的用户会返回`null`（或从批次中省略），而提供商的 HTTP 失败也会抛出异常，包括之前在失败时返回空结果的 UID 查找。

通过稳定的 auth-failure 主体辅助工具，可以将身份保留、重新认证失败以及功能凭证失败区分开来。

## 错误处理与路由约定

- `createAppErrorHandler()` 组合了查询失败的分类、通用的 mysql2 分类，以及可选的报告功能。
- `createHttpErrorHandler()` 将 `HTTPException` 映射到共享的 JSON 错误体中。
- `notFoundHandler()` 返回状态码 404 及 `Cannot METHOD path`。
- `normalizeTrailingSlash()` 会删除末尾的斜杠，但不会重定向，同时保留请求体数据。
- `finalizeResponse()` 添加了弱 ETags，并处理了匹配的 `If-None-Match` 请求。

在 CORS 之后，在容器或数据库中间件之前调用 `createMaintenanceMiddleware()`，这样维护响应就不会初始化昂贵的基础设施。

## 延迟执行的工作与可观测性

`createWaitUntilDefer(ctx)` 通过 `waitUntil` 注册后台任务，并记录任务拒绝时的错误。`perfLog()` 将每个请求的应用延迟、机房（colo）、冷启动或热启动状态、路由及响应状态写入 Workers Logs，也可选择写入 Analytics Engine。

## 下一步

继续访问[数据层](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer)以获取 MySQL 和 Hyperdrive 的详细信息，或访问[API](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/api)以获取完整的导出列表。
