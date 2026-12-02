---
title: "构建设置"
sourceRevision: "08294f510fa4d9d608db9bc8a9964cb5c51842fed830c5fe8cca31ff55592e0f"
---
# 构建设置

首先选择适合您应用的框架，然后配置用于 iOS、Android 或 Capacitor 整合的构建工具。框架指南会明确指出 Worker 的入口点及执行边界；而工具插件则负责将这一入口点连接到移动应用中。请保持 Cloudflare 的构建过程独立运行。

对于移动端构建，应使用独立的配置和输出目录。该插件会读取服务器配置和部署信息，并生成移动端版本的文件，而不会修改这些输入文件。Vite 会拒绝包含 Cloudflare 插件信息的 SSR/服务器环境及配置。这两种构建方式都会拒绝包含已知服务器信息的输出目录，并且会丢弃输出目录内的现有链接，以避免通过这些链接进行写入操作。请不要随意使用 Cloudflare 提供的部署目录作为移动端输出的目录：该插件无法识别所有自定义构建目录。OpenNext 路由编译则使用`node_modules/.cache/workers-capacitor/opennext`中的临时目录进行构建，该目录位于`.next`和`.open-next`目录之外。

这些边界设置是为了保持 Cloudflare 当前的部署方式。诸如本地执行、远程源地址以及`getToken`等客户端指定的选项，仍然决定了哪些请求能够到达该服务器，以及客户端如何进行身份验证；这些选项并不会改变服务器的路由规则、授权逻辑或绑定设置。

## 选择运行时入口

该插件对于每个主机来说都保持为`workersCapacitorPlugin`这一名称。唯一需要修改的是应用的运行时配置；而 Worker 的源代码和执行选项则会被共享。

