---
title: "运行时行为"
sourceRevision: "3d5fb004c7011cd527e3a2e1bce736421505572bfb659489f3ed289a083bb45d"
---
# 运行时行为

这里有两个独立的决策：关于云绑定调度，可以选择本地或远程执行请求；而`prefer`选项则倾向于使用本地 JavaScript 环境进行执行。本地专用的 Web Worker 会在设备上运行，而不是在 Cloudflare 服务器上运行。

## 仅使用 fetch 的集成方式

如果现有前端调用 Worker API，请在 [Capacitor 构建](build-setup.md)中配置 Worker，省略 `render`，并在挂载 UI 前完成初始化：

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";

const runtime = workersCapacitor({
  baseURL: "https://api.example.com/api/",
});
await runtime.ready;

const response = await fetch("/api/hello");
```

现有的用户界面仍然会执行常规的 Fetch 请求。对于符合要求的请求，会使用配置好的本地或远程 Worker 来处理；而超出边界范围的请求则继续遵循常规的 Fetch 行为。对于依赖云服务的路由路径，请参考[集成指南](integration.md)来配置相关绑定和远程源地址。

## 执行位置偏好

默认的 `prefer: "worker"` 在支持 Dedicated Web Worker 且初始 `env` 仅包含普通数据时会启动专用 Worker。如果 Worker 不可用、构造函数报告 SecurityError 或 NotSupportedError，或 `env` 包含方法、自定义原型或访问器（例如本地 KV 绑定），运行时会在处理请求前选择直接执行。`prefer: "direct"` 会加载直接执行的模块而不创建 Worker。直接执行始终是可选的基础模式，模块或应用出错并不表示该模式不可用。

等待 `runtime.ready` 后，查看 `runtime.execution`（`"worker"` 或 `"direct"`）即可获知选择结果。只有选中直接执行时才会动态导入相应代码。模式只选择一次：启动脚本或请求出错时会报告错误，不会改在另一环境中重试。这项机制无法自动检测所有不受支持的 Workers API，选定模式后修改 `env` 也不会触发重新选择。选择 Worker 时，仅接受基本类型、普通对象和数组（可含循环引用），不接受自定义的不可枚举属性或空原型。其他可被结构化克隆的类型目前同样会选择直接执行。

## 初始化与清理

安装时会同步拦截 fetch。Worker 模式下的请求会等待启动。在加载直接执行模块时，匹配的请求会被显式拒绝，以防顶层 await 死锁。请先等待 `runtime.ready` 再发送 UI 请求。运行时无法区分来自模块初始化的请求和并发的 UI 请求，所以直接加载期间两者均会被拒绝。`await runtime.ready` 可以在渲染 UI 前获知启动结果；`await workersCapacitor(...)` **不会**等待 Worker 启动。

仅支持一次安装操作；使用 `await runtime.dispose()` 可以恢复对资源的访问，终止专用 Worker，并在必要时进行异步清理操作。在终止操作过程中，所有未完成的本地调用或数据读取操作都会被暂停，同时后台跟踪功能也会被释放。

## 显式指定 Worker 源码

支持使用显式的直接处理程序导入方式，以及标准的`new Worker(new URL(...), { type: "module" })`构造函数。使用`prefer`选项时，需要同时提供插件配置，或者一个包含`createWorker`和`loadDirect`方法的显式源代码；仅依靠处理程序或构造函数是无法生成第二个实例的。

仍支持直接导入：`import worker from "./worker"` 提供带有 `fetch` 的对象，并在 UI 全局作用域中运行。此模式下 Hono 不需要构建插件，Workers Express 仍需要兼容性插件。只有当 `runtime.execution` 为 `"worker"` 时，Worker 子请求才不受 UI 拦截；回退至直接执行时两者共享 UI 全局环境。

如果 Worker 或其任何依赖会在模块求值期间调用 Workers 扩展（如 `Headers.getAll("set-cookie")` 或 `Request.cf`），请按[构建设置指南](build-setup.md)在 Vite/esbuild 插件中配置 `worker`。两种执行模式都会先安装运行时提供的 Web API，再加载该入口及其依赖。直接静态导入时，模块会在 `workersCapacitor()` 初始化这些 API 之前求值；只有初始化之后的调用才能使用已安装的实现。对于普通 JavaScript，如果必须在模块求值前完成初始化，请使用 [`loadDirect` 源码入口](build-setup.md#browser-es-modules-no-bundler)。

## URL 约定

### 如何选择本地执行的请求

这个适配器会解析请求的 URL，然后检查该 URL 的地址和路径。

1. 该 URL 必须匹配当前应用的**协议和主机**（包括端口号），或者与`baseURL`中配置的原始地址一致。
2. 该路径必须等于 `baseURL` 的路径范围，或者低于该范围。例如，`/api/`、`/api` 和 `/api/hello` 都是有效的路径，而 `/apiary` 则无效。

匹配操作通常会在本地 Worker 环境中进行执行。而通过云绑定构建集成功能，生成的选择器可以在本地执行之前，被发送到已部署的 Worker 实例中。适配器会将原始地址替换为`baseURL`形式的地址，同时保留路径和查询参数。不过，仅使用协议来决定执行方式是不够的：`capacitor://other-host/api/hello`这样的地址并不会与在`capacitor://localhost`上运行的应用产生匹配效果。

