---
title: "Next.js / OpenNext"
sourceRevision: "480fa53a9a952f620a11d1e5dc698108c9148bc7ed06f06c14c3ea8ae9568c83"
---
# OpenNext 和 vinext 支持

OpenNext 和 vinext 都使用了 Workers 的兼容性配置文件。支持机制取决于请求的执行位置；远程渲染不会建立本地框架的兼容性。[独立的 OpenNext 示例程序](../demo/opennext/README.md)通过分离这些路径来实现这一点，其测试驱动程序则被放置在应用之外。

默认示例使用 Next.js 16.4.2。路由拆分也保留了对 Next.js 15.5.28 与 OpenNext 1.20.12 这一特定组合的兼容性，但不延长 Next.js 15 在上游的维护期限。对于该旧版本，使用 `next build` 和 `opennextjs-cloudflare build --dangerouslyUseUnsupportedNextVersion` 构建。路由隔离只对 15.5.28 放宽支持期限检查。16.4.2 请使用 `next build --webpack`，支持范围检查保持启用。使用 Node 的中间件或代理以及无法识别的构建格式均完全在远程执行。

## 执行方式与配置

### 路由的执行方式

对于 OpenNext 1.20.12 版本，使用 Next.js 16.4.2 时，App Router 的构建产物是通过`next build --webpack`生成的。在这种情况下，Vite 和 esbuild 插件可以明确区分那些被单独选中的静态 GET 路由。只需将`worker`指向普通生成的 Worker 文件即可；无需额外的准备脚本或 Worker 包装器。

```ts
workersCapacitorPlugin({
  worker: "../.open-next/worker.js",
  assetsExecution: "remote",
  execution: [
    { method: "GET", path: "/" },
    { method: "GET", path: "/api/message" },
  ],
});
```

插件利用现有的 `.next` 和 `.open-next` 输出生成独立的本地入口，不会运行 `next build`，也不会覆盖已部署的 Worker。权限作用于路由注册路径，通配符和 RegExp 的选择规则与 Hono 权限相同。实际请求仍会精确匹配受支持的静态路由。

那些由中间件处理的路由、动态/分组路由、未选中的路径、非 GET 方法、需要凭证的请求以及 Next 协议请求仍然会被视为远程资源。这种路由分割方式不支持 RSC 导航、Server Actions 以及本地中间件的执行功能。构建报告会说明哪些资源仍然会被视为远程资源。如果所选的输出结果仍然需要 Cloudflare 环境支持，那么整个选择结果都将被视为远程资源。

此集成方式采用标准的`defineCloudflareConfig`配置，其中`incrementalCache`、`tagCache`和`queue`参数被设置为`"dummy"`。其他版本、自定义的 OpenNext 配置、Next 的重写规则/头部信息/自定义重定向路径以及非公开生成的环境数据仍保持远程传输方式。请保持原有的 Worker 组件运行，并像往常一样配置运行环境的`remote.origin`参数。生成的运行环境文件必须继续保存在 Worker 组件的相关目录中。

该路由权限涵盖了所选的实现方式以及保留的依赖项。不过，这种权限并不包含任何敏感信息的检测功能：在允许代码分发之前，需要仔细检查共享代码和固定数据。该插件会在本地输出中隔离由 Next 生成的预览/操作密钥，但并不会对应用中的任意凭证进行清理处理。至于`workerFiles`以及复制的公共资源文件，仍然由应用自行负责处理。

[路由执行测试夹具](../demo/tests/opennext/split/README.md)覆盖 Vite/esbuild 和 Chromium/WebKit。原生路由拆分在 iOS 26.1 和 Android API 36.1 上经过验收，覆盖水合、前往远程 Worker 的 RSC 导航、原生插件事件、HttpOnly 会话、D1 表单更新、拒绝不符合 CSRF 检查的请求、会话过期、重启后的持久化和退出登录。公开 HTTPS 路由场景还在运行 iOS 27.0.1 的 iPhone 15 Pro Max 上使用专用 Worker 和 D1 测试通过。过期行为由本地 workerd 场景验证。运行原生测试时设置 `OPENNEXT_SPLIT=1`。[版本错位测试夹具](../demo/tests/opennext/releases/README.md)分别构建客户端与 Worker，以测试兼容的 HTTP 和表单发布流程，但尚未验证保留的 Server Action 闭包或不兼容 API／模式变更的兼容性。

### 整个 Worker 的执行方式

