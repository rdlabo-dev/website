---
title: "在本地试用 Hono API"
sourceRevision: "32d3ddaf71df1261aaef128a951517a788cfd94192f3b872e50348e01b742182"
---
Hono API 具有一致的 HTTP 行为：对于缺失的路由，会返回带有弱 ETag 的健康响应以及可预测的 JSON 响应。无需打开端口或创建 Cloudflare 账户，即可看到这两种情况。

## 1. 创建一个小项目

本练习使用 Node.js 24 和 npm。命令用于固定文档中记录的软件包版本。npm 会安装所需的依赖库；而配置为省略依赖库的包管理器则必须遵循[安装要求](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/getting-started)。

```sh
mkdir hono-kit-demo
cd hono-kit-demo
npm init -y
npm pkg set type=module
npm install @rdlabo/workers-hono-kit@0.12.2 hono@4
npm install --save-dev tsx@4
```

## 2. 发送两个请求

将此文件保存为 `demo.ts`。`app.request()` 会在当前进程中测试 Hono 应用。

```ts
import { Hono } from 'hono';
import { createAppErrorHandler, finalizeResponse, notFoundHandler } from '@rdlabo/workers-hono-kit';

const app = new Hono();
app.use('*', finalizeResponse());
app.onError(createAppErrorHandler());
app.notFound(notFoundHandler);
app.get('/health', (c) => c.json({ ok: true }));

const healthy = await app.request('/health');
console.log(healthy.status, await healthy.text());
console.log('weak etag:', healthy.headers.get('etag')?.startsWith('W/'));

const missing = await app.request('/missing');
console.log(missing.status, await missing.text());
```

```sh
npx tsx demo.ts
```

预期输出（JSON 属性顺序不限）：

```text
200 {"ok":true}
weak etag: true
404 {"message":"Cannot GET /missing","error":"Not Found","statusCode":404}
```

您已经检查了该工具添加的 HTTP 行为。此练习不会配置 Workers 绑定、认证用户或测试已部署的服务。

## 3. 在应用中使用

保留中间件和路由注册，移除演示请求，将 `app` 导出作为你的 Worker 处理程序。继续实施[HTTP 和认证](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/http-auth)。仅在应用需要数据库时添加[MySQL 适配器](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer)。

现有的套件用户应在升级前查看[0.12 导入迁移指南](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer)。旧的 `/db` 和 `/business-time` 路径是兼容性导出功能；新的集成方案使用独立的包。

## 后续步骤

| 需求                                    | 建议入口                                                                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 共用的 Hono HTTP、身份验证或队列处理   | `@rdlabo/workers-hono-kit`                                                                     |
| 访问 MySQL，可搭配 Hono 使用          | [Workers MySQL](https://docs.rdlabo.dev/projects/workers-mysql/docs/quickstart)                |
| 时区转换与新代码的检查 | [Workers Timezone 与 ESLint](https://docs.rdlabo.dev/projects/workers-timezone/docs/quickstart) |
| 开发时的代码约定         | [ESLint Plugin Rules](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/quickstart)    |

该工具包提供了可重复使用的基础设施。您的路由、域名规则、凭据和数据库模式都保留在您的应用中。首先采用一个辅助工具即可；您不需要采用每一个入口点。
