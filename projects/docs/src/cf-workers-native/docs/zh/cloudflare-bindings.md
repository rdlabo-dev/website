---
title: "Cloudflare 绑定"
sourceRevision: "d2281b85316376b091f522dc4555cec2c9a9be37939842b2f06daac4bb56a696"
---
# 在 Capacitor 中使用 Cloudflare 绑定

这里分派的是 HTTP 请求，不在客户端实现 Cloudflare 服务。构建工具检测云依赖，并在**本地应用处理程序运行之前**将原始请求发送给现有的远程 Worker。该 Worker 使用自己的绑定、凭据、RPC、存储和生命周期。不会生成通用公开绑定代理或包含凭据的客户端包，也不会自动重试或提供离线队列。

## 远程服务

除了 D1、Hyperdrive、R2、Service Bindings 以及 Queue 生产者之外，Vite 和 esbuild 插件还能识别这些 Wrangler 声明。

| 服务                                          | 包含绑定名称的配置               |
| ------------------------------------------------ | ------------------------------------------------------- |
| Durable Objects（包括 Container 命名空间） | `durable_objects.bindings[].name`                       |
| Workers AI                                       | `ai.binding`                                            |
| Vectorize                                        | `vectorize[].binding`                                   |
| AI Search                                        | `ai_search[].binding`, `ai_search_namespaces[].binding` |
| Workflows                                        | `workflows[].binding`                                   |
| Analytics SQL                                    | `analytics.binding`                                     |
| Analytics Engine                                 | `analytics_engine_datasets[].binding`                   |
| Browser Run                                      | `browser.binding`                                       |
| Images                                           | `images.binding`                                        |
| Stream / Media Transformations                   | `stream.binding`, `media.binding`                       |
| Rate Limiting                                    | `ratelimits[].name`                                     |
| mTLS                                             | `mtls_certificates[].binding`                           |
| Secrets Store                                    | `secrets_store_secrets[].binding`                       |
| 电子邮件发送                                    | `send_email[].name`                                     |
| Workers for Platforms                            | `dispatch_namespaces[].binding`                         |

支持 JSON、JSONC、TOML 等多种格式的数据交换方式。与现有的服务绑定方式类似，所有环境中的资源名称都会被谨慎地考虑进来；实际执行的资源则取决于部署在云端的 Worker 所处的环境。Wrangler 的`remote: false`开发模式并不会使云服务在 Capacitor 中被视为本地资源。资源 ID、模型/索引名称、证书以及秘密值都不会从 Wrangler 复制到客户端中。

```ts
workersCapacitorPlugin({
  worker: "src/worker.ts",
  workerConfig: "wrangler.jsonc", // 可自动发现时可省略
  remoteBindings: ["PAYMENT_SECRET", "FUTURE_SERVICE"],
});
```

`remoteBindings` 目录包含了仅适用于服务器的名称，其中包括那些并未出现在 Wrangler 列表中的普通密钥信息，以及由其他工具所配置的绑定信息。不过，它并不会替代对已知服务的发现功能。某个名称不能同时出现在 `localBindings` 目录中。请将 `baseURL` 设置为已部署的 HTTPS Worker URL；而 `remote.origin` 则主要用于覆盖该服务的原始来源地址。切勿通过客户端运行时的 `env` 变量或 Bundler 来注入服务器密钥信息。

那些包含`binding`属性的未知配置对象，或者那些使用`name`字段进行嵌套的`bindings`条目（例如`unsafe.bindings`），如果它们的名称没有在`remoteBindings`列表中明确列出，那么这些配置在构建过程中将会被忽略。这是一种结构性的检测方式，并不是对 Wrangler 架构的完全验证：那些在仪表板中配置的各种自定义声明格式和秘密信息，仍然需要明确列出它们的名称。而`vars`和`define`的值则不会被解释为绑定声明，也不会被复制到环境变量中。

请求使用任意远程绑定时，整个请求都在远端执行，即使同一处理程序还读取配置为本地的 KV 也是如此。整个请求均使用云端实例。保守地回退到远程执行整个 Worker，可以保留共享状态、其他导出、中间件和错误处理。请查看生成的 `workers-capacitor-server.json` 报告。

### 选择执行方式

Vite 和 esbuild 插件接受两种 `execution` 配置：整个 Worker 的执行模式（`"network"` 或 `"local"`），或路由权限数组。请在构建插件中设置，无需传给运行时的 `workersCapacitor()` 调用。