- 使用 D1 且优先匹配资源时，未命中打包资源的请求会在远端执行整个生成的 OpenNext Worker。配置 `worker: ".open-next/worker.js"`、`assetsExecution: "remote"` 和已部署的 HTTPS `remote.origin`。服务端应用不会打包到设备中。请勿设置 `workerFiles`：显式选中的文件仍会分发到设备，此处并不需要这些文件。
- 本地执行模式在 Dedicated Worker 中运行生成的 Worker。示例中的测试配置覆盖公开 SSR 页面、客户端水合、静态图片和 CSS、Next.js 链接以及中间件，不提供 D1 或本地 ASSETS。该示例用于展示本地执行，并非可直接分发的 AppShell：生成的服务端 JavaScript 可能仍含有仅供服务端使用的代码以及 Next 生成的密钥。仅移除文件系统元数据并不能确保分发这些 JavaScript 代码是安全的。
- Vite 插件会转换生成的 ESM `.mjs` 文件中对内置模块的 `require()` 调用。此设置仅适用于 Capacitor 构建，Cloudflare 构建仍然独立。

### 为远程页面打包客户端资源

在 Capacitor Vite 配置中，将`publicDir`设置为现有的 OpenNext 资源输出目录。该示例使用相对于配置文件而言的绝对路径来表示输出目录的位置。

```ts
export default defineConfig({
  root: here("."),
  publicDir: here("../.open-next/assets"),
  plugins: [
    workersCapacitorPlugin({
      worker: here("../.open-next/worker.js"),
      assetsExecution: "remote",
    }),
  ],
  build: { outDir: here("../www"), emptyOutDir: true },
});
```

有关导入项与 `here` 的定义，请参阅[完整配置](../demo/opennext/capacitor/vite.config.ts)。Capacitor 提供打包的 `/_next/static/` 下的 JavaScript、CSS 和公开图片。HTML、RSC 导航、中间件、会话处理、D1 操作和 `/_next/image` 均由 Worker 处理。水合及客户端事件使用打包的脚本在 WebView 中执行。构建报告的 `mode: "worker"` 描述服务端处理程序的执行位置，并不表示所有资源均来自远端。

在部署过程中，应使用相同的应用构建文件来安装 Worker 组件以及相关的资产文件。这样可以在更新时保持旧版本应用的兼容性。如果某个资产路径缺失，则会自动使用 Worker 组件提供的相应资源。只需复制那些能够绕过服务器身份验证和响应头规则的公用资产文件即可；Capacitor 并不实现 Cloudflare 的`_headers`或`_redirects`功能，因此 Capacitor 不会处理这些文件。无论是使用 Vite 的`publicDir`配置，还是使用普通的 esbuild 构建方式，都不应包含`.assetsignore`文件。请确保复制出的文件只包含公用的资产文件；如果文件被 Cloudflare 排除在外，那么只将相关的公用资产文件放在单独的目录中。切勿将服务器函数或预渲染后的缓存输出复制到`publicDir`中。因为预渲染后的页面可能需要继续经过中间件的处理、重定向或重新验证等操作，所以单凭预渲染并不能决定页面是否适合本地运行。初始的页面请求仍然需要网络连接才能正常显示。

使用 esbuild 时，请将公共资源文件复制到 Capacitor 的输出目录中，**在**调用`build()`函数并指定`workersCapacitorPlugin`参数之前完成这一操作。该插件会自动将现有文件添加到文档资源清单中。请务必将引导页面`index.html`与框架页面分离，以避免路径冲突。无需使用额外的资源管理 API。

有关剩余运行时间的限制信息，请参见[Node 库存界面](compatibility.md)。

## 运行时提供的功能