| 宿主      | 运行时导入                                        | 原生端设置                                        |
| --------- | ----------------------------------------------------- | --------------------------------------------------- |
| iOS       | 来自 `cf-workers-native/ios` 的 `workersIOS`             | [UIKit / SwiftUI](native-embedding.md#ios)          |
| Android   | 来自`cf-workers-native/android`的`workersAndroid`     | [现有的 Android 应用](native-embedding.md#android) |
| Capacitor | 来自 `cf-workers-native/capacitor` 的 `workersCapacitor` | [Capacitor 应用](integration.md)                     |

使用`cf-workers-native@0.1.7`以及相应的原生依赖项；详情请参阅[依赖项配置](native-embedding.md#dependency-setup)。为每个目标节点分别进行构建，然后将整个输出目录打包成最终产品。下面的 Capacitor 示例使用的是`workersCapacitor`；同样的选项也适用于`workersIOS`和`workersAndroid`在各自的 SDK 配置中。

## 框架

在第一个移动应用版本中，应保持默认的网络执行方式，并配置已部署的 Worker 的 HTTPS 链接。那些不支持的服务器 API 可以继续运行在那个 Worker 上；它们不需要本地化的替代方案。不过，如果客户端库在发送请求之前就检测到了 WebView 的源地址，那么就需要进行相应的集成调整了。远程调度功能无法解决客户端初始化过程中的问题。

网络执行依赖连接。写操作失败时会通知调用方，不会自动重放。系统会先选定路由再运行本地处理程序，本地异常不会导致请求在远端重试。如果可选的本地路由无法安全拆分，请保留整个远程 Worker 并检查生成的绑定报告。显式设置 `execution: "local"` 要求所用 API 满足该模式的支持范围，也不会启用上述回退机制。

以下这些集成方案已有相关示例和验证结果。这些集成功能适用于此处描述的执行路径；关于 API 和应用的兼容性问题，请参考[兼容性限制说明](compatibility.md)。

| 框架          | 执行方式与已验证范围                                                                                                                                                                                    | 设置                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Hono               | 在 Hono 测试环境中，会进行本地 Fetch 处理器的测试，同时也会测试 HTML 页面的功能。此外，还会对路由、表单处理以及请求与响应机制进行测试。那些依赖云服务的请求处理功能则通过远程方式来实现。                                             | [Hono 的条目](#hono)，[原生渲染示例](../demo/rendering)                       |
| Workers Express    | 通过 `cloudflare:node` 进行本地执行；适用于 API 调用和 HTML 渲染的场景。那些依赖于云服务的请求则采用远程处理的方式来处理。                                                                                       | [Workers Express 入口](#workers-express)、[原生渲染示例](../demo/rendering) |
| Void React Pages   | SSR、远程 Worker 中的加载器与动作处理机制；WebView 界面中的客户端数据加载与表单操作。建议使用版本为 1.1.12 或更高版本的 Void/@void/react 框架；已发布到 1.1.12 版本的包能够在 iOS 模拟器和 Android 模拟器中正常运行。 | [Void 设置与验证](void.md)                                                   |
| Next.js / OpenNext | 网络执行是默认设置。支持生成的构建方式可以本地配置静态的 GET 路由，同时保留 D1、中间件以及 Next 协议请求的远程调用功能；不过需要注意的是，相关的版本和配置限制需要特别注意。     | [OpenNext 设置与限制](opennext.md)                                                 |

### Hono

连接应用现有的 Fetch Handler 功能。例如：

```ts
import { Hono } from "hono";

const app = new Hono();
app.get("/", (c) => c.html("<h1>Hello from Hono</h1>"));
app.get("/api/hello", (c) => c.json({ hello: "world" }));
export default app;
```

请指向[Vite](#vite)或[esbuild](#esbuild)插件中的`worker`选项。对于由 Worker 处理的页面，使用`render: "/"`；而在将现有前端与 API 集成时，则可以省略`render`参数。关于 Capacitor 的配置、云服务绑定以及身份验证方面，请参考[应用集成指南](integration.md)。

从默认的`execution: "network"`开始设置，并将`baseURL`设置为已部署的 Worker 的 HTTPS 网址。除非明确将`remote.origin`设置为其他已部署的 Origin，否则远程请求将使用当前的 Origin。若希望某些实现能够直接发送到设备，可以将`execution`设置为路由数组。支持如 `/app/*` 这样的 Hono 路径。权限设置会保留依赖关系数据，并且不会覆盖检测到的服务器边界。更多细节请参考[本地路由选择](cloudflare-bindings.md#selecting-local-routes)。

### Workers Express

这个示例使用了真正的`express`包，并且采用了 Workers 框架的入口方式。

```ts
import express from "express";
import { httpServerHandler } from "cloudflare:node";

const app = express();
app.use(express.json());
app.get("/api/hello", (_req, res) => res.json({ hello: "world" }));
app.listen(3000);
export default httpServerHandler({ port: 3000 });
```

请仅在移动端/浏览器构建过程中使用[Vite](#vite)或[esbuild](#esbuild)插件，绝对不要在 Cloudflare 构建过程中使用这些插件。该插件提供了与 Workers 兼容的`node:http`和`node:net`适配器，同时还包含了浏览器上的 polyfill 方案；[兼容性清单](compatibility.md)则记录了已验证的兼容模块和基线代码。`listen(3000)`函数用于注册一个内存中的处理程序，而非实际的 TCP 监听端口。该插件同时支持 Hono 和 Workers Express 框架；框架代码保持不变。

默认情况下，`execution: "network"`会使得 Worker 运行在远程环境中。在`workersCapacitor()`中设置`baseURL`为已部署的 Worker 的 HTTPS 地址；只有当远程源需要与`baseURL`的源地址不同时才设置`remote.origin`。对于需要独立运行的 Express 应用，可以在 Vite 或 esbuild 的插件选项中添加`execution: "local"`。这样，整个 Worker 代码以及存储的静态数据都可以传输到设备上；但切勿将此选项与服务器上的机密信息一起使用。如果配置了服务器绑定，那么`local`选项将导致构建失败。更多详细信息请参考[执行策略](cloudflare-bindings.md#choosing-execution)。

#### TypeScript 类型

此包为受支持的 `httpServerHandler` 适配器提供 `cloudflare:node` 类型。如果浏览器构建尚未配置 Workers 的类型声明，请在 `tsconfig.json` 的 `compilerOptions.types` 中添加该类型：

```json
{ "compilerOptions": { "types": ["cf-workers-native/cloudflare/apis/types"] } }
```

请保留项目中已使用的其他所有类型声明。这里只是对类型进行的简单声明，无需在运行时进行导入操作。而那些使用了生成的 Workers 类型的项目，则应该保留相应的类型声明。无需使用与应用无关的`cloudflare.d.ts`或`client.d.ts`文件。

### 在 Workers 上运行 Angular

该集成功能尚未得到验证。目标是一个部署在 Cloudflare Workers 上的**现有 Angular SSR 应用**，在迁移到 Capacitor 平台后，该应用的渲染、路由功能以及数据加载机制仍应保持正常运作。在该功能被正式支持之前，还需要准备相应的配置文件以及测试案例来确保其能够正常运行。

仅仅拥有 Vite 或 esbuild 的支持，还不足以确保 Angular 能够支持 SSR 功能。而仅通过前端接口进行数据获取的方式，则属于另一种情况。

## 工具

这些版本描述了独立的移动端构建方式。某个框架的云端构建版本可能会使用不同的工具或版本；请保持原有配置不变，并按照框架指南中的说明来连接其生成的 Worker 组件。

| 构建              | 设置                                      | 输入                                                                              |
| ------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------- |
| Vite 7             | `cf-workers-native/tooling/vite` 插件    | TypeScript/JavaScriptWorker 的相关内容，包括上述提到的框架输出信息 |
| esbuild 0.28       | `cf-workers-native/tooling/esbuild` 插件 | TypeScript/JavaScriptWorker 的相关内容，包括上述提到的框架输出信息 |
| 浏览器端的 ES 模块 | 下文显式提供的 Worker 源代码               | 仅支持与各种浏览器兼容的 JavaScript 代码                                                 |

目前，其他的一些插件并不被支持。请只将这些插件添加到移动设备/浏览器的版本中，切勿将其添加到 Cloudflare 的版本中。

### Vite

将该插件添加到移动设备/浏览器的 Vite 配置中：

```ts
import { defineConfig } from "vite";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";

export default defineConfig({
  plugins: [workersCapacitorPlugin({ worker: "./src/worker.ts" })],
});
```

`src/worker.ts`是你现有应用中的入口文件，它负责导出 Fetch Handler（例如，Hono 的 `export default app`）。该文件并非任何库级别的传输模块。插件的 `worker` 路径应该是相对于 Vite 根目录的；也可以使用绝对路径。插件会将这个入口文件与常规的包导入方式连接起来；在应用代码中无需进行特殊的导入操作，也无需生成任何源文件。

### esbuild

对于 esbuild 来说，使用相同的应用代码即可实现该构建配置的效果：

```js
import { build } from "esbuild";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/esbuild";

await build({
  entryPoints: ["src/main.ts"],
  outdir: "www",
  bundle: true,
  format: "esm",
  platform: "browser",
  plugins: [workersCapacitorPlugin({ worker: "./src/worker.ts" })],
});
```

入口路径是相对于`absWorkingDir`（或当前目录）的。需要服务整个输出目录，包括生成的 Worker 资源以及延迟加载的模块。Worker 的编译会使用插件的兼容转换机制；额外的应用插件不会应用到 Worker 包中。需要使用`outdir`或`outfile`参数来指定浏览器端的 ESM 输出路径。Worker 资源必须被打包到一个单独的 JavaScript 文件中；不支持将 CSS 或文件资源分开打包。

### 浏览器中的 ES 模块（无需打包工具）

这条路径仅适用于与 Fetch 的集成，并不会自动准备相关的原生文档资源。如果没有使用 bundler 工具，可以将包的`dist`目录复制到你的公共`lib`目录下，然后使用常规的相对 ES 模块导入方式即可。

```js
// main.js（通过 <script type="module"> 加载）
import { workersCapacitor } from "./lib/index.js";

const runtime = workersCapacitor({
  baseURL: "https://api.example.com/api/",
  worker: {
    createWorker: () =>
      new Worker(new URL("./worker-entry.js", import.meta.url), {
        type: "module",
      }),
    loadDirect: async () => (await import("./worker.js")).default,
  },
});
await runtime.ready;
```

```js
// worker-entry.js
import { serve } from "./lib/browser/isolated/transport.js";
import worker from "./worker.js";
serve(worker);
```

`worker.js`文件负责导出现有的 Fetch Handler。该模块的所有依赖项都必须采用与浏览器兼容的 ES 模块格式，并且这些依赖项的 URL 必须是可以解析的。该路径不会涉及到 TypeScript 代码的转换、npm 直接导入、Node API 的调用，也不涉及`cloudflare:*`相关模块的导入。在公共打包文件中，`lib/browser/isolated/transport.js`对应的文件名为`cf-workers-native/browser/isolated`。
