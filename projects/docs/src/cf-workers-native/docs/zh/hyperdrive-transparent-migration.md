---
title: "Hyperdrive 透明迁移"
sourceRevision: "3bd74381f2f8b48f2d4bc20323a0d3d3bde1d0ff6399f26e302eb6c9271578ca"
---
# 在 Capacitor 中运行使用 Hyperdrive 的 Workers

复用现有的 Worker、路由配置、数据库驱动程序以及 SQL 语句。Capacitor 框架会生成 HTTP 请求，将这些请求发送到已部署的 Worker 中，以执行相应的服务器操作。

```text
Capacitor: POST /api/orders
  → HTTPS https://existing-worker.example/api/orders
  → existing Worker authentication, authorization and validation
  → existing database driver → Hyperdrive → PostgreSQL or MySQL
  → existing HTTP response → Capacitor
```

客户端发送的是现有的 HTTP 请求，而不是 SQL 请求或任何数据库协议相关的请求。Hyperdrive 的绑定信息、认证凭证、资源池管理以及缓存功能都保留在 Cloudflare 平台上。该工具并不模拟 Hyperdrive 的功能，也不会将移动设备连接到原始数据库、创建通用的 SQL 端点或部署服务器。

## 设置

保持现有的 Wrangler 配置不变，包括所有使用`hyperdrive`功能的设置（包括指定的环境名称）。Vite/esbuild 插件仅会读取这些绑定名称；而 ID 和`localConnectionString`值则不会被复制到客户端中。

```ts
// Capacitor 的 vite.config.ts
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";
export default {
  plugins: [workersCapacitorPlugin({ worker: "worker/src/index.ts" })],
};
```

