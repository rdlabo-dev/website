---
title: "Void"
sourceRevision: "95de7c234db503cdd1ba352d442e207d89418332047b8da48ad67fe26da4dcfb"
headingAliases:
  "%E6%9C%8D%E5%8A%A1%E7%AB%AF%E6%B8%B2%E6%9F%93%E4%B8%8E%E7%BA%AF%E5%AE%A2%E6%88%B7%E7%AB%AF%E9%A1%B5%E9%9D%A2": "%E6%9C%8D%E5%8A%A1%E7%AB%AF%E6%B8%B2%E6%9F%93%EF%BC%88ssr%EF%BC%89%E4%B8%8E%E7%BA%AF%E5%AE%A2%E6%88%B7%E7%AB%AF%E9%A1%B5%E9%9D%A2"
---
# Void React Pages

[Void](https://void.cloud/)能够将全栈应用构建到 Cloudflare Worker 中，并整合到客户端资产中。上述集成方案适用于**Void / @void/react 1.1.12 版本，React Pages 和 D1**平台，使用预打包的客户端资产以及现有的 Remote Worker。此外，通过明确的路由权限设置，还可以将合适的公共 GET 请求处理功能分配给相关设备。

## 将 Void 应用移植到移动设备

继续使用 Void 来构建你的应用，并为用户推出 iOS 和 Android 版本。本指南将 Void 生成的 Worker 和客户端资源与移动应用构建过程进行整合。

如果是第一个移动应用，请先完成 [Capacitor 设置](integration.md#2-install-capacitor-and-this-package)，然后在独立的移动端构建中使用下文的 Void 配置。如果已有原生应用，请参阅 [iOS 或 Android 嵌入指南](native-embedding.md)，沿用相同的构建配置并选择对应宿主的运行时入口。

下文的验收结果适用于 Capacitor 集成。将 Void 嵌入现有原生应用时，仍需验证应用自身的流程。

## 构建与连接

首先，正常地构建现有的 Void 应用，使用版本为**24.21.0 或更高版本的 Node.js**。请保持`voidPlugin()`和`voidReact()`的配置不变。Void 会生成`dist/ssr/index.js`、`dist/ssr/wrangler.json`以及`dist/client/`这几个文件。

在独立的 Capacitor Vite 7 配置中，使用那些生成的文件即可。保持 Void 自带的 Vite 配置和版本不变。

```ts
import { defineConfig } from "vite";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";

export default defineConfig({
  publicDir: "../dist/client",
  plugins: [
    workersCapacitorPlugin({
      worker: "../dist/ssr/index.js",
      workerConfig: "../dist/ssr/wrangler.json",
      assetsExecution: "remote",
    }),
  ],
  build: { outDir: "../www", emptyOutDir: true },
});
```

这些路径假设“Capacitor build root”是一个应用子目录，例如`capacitor/`。请将生成的文件与 Void 的`dist/`目录中的文件分开存放。生成的配置文件中已经包含了 D1 和 ASSETS 的相关绑定信息；无需对`void.config.ts`进行解析，也无需手动复制绑定名称。可以使用 Capacitor 构建工具中的`workers-capacitor-server.json`文件来确认执行模式是否为`worker`。

Capacitor 入口使用常规的公共 API：

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";

const runtime = workersCapacitor({
  baseURL: "https://worker.invalid/",
  remote: { origin: "https://your-deployed-worker.example" },
  render: "/",
});
await runtime.ready;
```

页面请求、加载器和操作继续由现有 Worker 处理，D1 访问也留在该 Worker 中。`publicDir` 将生成的客户端资源复制到原生应用。文档宿主在本地提供相同路径的文件，因此水合与客户端交互使用打包的 JavaScript 和 CSS。`assetsExecution: "remote"` 将 Worker 的 ASSETS 绑定保留在远端，不会妨碍宿主提供已打包的文件。报告中的 `mode: "worker"` 描述服务器代码的执行位置，与资源的传送方式无关。库的文档宿主将响应作为文档显示。有关 Capacitor 安装、身份验证和文档渲染，请参阅[集成指南](integration.md)。原生测试使用相同的配置。

## 公开 GET 路由的执行位置

这些插件能够识别在`execution`中包含明确 GET 路由权限的情况下所生成的输出，这些输出完全符合 Void 1.1.12 版本的要求。该插件能够独立处理静态公开的 HTTP 处理程序以及 React Pages，而无需依赖任何服务器组件。不过，基于 D1 的路由、 mutations、带有 Cookie 或 Authorization 头信息的请求、动态路径以及框架内部路径仍然会被视为远程资源。自定义中间件、布局以及头部配置则会阻止这种优化效果。对于未知的路径注册，系统会直接拒绝处理，而不是忽略其相关的中间件。

为 Capacitor 构建插件添加权限，例如 `execution: [{ method: "GET", path: "/about" }, { method: "GET", path: "/api/hello" }]`。查看 `workers-capacitor-server.json`：`mode: "routes"` 和各路由的 `remote` 标记说明最终执行方式。授予权限允许分发指定的处理程序及其保留的固定数据，但不会证明这些数据可以公开。其他请求使用已部署的 HTTPS Worker URL 作为 `baseURL`；可以用显式的 `remote.origin` 覆盖目标地址。

浏览器兼容性测试会检查 Vite 和 esbuild 在 Chromium 及 WebKit 浏览器中的运行状况，包括公共 SSR 功能、远程数据选择、以及将数据库代码排除在 JavaScript 和源映射之外的情况。在构建完库之后，可以通过`npm --prefix demo run test:void:routes`来重新测试其功能。对于原生兼容性测试，则会在 iOS 26.1 模拟器和 Android API 36.1 仿真器上进行测试，包括本地公共 SSR 功能、React 状态的更新、本地 API 访问、认证后的远程数据选择、使用 D1 进行表单插入并附带数据库断言验证，以及导航到仅限客户端使用的页面等功能。测试需要依次在多个平台上进行：

```sh
VOID_ROUTES=1 UPSTREAM_PLATFORM=ios UPSTREAM_DEVICE=<simulator-UUID> node --test demo/tests/void/native.test.mjs
VOID_ROUTES=1 UPSTREAM_PLATFORM=android UPSTREAM_DEVICE=<emulator-serial> node --test demo/tests/void/native.test.mjs
```

此配置适用于特定的生成路由，无法保证任意 Void 应用均可在本地运行。无法识别的生成器或不受支持的路由配置会继续使用远程 Worker。

## 服务端渲染（SSR）与纯客户端页面

`export const ssr = false` 禁用页面组件的服务端 HTML 渲染，**不会**让使用 D1 的加载器可以安全地在设备上执行。该请求应留在远端：Void 在 Worker 上取得加载器数据，由浏览器渲染组件。普通 SSR 页面先收到初始 HTML，再使用 Void 的客户端资源完成水合。两种情况都无需将现有应用改为 SPA，也无需用自定义 API 调用替换表单。

## 已验证的范围

该[独立示例程序](../demo/void/README.md)及其测试涵盖了在本地 workerd 环境中使用 D1 版本生成的 Worker 组件、Capacitor 远程构建与数据获取机制、初始的 SSR 渲染过程、React 数据的注入处理，以及涉及数据库断言的表单操作在 Chromium 和 WebKit 浏览器中的表现。客户端仅使用的页面同样使用了相同的 D1 加载器；这些页面在初始渲染时并不出现，但在客户端渲染后才会显示出来。测试还确认了服务器端的模式和数据 SQL 语句在设备构建版本中是缺失的。客户端组件则被特意包含在了示例程序中。

该浏览器测试版本使用本地服务器来替代网络传输方式。而原生测试代码（`demo/tests/void/native.test.mjs`）则利用 HTTPS 协议以及公开的文档 API 来测试基于 D1 技术的 SSR 功能、表单数据的插入操作，同时还包含了数据库断言测试。测试在 iOS 26.1 模拟器和 Android API 36 仿真器中进行，仅针对客户端进行渲染测试。

Capacitor iOS 导航请使用 **1.1.12 或更高版本**。[Void 1.1.12](https://github.com/voidzero-dev/void/releases/tag/v1.1.12) 已包含我们提交的[上游 Capacitor 导航修复](https://github.com/voidzero-dev/void/pull/485)。测试使用已发布的 1.1.12 软件包，无需修改路由器或 Capacitor 的默认源站 `capacitor://localhost`。1.1.12 之前的版本会拒绝该协议；仅取得初始 HTML 响应无法证明导航正常。

尚未验证的范围包括 Void 在真机上的运行、与已部署 Cloudflare 服务的集成、生产身份验证、原生插件事件、Vue、Svelte、Solid、其他 Void 绑定以及在本地运行整个 Worker。

从同一个应用构建中生成 Worker 和 Capacitor 的相关资源。如果分别部署不同的客户端/服务器版本，可能会导致数据整合或功能的异常；因此，已安装的老版本应用必须保持与部署后的 Worker 兼容。那些不在资源包中的路径，仍然会指向 Worker。

只打包那些能够绕过 Worker 认证、中间件以及响应头规则的公共文件。Capacitor 不会对打包后的资产应用 Cloudflare 的`_headers`或`_redirects`配置。Vite 也不认可 Void 生成的`.assetsignore`文件；即使存在`.dev.vars`或`wrangler.json`文件，也无法将这些文件排除在打包后的资源之外。在复制文件之前，请先检查`dist/client`目录，确保其中不包含 Cloudflare 不提供的文件。只有实际需要的公共资产才应被放置到单独的目录中，并作为`publicDir`使用。请不要将私有数据、服务器输出文件、`_headers`或`_redirects`等文件包含在复制的文件中。预渲染的 HTML 并不会自动被选中用于本地渲染。此配置仍然需要网络连接来加载初始页面和进行 D1 操作；因此并不属于离线 SSR 方案。

认证和授权仍然是应用的职责。这个示例中没有实现认证功能，因此不应被用作生产环境的数据端点。去除服务器中的代码并不能真正防止密码泄露；永远不要将凭据嵌入到客户端页面、公共变量或 Capacitor 配置中。
