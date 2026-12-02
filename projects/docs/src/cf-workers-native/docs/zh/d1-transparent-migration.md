---
title: "D1 透明迁移"
sourceRevision: "93a65f3c1256094521c9e0115aea10abd629dd04532ed5ee91e8001d239b18dd"
---
# 在 Capacitor 中运行使用 D1 的 Workers

可以使用现有的 Worker 组件及其对应的 HTTP 路由。构建集成模块会负责处理已部署的 Worker 节点的各项操作，并生成客户端请求；应用开发者无需再编写新的 REST API，也不需要替换原有的 D1 调用方式，更无需维护额外的路由机制。

## 设置

```ts
// vite.config.ts — 仅用于 Capacitor 构建
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";

export default {
  plugins: [workersCapacitorPlugin({ worker: "worker/src/index.ts" })],
};
```

该插件会从靠近“Worker”节点的 Wrangler JSON/JSONC/TOML 配置文件中读取`d1_databases`参数，或者从构建根目录中获取该参数。命名环境中的绑定名称也会被包含在内。不过，配置中的秘密信息和数据库 ID 不会被复制到生成的客户端代码中。`workerConfig`参数的路径应该是相对于构建根目录的。对于其他配置工具，需要设置`d1Bindings: ["DB"]`参数。esbuild 插件也接受相同的配置选项。

```ts
// 应用启动，业务 Worker 保持不变
import { workersCapacitor } from "cf-workers-native/capacitor";

const runtime = workersCapacitor({
  baseURL: "https://local.invalid/",
  remote: {
    origin: "https://existing-worker.example.com",
    // 可选：如果请求尚未包含 Authorization 请求头，
    // 可在此接入现有会话，无需另建登录系统。
    getToken: () => existingSession.getToken(),
  },
});
await runtime.ready;

// 原有的 URL 和 HTTP 接口约定保持不变。
const response = await fetch("/api/counters/alice");
```

已部署的 Worker 仍然保留其原有的认证、授权、输入验证功能，以及相关的业务操作功能和 D1 绑定功能。系统中不存在通用的 SQL 端点、查询 ID 端点、客户端 D1 实现方式、模式迁移接口，也不包含 Cloudflare 管理令牌等组件。服务器的部署则是一个独立的操作。

## 如何选择执行位置