将使用位于“Worker”条目附近的最近的 Wrangler JSON、JSONC 或 TOML 配置文件。如果需要选择其他文件，可以使用`workerConfig`（相对于构建根目录的位置）。对于其他配置工具，需要指定`hyperdriveBindings: ["HYPERDRIVE"]`。显式的`d1Bindings`和`hyperdriveBindings`只会覆盖相应类型的发现机制。D1 和 Hyperdrive 可以同时使用。如果指定一个空列表，则会禁用该类型的发现机制；但不要让这种禁用模式应用于 Worker 实际使用的服务器绑定配置。

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";
const runtime = workersCapacitor({
  baseURL: "https://local.invalid/",
  remote: {
    origin: "https://existing-worker.example",
    // 可选：使用应用现有的用户会话。
    getToken: () => existingSession.getToken(),
  },
});
await runtime.ready;
const response = await fetch("/api/orders", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ productId: "example", quantity: 1 }),
});
```

已部署的 Worker 仍然需要使用常规的 Hyperdrive 配置、支持的相关驱动程序以及兼容标志。有关详细信息，请参阅 Cloudflare 提供的[MySQL](https://developers.cloudflare.com/hyperdrive/examples/connect-to-mysql/)和[PostgreSQL](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/)使用指南。现有的 ORM 代码也遵循相同的限制条件；不过这并不适用于所有 ORM 或驱动程序的版本。

## 执行方式与代码移除

默认的`execution: "network"`设置是让整个 Worker 进程都在远程进行运行。如果希望允许独立的 Hono 路由规则也能被发送到设备上，那么需要在构建插件中设置`execution`数组，例如：`execution: [{ method: "GET", path: "/" }]`。这样一来，该组件及其依赖项就可以被分发到设备上。以下分析适用于这种明确指定的情况。更多详细信息请参考[执行配置](cloudflare-bindings.md#choosing-execution)。

那些能够进行静态分析的 Hono 路由方式，只要满足[分配规则](cloudflare-bindings.md#what-can-move-to-the-device)，就可以在本地运行。当某个操作需要使用 Hyperdrive 时，整个请求会被发送到现有的 Worker，而不会在本地应用中间件执行之前就进行任何处理。导入的辅助工具和服务器驱动程序会在生成客户端 JavaScript 和源映射之前被移除其相关处理程序。直接执行模式与 Dedicated Worker 模式使用的是相同的生成边界。

顶级连接池、共享的可变状态、Cookie 依赖项、未知的初始化过程或不确定的路由设置等情况，都可能导致整个 Worker 需要保持远程状态。一般的获取处理程序会使用全 Worker 代理方式来处理任务。构建工具会提示相关的决策，并生成包含模式、原因以及路由注册信息的`workers-capacitor-server.json`文件。仅支持 D1 版本的构建工具会保留`workers-capacitor-d1.json`文件，以实现兼容性。Hyperdrive 绑定无法在`localBindings`中声明。

事务处理与连接清理操作仍由现有的服务器处理程序负责完成。对于 401 错误或网络故障情况，系统不会自动重试或采用替代方案。即使发生了失败响应，也仍然可以执行已提交的操作；那些需要确保用户能够安全重试的应用，必须自行实现相应的服务器端幂等性策略。对于全 Worker 式委托机制来说，每个被拦截的请求都需要保持连通性。

## 安全边界

- `remote.origin` 必须是 HTTPS 源站，不能含有凭据、路径、查询字符串或片段。重定向必须留在该源站内，外部 OAuth/SSO 流程需要单独集成。
- 服务器必须验证用户身份，并为每项资源单独检查访问权限。客户端路由和移除 SQL 不能代替授权。请在 Worker 中保留参数绑定、输入验证与适当的数据库权限。
- 请使用限定到用户的凭据。切勿将数据库凭据或 Cloudflare 管理令牌放在客户端 `env`、令牌回调、日志或公开资源中。生成代码的移除机制不会扫描手动复制的公开文件，也无法检测其他本地代码中任意硬编码的密钥。
- 原生 cookie 会话使用远程主机对应的 cookie 存储。宿主处理 `Set-Cookie` 后会从页面响应中移除该头部。HttpOnly 能阻止脚本读取 cookie，却无法阻止被入侵的脚本发出已认证请求。
- 为使现有 Worker 导航正常工作，适配器将应用本地的 `Origin`／`Referer` 映射到远程源站。因此，服务器不能仅凭改写后的 Origin 判断用户意图可信。保留已有的 CSRF 令牌检查，限制 WebView 内容、导航及原生桥接权限，并在实际应用中评估 XSS 和 CSRF。原生传输层不保证与浏览器相同的 SameSite／CSRF 防护。
- 普通浏览器仍要求正确设置允许凭据的 CORS，并遵守浏览器的 cookie 策略。不支持在浏览器中手动处理远程重定向。
- 浏览器上传以及原生 Fetch 跟随重定向时的上传都使用缓冲。共享传输层默认上限为 8 MiB，可以通过 `remote.maxBufferedBodyBytes` 配置。请求体超出上限时会在分派前被拒绝。原生手动重定向和遇到重定向即报错的模式支持流式传输。这一上限不能限制整个应用的内存，在分配大型请求体之前还需检查应用自身的限制。

关于共享运输机制以及 Cookie 的行为规范，详细内容请参考[D1 指南](d1-transparent-migration.md)。Hyperdrive 系统增加了在构建过程中对绑定的识别功能；它并不提供单独的认证机制或网络传输方式。

## 验证

`npm test`功能涵盖了 JSON/JSONC/TOML 格式的配置文件处理、命名环境变量的识别、混合使用 D1 和 Hyperdrive 配置方式、对本地绑定配置的拒绝处理、嵌套配置项的查找机制、以及移除与驱动程序/辅助工具/SQL 相关的代码，同时支持在顶级配置中采用备用方案。

对于浏览器端的集成，需要构建相关软件包，安装必要的依赖项，并提供一个**专用的、可临时使用的 MySQL 测试数据库**。该工具会创建名为`private_counters`的数据库，并重置其中的`alice`和`bob`两条记录；切勿让该数据库指向应用的数据。然后即可运行相关程序。

```sh
npm run build
cd demo
HYPERDRIVE_TEST_MYSQL_URL='mysql://root:hyperdrive-test-only@127.0.0.1:3306/hyperdrive_test' npm run test:hyperdrive-migration
```

同一个未经修改的测试 Worker 在 workerd 上运行，使用本地 Hyperdrive 绑定和 mysql2 连接真实 MySQL。测试工具拦截浏览器 HTTPS 请求并将其分派给这个本地 Worker。覆盖 Vite/esbuild、Chromium/WebKit、直接／Dedicated Worker 执行、选择性／整个 Worker 委派、Vite 开发重建、授权、每个请求只更新一次数据库、HEAD、离线本地路由，以及客户端 JavaScript 和源码映射中没有 SQL、驱动或配置标记。报告写入 `demo/artifacts/hyperdrive-integration/`。CI 提供独立的 MySQL 服务。

这些检查验证本地 Hyperdrive 绑定和数据库行为，不涉及生产环境的 Hyperdrive 连接池、缓存或真机 HTTPS。针对 PostgreSQL／ORM 导入，仅测试编译阶段的代码移除，未运行真实 PostgreSQL 查询。此前的 D1 原生验收覆盖共享传输层，不能视为 Hyperdrive 原生验收结果。此次验证不包含服务端部署、生产凭据或真机。