使用 Capacitor 默认设置时，`fetch("/api/hello")` 的请求路径如下（假定没有覆盖 `<base>`，并使用 `baseURL: "https://api.example.com/api/"`）：

| 平台 | 解析后的应用请求 URL          | 本地 Worker 收到的 URL    |
| -------- | --------------------------------- | ----------------------------------- |
| iOS      | `capacitor://localhost/api/hello` | `https://api.example.com/api/hello` |
| Android  | `https://localhost/api/hello`     | `https://api.example.com/api/hello` |

适配器使用运行中应用的 URL，所以自定义协议和主机名也按相同规则比较。如果没有生成远程执行边界，表中两行都是本地 JavaScript 调用，都不会向 `api.example.com` 发送 HTTP 请求。选择远程执行的请求使用 `remote.origin`，省略时默认使用 `baseURL` 的源。无需指定源也可提供 `getToken` 等远程选项。如果显式覆盖，必须提供有效的 HTTPS 源；验证失败时不会回退到默认值。

### 端点示例

假设 `baseURL: "https://api.example.com/api/"`，应用从 `https://localhost/` 提供（没有使用 `<base>` 改写基准 URL）：

| 传给 `fetch()` 的 URL             | 请求端点                           | 处理方     |
| ----------------------------------- | ------------------------------------------ | -------------- |
| `/api/hello?name=A`                 | `https://api.example.com/api/hello?name=A` | 本地 Worker   |
| `https://api.example.com/api/hello` | `https://api.example.com/api/hello`        | 本地 Worker   |
| `/api`                              | `https://api.example.com/api`              | 本地 Worker   |
| `/apiary`                           | `https://localhost/apiary`                 | 原始 fetch 调用 |
| `/outside.txt`                      | `https://localhost/outside.txt`            | 原始 fetch 调用 |
| `https://other.example/api/hello`   | `https://other.example/api/hello`          | 原始 fetch 调用 |

在本地执行的情况下，端点地址指的是 Worker 的 Fetch 处理器所接收到的 URL 地址；实际上并不会向该服务器发送任何 HTTP 请求。

`baseURL` 中的路径用于界定拦截范围，**不会附加**到请求路径中。相对路径首先基于 `document.baseURI`（包括 `<base href>`）解析，没有文档时则使用当前位置。属于该范围的同一应用 URL（包括 iOS 的 `capacitor://localhost`）会映射到基准源站。只有需要拦截同一应用的所有 fetch 请求时，才将基准 URL 设为根路径。本地返回 404、500 或抛出异常时，均不会改走网络重试。在 Fetch-only 模式下，此适配器不会拦截 UI 导航、XHR、图片或其他 WebView 的请求。使用 `render` 时，独立的[原生文档桥接层](native-rendering-api.md)负责支持的文档导航、表单和资源请求。

## 兼容性与限制

### 已验证的 API 行为

- 已覆盖：Hono 和 Workers Express 的 GET/POST/HEAD、查询参数与路由参数、JSON 请求体、中间件、404/500、并发请求、使用 Request 作为输入，以及逻辑 URL。
- 可选的`env`参数允许将调用者提供的值注入到获取处理器的第二个参数中。在隔离模式下，每个调用都会创建一个新的实例；无法传递函数或原生插件对象，且对象的身份也不会被保留。不会导入任何 Wrangler 的秘密值或云相关绑定对象；构建插件会读取绑定配置来决定是本地执行还是远程执行。`cloudflare:workers`这个名为`env`的参数实际上是一个部分适配器：在发送请求之前，隔离传输层会先更新整个域范围的代理配置，但直接执行时则不会更新该配置，模块初始化会在第一次请求之前完成。可以使用处理器的`env`参数来实现跨环境的访问；不过，该代理并不提供请求级别的隔离功能。
- `ctx.waitUntil()`可以跟踪 Promise 的状态，而不会延迟响应的处理过程；而`runtime.drain()`则会等待这些 Promise 的完成。如果出现错误，错误信息会被发送到可选的`onBackgroundError`函数（默认行为是将错误信息输出到控制台）。操作系统可能因为各种原因而暂停或终止应用，这时那些待处理的任务就会中断。
- 中止 fetch 会使调用方收到拒绝结果，并传递中止信号，但无法强制停止任意应用任务。本地调用不模拟 cookie、跟随重定向、填充 `Response.url`、凭据和缓存策略，也不执行 CORS 检查。