| 形式                                        | 行为                                                                                                                                                        |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `execution: "network"`（默认设置）            | 在已部署的服务器上执行整个 Worker，其实现会从客户端 Worker 的依赖图中排除。                                                  |
| `execution: [{ method: "GET", path: "/" }]` | 允许选择的部分路由实现继续运行，同时保留那些需要依赖其他资源的实现。至于那些由服务器处理、且边界不明确的请求，仍然保持远程处理的方式。 |
| `execution: "local"`                        | 允许分发整个“Worker”模块及其所有依赖模块。适用于独立的应用；无需进行路由分割分析或自动的远程 fallback 处理。  |

从现有的 Worker 入口开始，并将已部署的 HTTPS URL 设为 `baseURL`。将应用接入 Capacitor 无需预先划分路由；即使 Worker 在远端运行，公开的客户端资源仍可在本地打包。跑通应用后，若需要本地执行，再显式选择可分发的路由。`/api/` 之类的 REST API 前缀无法证明其他路由不含私有数据。

对于可将全部源代码分发到设备的独立 Worker：

```ts
workersCapacitorPlugin({
  worker: "src/worker.ts",
  execution: "local",
});
```

这种形式可以在没有 Hono 路由分析的情况下正常工作。它不会接受那些仅针对服务器配置的绑定方式，也不会考虑相关的生命周期要求。此外，它不会模拟 D1 或 Firebase Admin 的功能，也不会检查所有未声明的凭证，也无法确保运行时的一致性。

### 选择本地路由

对于已经存在的 Hono 应用，可以使用数组来只允许使用某些特定的路线路径。

```ts
workersCapacitorPlugin({
  worker: "src/worker.ts",
  execution: [
    { method: "GET", path: "/" },
    { method: "*", path: "/app/*" },
  ],
});
```

选择过程是在构建过程中根据 Hono 注册信息来进行的，而不是基于传入的 URL。这个示例允许这些实现方式以及它们所依赖的组件保持不变。

| 已有的注册项               | 是否选中                                    |
| ----------------------------------- | -------------------------------------------- |
| `app.get("/", handler)`             | 是                                          |
| `app.get("/app", handler)`          | 是，与 Hono 一致                              |
| `app.get("/app/home", handler)`     | 是                                          |
| `app.post("/app/notes", handler)`   | 是                                          |
| `app.get("/app/news/:id", handler)` | 是，Hono 会匹配实际参数值 |
| `app.get("/application", handler)`  | 否                                           |
| `app.get("/api/news", handler)`     | 否                                           |

权限并不能保证路径的本地执行。如果检测到服务器上的依赖关系、共享状态，或者存在重复的服务器处理程序或中间件，那么选定的路径将仍然需要以远程方式执行。此外，未知或未选中的请求同样需要以远程方式处理。因此，即使所有当前注册的路径都被选中，数组形式的路径执行仍然需要一个远程目标地址（可以通过`remote.origin`或`baseURL`来指定）。如果数组为空，则无法处理任何路径。

请检查生成的`workers-capacitor-server.json`文件中的`remote`和`reason`字段（对于仅适用于 D1 版本的构建，则检查`workers-capacitor-d1.json`文件）。如果选择出的 Worker 数量不为零，但不存在本地请求处理程序，则会触发警告。如果所选的 Worker 无法与 Hono 图中支持的注册项匹配，则构建将失败；如果使用的 Worker 图不受支持，系统将回退到使用远程 Worker 的方式，并会显示具体原因。

该设置并不会生成任何路由信息。除非有一个已注册的、被允许的 Hono 注册信息与之匹配，否则 `/app/missing` 这个路径仍然会被视为远程路径。而像 `app.get("/app/*", handler)` 这样的自定义路由则仍然遵循 Hono 的路由规则。

#### 路径与请求方法的写法