默认的`execution: "network"`设置是让整个 Worker 进程都在远程进行运行。如果希望允许独立的 Hono 路由规则也能被发送到设备上，那么需要在构建插件中设置`execution`数组，例如：`execution: [{ method: "GET", path: "/" }]`。这样一来，该组件及其依赖项就可以被分发到设备上。以下分析适用于这种明确指定的情况。更多详细信息请参考[执行配置](cloudflare-bindings.md#choosing-execution)。

对于可以进行静态分析的 Hono 应用来说，编译器会遵循本地模块的导入与导出、辅助函数、挂载的路由、链式注册以及中间件等规则。编译器会生成一个符合相同 Hono 匹配规则的选择器。如果某个操作需要服务器来执行，那么整个请求会先被发送到现有的 Worker 模块中，**在本地应用的中间件或处理程序运行之前**。这一点也适用于那些存在交叉或重叠的路由情况。本地候选函数还必须满足[分发契约](cloudflare-bindings.md#what-can-move-to-the-device)的要求。纯函数并非一定是公开的：那些超出该契约规定的受保护的处理函数和依赖项，不会包含在生成的客户端代码中。

D1 绑定、服务器`env`变量、未知的依赖行为、动态属性访问方式，以及与服务器操作相关的可变状态，这些因素都使得服务器处理的负担变得更为复杂。当通过`workersCapacitor({ env })`传递`env`变量时，可以使用构建选项`localBindings: ["LABEL"]`来将其保持为本地变量。而 D1 绑定则无法被声明为本地变量。未知的高级初始化操作、内部路由处理、环境全局状态以及 cookie/头部状态等因素，都会使得整个 Worker 进程保留在服务器上进行处理。这种分析方式是出于保守考虑而做出的；实际上，处理的工作量可能远远超过人类能够安全处理的范围。

当分割操作无法保持请求的调度语义时，生成的客户端会**将所有请求直接转发给现有的工作进程**，而工作进程本身并不包含任何应用的实现代码。这包括常见的 Fetch 处理程序以及 Workers Express 等组件。系统会报告出错的原因，而无需用户重新编写工作进程的代码。这种模式要求每个被拦截的请求都能得到处理；不过，现有的应用在离线状态下仍然无法使用。在部分操作执行完成后，如果检测到 D1 错误，这种模式就不会被选中。

对于仅适用于 D1 环境的构建方式，这两种集成方式都会生成`workers-capacitor-d1.json`文件，其中包含了所选模式以及路由/中间件注册信息。这份报告只包含诊断性元数据，并非由应用开发者维护的第二个路由器配置。

## 代码移除与执行边界

编译器会在打包工具生成客户端源码映射前生成本地依赖图。被移除的处理程序及不再使用的辅助代码均不会出现在生成的源码或 `sourcesContent` 中。直接执行与 Dedicated Worker 执行使用同一张依赖图。另行向客户端导入原有 Worker 模块会绕过代码移除，因此会被拒绝。请勿手动将服务端源码、SQL／迁移文件或服务端源码映射复制到公开资源中，因为它们不在生成的模块图内。打包时请使用干净的输出目录。

两种执行模式的选择器和连接都在宿主中运行。会话回调保留在宿主中，不会通过结构化克隆传入 Dedicated Worker。即使远程源站与本地拦截 URL 重叠，请求也直接走现有的出站通道，不会递归调用本地 fetch。原生请求使用现有 TCP/TLS 传输及其管理的套接字作用域。浏览器请求保留 CORS，并缓冲上传体以支持 WebKit/HTTP/1。原生手动文档请求继续使用流式传输；Fetch 跟随重定向的模式会缓冲上传，以便同源 307/308 可以重放请求体。

路径、查询参数、方法、请求体以及响应状态都会被保留下来。如果提供了`getToken`方法，那么现有的授权头信息会被重复使用；否则，每次请求都会使用当前的令牌来代替原有的令牌信息。如果不存在令牌，那么就会移除那些已经失效的凭证信息。

在原生 Capacitor 上，服务器管理的现有 cookie 会话使用远程主机对应的操作系统 cookie 存储。宿主在重定向前处理 Set-Cookie，不会向渲染的文档公开 HttpOnly cookie。路径、过期与持久化 cookie 的登出语义保持一致。系统不会无条件转发本地文档的 cookie。依赖 cookie 的 Workers 应用完整地在已部署的 Worker 上执行，登录、个人资料和登出使用同一会话。用户通过现有登录页面登录，不会导入独立桌面浏览器的 cookie。将 `render: "/"` 和 `remote: { origin }` 配合使用即可渲染现有的 Worker 界面。

在已配置的远程源站内进行原生重定向时会保留 HTTP 语义：303 将 POST 改为 GET，307/308 保留方法和请求体，手动处理的文档重定向会重新映射到应用的逻辑源站。重定向次数有上限；在向其他源站发送凭据前会拒绝跨源重定向。外部 OAuth/SSO 流程需要显式集成外部浏览器，本实现不提供该集成。需要通过本地 `document.cookie` 读取远端非 HttpOnly cookie 的客户端脚本同样不受桥接支持。

在普通的浏览器中，远程请求会使用“`credentials: "include"`"这一参数。而部署好的 Worker 组件则必须允许在 CORS 响应中显示实际的应用源地址和认证信息。单纯使用通配式的 Access-Control-Allow-Origin 是不够的。浏览器的 cookie 隐私设置以及 SameSite 规则仍然适用。浏览器会隐藏那些需要手动跳转的链接地址，因此远程跳转时会显示“不支持该链接”的错误信息。因此，在 iOS/Android 平台上，必须手动处理文档的接受情况，而不是通过浏览器的 API 测试来推断出来。

出现 401 错误以及网络故障时，系统不会自动尝试重新连接或采用本地替代方案。中止操作会导致运行过程中的处理流程中断，而等待凭证验证或传输处理的任务也将被取消；在处理流程终止后，无法再发送令牌。使用 SQL 方式删除相关资源可以减少服务器实现细节的暴露；不过这种方法并不能替代服务器端的授权机制，也无法解决应用代码中硬编码的敏感信息问题。

## 共享传输层的安全性与上传限制

在现有 Worker 导航中，应用本地的 `Origin` 和 `Referer` 请求头会重新映射到远程源站。改写后的 Origin 本身不能证明用户意图可信。请保留应用原有的 CSRF 令牌检查，并限制 WebView 内容、导航和原生桥接权限。HttpOnly 能防止脚本读取 cookie，却无法阻止被入侵的脚本发出已认证请求。原生 cookie 传输不保证具备与浏览器相同的 SameSite 或 CSRF 防护。

浏览器上传与原生 Fetch 跟随重定向时的上传均使用缓冲，默认上限为 8 MiB。`remote.maxBufferedBodyBytes` 接受以字节为单位的非负安全整数。超过上限会取消请求体生产者，并在网络分派前拒绝请求；设为零则仅允许空请求体。原生手动重定向和遇重定向报错的模式仍使用流式传输。该值只限制传输层的缓冲，不限制应用总堆占用，也不限制调用方已经分配的请求体。分配大块上传数据前请施加应用层限制，较大对象应使用 R2 分片上传。

Hyperdrive 使用相同的传输方式；关于绑定设置以及额外的数据库边界信息，请参考[Hyperdrive 指南](hyperdrive-transparent-migration.md)。

## 验证

在根目录下执行`npm test`命令，可以执行编译/配置相关的测试，以及远程运行环境的测试。在完成根目录的构建并安装所有依赖项之后，再运行此命令即可。

```sh
cd demo
npm run test:d1-migration
```

该集成方案采用了未经修改的普通 Hono Worker 以及本地 Worker D1。它通过 Vite/esbuild、Chromium/WebKit 来实现公共程序的启动，同时支持选择性执行和全 Worker 模式执行。测试内容包括现有的读写操作、数据库状态、授权机制、无需重试的 401 状态码处理、HEAD 请求功能、无需网络连接的本地路由处理，以及从 JavaScript 代码中移除 SQL 辅助代码和映射数据等功能。该测试套件还涵盖了 Vite 开发环境的启动过程、原始代码的拒绝处理机制，以及文件编辑后的重新编译操作。该测试内容被包含在兼容性测试作业中。

可重复使用的原生验证方式需要使用新的 npm 包文件、独立的应用标识、本地 HTTPS 测试服务器，以及仅由模拟器/调试工具所信任的测试证书：

```sh
node demo/tests/experiments/d1/native-server.mjs
# 运行 npm run build 后，在另一个 shell 中执行：
node demo/tests/experiments/d1/native-prepare.mjs
node demo/tests/experiments/d1/native-run.mjs ios <simulator-uuid>
node demo/tests/experiments/d1/native-run.mjs android <emulator-serial>
```

测试数据库由各平台共享，请依次运行。Android 默认使用 Android Studio 的 Java 21，可通过 `D1_JAVA_HOME` 覆盖。`native-prepare.mjs --refresh` 会重新打包待测版本，并更新同一个隔离的使用方应用。报告、日志、包完整性与服务端数据库快照位于 `demo/artifacts/d1-native/`，浏览器报告和经过检查的包位于 `demo/artifacts/d1-integration/`。

对于需要显示 olan Cookie-session 接受条款的页面，请使用相同的脚本，并添加 `--ui` 参数。

```sh
node demo/tests/experiments/d1/native-server.mjs --ui
node demo/tests/experiments/d1/native-prepare.mjs --ui
node demo/tests/experiments/d1/native-run.mjs ios <simulator-uuid> --ui
node demo/tests/experiments/d1/native-run.mjs android <emulator-serial> --ui
```

独立的 UI 示例应用使用 `render: "/ui/account"` 和不含 Capacitor 导入的普通 Worker。测试专用 DOM 驱动器在渲染的 WebView 中填写输入框并触发真实表单和链接，不会用 API 调用替代导航。相同的 Worker 在 workerd 中运行。测试覆盖 CSS/JS 资源、登录、通过 POST/303/GET 完成一次 D1 写入、详情导航、进程重启后保留会话、退出以及再次重启后仍处于未认证状态。服务端 D1 快照、截图和报告保存在 `demo/artifacts/d1-native-ui/`。请依次运行各平台。`native-prepare.mjs --ui --refresh` 可从新的包压缩文件更新该应用。