有关 Node 模块的不完整情况、Workers API 的限制、云服务以及原生传输方面的限制，请参考[兼容性和限制说明](compatibility.md)。[应用集成限制](compatibility.md#application-integration-limits)还包括了 iOS 平台上的 Better Auth 功能、密码密钥、外部浏览器的 OAuth 功能、 Void 路由机制、实时分析功能，以及模拟器检查与物理设备之间的区别。

### 框架与平台限制

- Workers 的 HTTP 请求／响应流以及原生 TCP 已纳入共享契约。文件服务、WebSocket、其他 Node 模块和异步上下文传播均需分别处理兼容性，现状见兼容性清单。此兼容层并非通用 Node 运行时。
- 不支持 `passThroughOnException`、WorkerEntrypoint/RPC 和 Service Worker 格式。仅兼容清单中明确列出的 Workers 专用 Request 字段；本地保留 `Request.cf`，不会自动填入 Cloudflare 网络元数据。在安装完成之前，Worker 不应在模块求值时请求自己的本地端点。
- CapacitorHttp 的获取功能尚未经过测试，因此在这个预览版本中建议将其禁用。该插件包含了原生 TCP/TLS 传输机制，以及文档渲染的相关源代码（适用于 iOS SPM 和 Android Gradle）。普通浏览器则可以使用浏览器自带的获取功能；而原生文档渲染则需要通过 Capacitor 来实现。

### 安全与网络边界

- 请将应用中所有的数据都视为可让用户阅读的格式。不要嵌入数据库凭据、服务令牌或其他服务器机密信息。
- 对于检测到的远程执行漏洞，相关代码会在客户端包中移除那些与服务器相关的实现部分，包括相关的 SQL 代码。不过，这并不是什么公开的扫描工具：在发布之前，请务必检查生成的构建报告以及打包好的资源文件。
- 在已部署的 Worker 上进行请求的认证与授权操作。`remote.getToken`可以提供现有的 bearer 凭证，而原生渲染功能则支持由服务器管理的 Cookie 会话机制；不过该库并未提供相关的认证系统。在`remote.origin`中配置的 URL 并不能有效保护端点安全。
- Worker 生成的 HTML 拥有应用调用 Capacitor 插件的权限。请仅渲染应用的受信任内容，不要使用此集成显示任意外部页面。

有关客户端/服务器边界以及迁移检查的详细信息，请参考[集成安全指南](integration.md)。

通过直接导入“Worker”模块，匹配的“Worker”子请求可以再次进入 UI 处理流程。在 Capacitor 中，出站的 HTTP(S)请求会使用封装好的原生传输方式进行处理，即使这些请求是从“Dedicated Worker”模块发送的也是如此。这种传输方式可以处理头部信息、重定向操作以及响应数据，而无需考虑浏览器的 CORS 限制。而在普通浏览器中，出站的请求则使用浏览器的 Fetch 机制进行传输，因此仍然会受到 CORS 和头部信息限制的约束。这两种执行模式都无法实现“workerd 隔离”功能。

### Worker 传输机制与资源生命周期

隔离的传输层通过按需拉取的 MessagePort 数据块流式传输上传内容和响应，上传数据按 64 KiB 拆分。上传处理程序无需等待 EOF，取消时会释放上传读取器。传输层保留 status、statusText 和 headers，支持取消响应体、收到响应头后中止请求，以及后台工作完成通知。无效、已使用或已锁定的响应以及状态为 0 的不透明响应或错误响应均会被拒绝。错误保留名称和消息，不保留对象身份或堆栈；自定义中止或取消原因不会传给 Worker。未读取的响应体会持续持有资源，直到被读取、取消或释放。`drain()` 跟踪后台工作，不跟踪响应体读取。

## 执行环境与异步上下文

原有 Worker 处理程序仍作为 Cloudflare 入口。仅在 Capacitor／浏览器构建中安装 Vite/esbuild 插件，其别名用于选择本地 API 实现；Cloudflare 构建继续使用原生的 `node:*` 和 `cloudflare:*`。`getExecutionEnvironment()`（也可从 `cf-workers-native/environment` 导入）可以区分 Cloudflare Workers、Capacitor 原生宿主、浏览器 Worker、浏览器和未知环境。浏览器的 Dedicated Worker 是独立于 Cloudflare Workers 的环境。如果在 Cloudflare Workers 中安装 Capacitor 运行时，它会在修改全局对象之前报错。

Capacitor 构建会转换异步函数和生成器，但保留模块顶层的 `await`，使 AsyncLocalStorage 作用域能够立即恢复，并让各 Promise 后续操作保留各自的存储。应用处理程序无需修改。由此构建流程以外的途径（例如 `eval`）创建的原生异步回调不能作为 ALS 作用域回调。Cloudflare 仍使用其原生异步上下文实现。

在 iOS 和 Android 平台上，文档的响应数据会逐步被获取。不过，原生方式的文档上传仍然会受到缓冲限制的影响：超过 8MiB 大小的文档上传会被拒绝；因此建议使用“仅获取数据”的运行时方式来进行上传。LocalStorage 的 KV 格式存储方式能够异步处理大容量的数据块，但存储 API 本身仍然会返回完整的编码后的记录。其同步存储/配额限制仍然适用。