- 精确指定已注册的路径，例如 `"/about"`、`"/posts/:id"` 或 `"/posts/:id{[0-9]+}"`，即可为相应的注册项授权。URL 匹配由 Hono 负责。
- 字面前缀末尾可使用通配符，例如 `"/app/*"` 允许 `/app` 本身及注册在 `/app/` 下的路径，但不包括 `/application` 或 `/app-private`。也支持 `/v1.0/*` 和 `/@me/*` 这样的静态前缀。
- `"*"` 和 `"/*"` 会选中所有受支持的注册路径。
- JavaScript 的 `RegExp`（例如 `{ method: "GET", path: /^\/pages\// }`）匹配注册项的文本。可按需用 `^` 和 `$` 锚定匹配位置。每次匹配均从索引 0 开始，包括使用 `g` 或 `y` 的表达式；传入的表达式不会被修改。
- 大写 HTTP 方法选择对应方法的注册项。`method: "*"` 包含所有受支持的直接 HTTP 方法注册项和 `app.all()`，但不会单独授予中间件权限。Hono 保留原有请求语义，包括在适用时通过 GET 处理 HEAD 请求。

模式也允许分发未来构建中新增的匹配路由。`"*"` 方法会包含以后在这些路径注册的 POST 和 DELETE 操作。如果不打算扩大分发权限，应使用范围更窄的模式。