| 接口范围                              | 实现                                                                                                                                                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cloudflare:workers` `env`           | 这些独立的传输机制会在`worker.fetch`之前设置一个全区域的代理对象；而直接调度则不会设置这样的代理对象。该代理对象并非针对特定请求而设计的，因此在模块初始评估阶段是无法使用的。尽可能使用 handler 参数来指定相关处理逻辑。             |
| `cloudflare:workers` `DurableObject` | 此基类可让 OpenNext 导出的 DO 子类（队列、标签缓存和缓存清理）被解析并实例化，但不提供 DO 存储。如需移除这些功能，在 `open-next.config` 中配置 `incrementalCache: "dummy"`、`tagCache: "dummy"`、`queue: "dummy"`。 |
| `node:async_hooks`                   | 在限定作用域内近似实现 ALS（参见下文“异步上下文”）。                                                                                                                                                                                      |
| `node:fs` / `node:fs/promises`       | 只读的内存虚拟文件系统。支持 `readFile(Sync)`、`readdir(Sync)`、`existsSync`、`stat(Sync)`、`lstat(Sync)`、`realpathSync`、`promises.{readFile,readdir,stat,lstat,realpath,access}`。写入操作会抛出异常。                            |
| `node:module`                        | `builtinModules`、`isBuiltin`、`createRequire`（仅支持 VFS 中的 `.json` 文件，加载可执行模块会抛出异常）。                                                                                                                                      |
| `node:stream/web`                    | 该流处理适配器在主机缺乏相应功能时，会采用打包后的字节流进行替代处理；不过，完全兼容 Workers 流处理的功能目前尚未得到验证。                                                                                                         |
| `node:util`                          | 模块自有的功能实现方式以及共享合同机制；其余的出口/引擎相关缺陷则列在清单中。                                                                                                                        |
| 其他`node:*`选项                       | 模块自有的实现方式，以及相关的依赖项回退方案；当前的别名表位于`src/tooling/shared.ts`文件中。不过，模块的导入功能并非完全可用；具体详情请参考 Node 的文档说明。                                                        |

## 显式声明运行时文件（`workerFiles`）

服务器构建相关的目录不会被复制到设备的文件系统中。`.json`扩展名并不能表明一个文件是公开的：Next.js 配置文件中可能包含由服务器生成的键值对和配置信息。经过测试的本机渲染器不需要这些文件与其捆绑的代码一起被复制到设备中。

通过`node:fs`读取的公共应用数据可以通过`workerFiles`参数进行筛选，筛选方式是以单独的文件路径来指定文件（而不是整个目录）。这些文件会被原封不动地分发下去；只有那些被指定为供所有应用用户使用的数据才会被考虑进来。

```ts
workersCapacitorPlugin({
  worker: "./src/worker.ts",
  execution: "local", // 仅适用于所有设备都允许运行的代码和依赖项。
  // 此本地 Worker 读取的公开数据：
  workerFiles: ["./templates/email.txt"],
});
```

VFS 查询功能能够规范化分隔符的处理方式，并优化后缀匹配功能，因此无论捆绑包的构建时间目录如何变化，绝对路径的解析结果都是一致的。

## 异步上下文的实际边界

- Capacitor 的 Vite/esbuild 插件将异步函数和生成器转换为 Promise 后续操作，并保留顶层 `await`。兼容层在注册回调时捕获上下文，在每个同步作用域结束后恢复。并发和嵌套的异步作用域使用独立的存储；满足共享 ALS 约定不再要求串行分派请求。
- 如果传给 `run`／`exit` 的原生异步回调未经转换，运行时会在执行前拒绝它，以免意外暴露其他请求的存储。动态代码与在外部构建的模块也必须经过相同的转换。
- 这些转换和别名只用于 Capacitor 构建。Cloudflare 继续使用原生的 `node:async_hooks`，Worker 应用源码无需变更。
- 直接执行模式中的补丁也会影响 UI 全局环境。依赖 ALS 的应用宜使用隔离的 Worker。OpenNext 的完整原生验收与共享 ALS 契约的验证相互独立。

## 验证上游应用

[官方 App Router 验收测试用例](../demo/tests/upstream/opennext/README.md)用于保存上游的 OpenNext 应用，同时保留其应用源代码和配置信息。该测试夹具涵盖了 hydrated Server Actions 功能、带有重定向/查询参数的表单操作，以及带有延迟 SSR 功能的 Suspense 加载机制。本地测试则通过公共 API 来模拟远程 Worker 的执行情况以及 WebView 的 hydration 过程；不过，这些测试并未验证本地 Server Action 功能的支持情况。浏览器基准测试则在持续集成过程中单独进行。有关如何重现测试结果的说明，请参阅该测试夹具中的相关说明，同时也要注意关于代理/流式传输测试边界的说明。

## 当前的不足

- 示例的原生场景覆盖公开页面和远程 D1／会话流程，未覆盖任意 Next.js 应用或发布构建的性能。
- **绑定方式**：可以使用[远程绑定配置](cloudflare-bindings.md)来连接云服务，或者直接在本地设置 KV 数据。而 ASSETS 则仍然只能采用远程绑定方式。这些常见的集成方式并未实现与 OpenNext 缓存系统的兼容功能；因此，这些集成方式使用的是虚拟缓存。
- `createRequire` 只加载 `.json`；执行时跟踪到的可执行文件必须已经由 OpenNext 打包（本示例已打包）。
- `/_next/image` 使用远程 Worker 的 IMAGES 绑定。`/images` 测试通过原生渲染检查 PNG 到 WebP 的实际转换结果和输出尺寸。公开 HTTPS 场景还在运行 iOS 27.0.1 的 iPhone 15 Pro Max 上验证了已部署的 Cloudflare IMAGES 绑定，无需安装测试 CA。自定义 `cdn-cgi` 加载器尚未验证。
- 文档宿主保留接收到的 Origin 和 Fetch Metadata。表单缺少 Origin 时，iOS 只在确认请求来自本地主框架后才补全它；来源不透明或未知的请求仍被视为不受信任。请保留 CSRF 检查。示例使用随机令牌和带 Secure、HttpOnly 属性的 `__Host-` cookie。
- 原生验收检查验证功能行为。此前的单样本 Debug 耗时、包大小与宿主进程 RSS 仅用于探索，并非回归阈值。功能测试工具已停止收集这些数据。发布构建的启动耗时分布和峰值内存尚未验证。