Hono 支持选择在导出路由器上直接注册的路由。OpenNext 使用单独的[生成构建配置](opennext.md#route-execution)，仅支持静态 GET 并有版本限制。授权时不会解析挂载的路由（`app.route()`）、`basePath` 或 `on()`。构建不会推断任意 Hono 模式之间的包含关系：授权 `"/posts/:id"` 不会授权单独注册的 `"/posts/:slug"` 或 `"/posts/123"`。请复制已注册的模式，或使用字面前缀通配符。

#### 整个 Worker 模式与选中所有路由的区别

`execution: [{ method: "*", path: "*" }]` 仍会分析并拆分路由，需要远程连接，并保留检测到的服务端边界。`execution: "local"` 不进行此分析，允许将整个 Worker 分发到设备独立运行。不要仅为跳过路由选择错误而改用 `"local"`，它会授予分发整个应用实现的权限。

#### TypeScript 配置

两个工具入口导出相同的类型：

```ts
import type { WorkerExecution } from "cf-workers-native/tooling/vite";

const execution = [
  { method: "GET", path: "/" },
  { method: "*", path: "/app/*" },
] as const satisfies WorkerExecution;
```

### 可以移至设备上运行的内容

该设备的所有者可以阅读并修改随程序一起提供的代码、源代码映射以及固定数据。而“数组执行”功能则意味着可以分发选定的实现方式以及这些实现所依赖的组件，但这并不属于身份验证或秘密扫描的范畴。一个能够读取`settings.title`的处理器可以保留`settings`中的私有数据。硬编码的令牌检查则可以将令牌以及被保护的数据一起分发。建议将这些实现保存在服务器上，而不是授予用户相应的权限。HTTP 方法、代码的纯净度、HTML 输出格式、`ssr: false`参数以及预渲染技术都无法证明这些代码适合进行分发。

服务器绑定、未解决的执行依赖关系、共享的可变状态以及不确定的路由设置，都使得远程操作变得更加复杂。只有当某个路由路径是无条件可执行的`await next()`时，中间件才会被应用到该路径上；否则，其他中间件仍然会被保持为远程状态，与重叠的处理器一起被处理。自定义的错误处理或资源未找到的处理方式，也会使得请求的执行过程保持远程状态。在创建客户端源代码映射之前，系统会移除所有远程实现的组件以及那些需要独占依赖关系的组件。

请不要将任何秘密信息存储在客户端`env`中、bundler 定义的结构中、`workerFiles`或公共资产中。这些文件属于不计入 Worker 路由范围的资源。单独打包的客户端资产同样不需要经过 Worker 的路由处理，且必须属于公共资源。不过，远程操作仍然需要服务器端进行身份验证和授权处理；没有任何执行形式能够替代这些流程。在网络模式下，KV 和 ASSETS 默认采用远程传输方式。其他执行形式则需要在适用的情况下明确指定绑定策略。对于不支持的 Worker 形态，在使用路由选择功能时，将采用网络传输方式进行处理。OpenNext 提供了[有限的生成构建集成功能](opennext.md#route-execution)；而 Void 以及其他不受支持的框架形态则仍然采用远程传输方式进行处理。

此分派路径支持在原有 HTTP 处理程序中对 Durable Object 发起 HTTP 和 RPC 调用。**该传输层不支持 WebSocket／HTTP 协议升级**，尝试升级时会显式拒绝。使用 WebSocket 时请单独连接到已部署的 Worker；此版本不会自动路由 WebSocket。

配置 Cron 处理程序、Queue 消费者或在 `exports` 中声明 Durable Objects 或 Workflows 后，整个 Worker（包括 HTTP 处理程序）都会留在远端。客户端不模拟计划事件、闹钟、Workflow 步骤或队列消费。没有可识别配置声明的 Email 处理程序和其他服务器事件不会仅因其用途而被自动检测。

## 远程 ASSETS 绑定

在 Wrangler 声明了`assets`部分的情况下，进行路由选择操作时，必须设置`assetsExecution: "remote"`。默认情况下，网络模式会采用此设置。所有与 ASSETS 相关的处理工作仍由部署好的 Worker 负责，包括 HTML 处理、SPA/404 页面路由、控制文件处理、范围/条件式请求处理以及缓存管理等功能。客户端无需实现这些 API 功能。

```ts
workersCapacitorPlugin({ worker: "src/worker.ts", assetsExecution: "remote" });
```

基于资产或模式的路由机制（以及无需绑定名称的声明方式），可以确保 Worker 的调度保持远程状态，从而保持部署后的路由顺序不变。当设置`run_worker_first: true`并且指定了绑定名称时，系统会优先选择那些经过严格筛选的、独立的路由路径；而所有使用`env.ASSETS`处理器的任务则会被远程执行。资产目录中的内容不会自动复制到 Capacitor 中。

**此变更未实现或导出本地 ASSETS。** 今后的本地实现必须满足完整的 ASSETS 约定，包括 HTML 处理、控制文件、条件请求与范围请求的行为，以及 workerd 和原生平台行为的一致性。`assetsExecution: "local"` 会显式失败。打包的文档资源使用独立机制：Vite 的 `publicDir`（或在 esbuild 构建前复制的文件）会注册可绕过 Worker 分派的精确本地路径。仅对无需服务端中间件、授权或 Cloudflare 响应头／控制文件处理的公开文件使用此功能。[OpenNext](opennext.md#bundle-client-assets-alongside-remote-pages) 和 [Void](void.md) 示例均将客户端脚本打包，但会将服务端处理程序留在远端。

## 验证范围与限制

“Application-worker”基线版本为 Miniflare `5.20261012.0-beta`版本，兼容日期为`2026-10-01`，并未包含任何额外的应用兼容标志。该组件实际上是一种基于构建生成的 HTTP 调度机制，而非对云端绑定 API 的本地模拟实现。

- `npm test`：检查绑定发现、策略错误、未知绑定诊断、服务端代码排除、远程路由优先级和升级请求拒绝。分发测试会检查压缩后的 JavaScript 与源码映射，覆盖受保护的 HTML/JSON、混合公开与私有的配置、辅助函数分支、被忽略的值以及已挂载和重叠的路由。
- 在 `demo` 中运行 `npm run test:d1-migration`：检查 workerd 与浏览器间的请求分派，并验证 Vite/esbuild 构建会保留独立的公开渲染，同时从每个输出资源中排除受保护数据。受保护的测试夹具还会验证 Hono 的原有行为：未通过身份验证的请求返回 401，已通过身份验证的请求获得私有响应。
- 在 `demo` 中运行 `npm run test:cloudflare-bindings`：检查真实 workerd 上的 Durable Object HTTP、RPC 和存储、授权被拒时状态不变、远程 ASSETS、Vite/esbuild 构件、Chromium/WebKit 的直接及 Worker 模式、Worker 优先与资源优先的路由，以及 Vite 开发启动。请求通过实际的本地 HTTPS 服务器发送，不依赖浏览器路由拦截。测试服务器禁用浏览器 HTTP 缓存后检查条件请求的 304 响应，并将 Range 响应与直接发送给 workerd 的同一请求进行比较。这验证了转发行为，并不意味着客户端重新实现了 Cloudflare 缓存。
- 对于云端 AI、索引和 Workflows，测试验证的是以这些绑定名称分派 HTTP 请求，没有模拟相关 API，也没有调用收费的在线服务。原生传输层沿用现有远程服务的契约。

Cache API、HTMLRewriter 和本地 ASSETS 是三个尚未完成的兼容单元；包的生产别名和导出不会启用它们。

## 参考资料

- [Wrangler 配置](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [静态资源绑定与路由](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [AI Search 绑定](https://developers.cloudflare.com/workers/runtime-apis/bindings/ai-search/)
- [Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
