---
title: "原生渲染 API"
sourceRevision: "fb40d9796a7c86fce2b93c980a9f13be31ecdb851c3b1b43b565763b26fdbc50"
---
# 通过 workersCapacitor 在原生应用内渲染文档

该软件包包含了用于 Capacitor 8 的原生连接功能（已通过 8.5.3 版本进行验证）。iOS 平台使用 Swift Package Manager，而 Android 平台则使用 Gradle。此预览版本并未包含 CocoaPods 相关功能。

对于没有使用 Capacitor 进行配置的现有原生应用，请参阅[原生应用嵌入指南](native-embedding.md)。

## 安装

请按照[预览版安装指南](integration.md#2-install-capacitor-and-this-package)在您的 Capacitor 应用中安装该软件包。

在 Vite/esbuild 插件中配置 Worker，并调用`workersCapacitor({ baseURL, render: "/" })`。在同步操作之前，先构建 Web 资源：

```sh
npm run build
npx cap sync
npx cap run ios # 或者使用 android
```

Capacitor CLI 能够自动发现并注册该原生插件。应用仍然可以保持其常规的 Activity/ViewController 结构；无需进行任何手动注册或复制原生代码。即使不安装 Capacitor，浏览器的仅用于获取数据的 API 依然可以使用。

## 应用入口

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";

const app = workersCapacitor({
  baseURL: "https://worker.invalid",
  render: "/",
});
await app.ready;
```

`render`是初始的本地文档路径。如果不需要改变此行为，则可以忽略该参数。在文档模式下，需要将 HTTP(S)协议的**源地址**作为`baseURL`，而不需要添加 API 路径前缀。Worker 会接收来自该逻辑源地址的 URL；而可见页面则保留使用 Capacitor 提供的本地 URL 格式（在 iOS 系统中为`capacitor://`，在 Android 系统中为`https://`）。生成的调度命令可以选择本地执行，或者选择远程 Worker 来执行；无论采用哪种方式，最终都会通过相同的原生桥接接口来访问文档。本地出现故障时不会尝试远程重试，也不会启动任何本地 HTTP 服务器。更多详细信息请参考[远程执行设置](integration.md#3-configure-and-build-the-native-application)。

Hono 和 Workers Express 使用相同的`worker.fetch(request, env, ctx)`接口。它们的应用路由器会为网页返回完整的 HTML 内容，而为 API 则返回 JSON 数据。该适配器并不添加任何新的应用路由器功能。现有的`worker`、`env`、`prefer`、`drain()`以及后台错误处理机制仍然适用于该运行时环境。

`ready` 表示 Worker 及原生连接已初始化，并不代表所有图片或页面脚本均已加载。`await app.dispose()` 释放文档连接与运行时。Fetch-only 模式在释放网络资源、延迟模块或旧 Android 文档注册项时也可能异步清理。若需在重新初始化前完成清理，请始终使用 `await app.dispose()`。文档启动失败时会恢复原有 fetch 实现；Fetch-only Worker 的启动失败则会持续拒绝本地请求，直到显式释放。

## iOS 安全区

省略 `ios.contentInset` 时，Worker 文档 WebView 默认使用 `automatic` 内容边距。若 `capacitor.config.ts` 或 `capacitor.config.json` 中显式配置了值，则以该配置为准；可使用 Capacitor 既有的 `automatic`、`scrollableAxes`、`never` 或 `always`。

对于那些需要在 CSS 中处理安全区域，并且需要覆盖整个屏幕内容的应用来说：

```ts
const config: CapacitorConfig = {
  // 其他 Capacitor 设置……
  ios: { contentInset: "never" },
};
```

在更改此设置后，请运行 `npx cap sync ios` 命令。此默认设置适用于原生 Worker 文档视图；而仅用于获取内容的 WebView 则保持 Capacitor 的常规行为。无需再使用新的`workersCapacitor`选项。

## 原生插件

请选择一项对用户有帮助的功能，比如拍照、打开共享界面，或者获取操作后的反馈等。请浏览[官方提供的 Capacitor 插件](https://capacitorjs.com/docs/apis)，并按照所选插件的安装说明和权限设置要求进行安装。

1. 在您的应用中安装与 Capacitor 8 兼容的插件版本，配置所需的 iOS/Android 权限，重新生成 Web 资源文件，然后运行`npx cap sync`命令。
2. 可以通过页面端的 JavaScript 在用户操作发生时调用该插件。请避免在这些调用中涉及 SSR 和 Worker 处理程序的工作流程：因为该功能是由设备本身提供的。对于远程渲染的页面，请将插件的 JavaScript 代码包含在页面的客户端构建文件中，同时将插件的原生软件包包含在 Capacitor 应用中。
3. 请检查每个目标平台上的功能是否正常，包括权限控制、导航回退机制以及应用的恢复功能。在页面加载时注册监听器，在页面卸载时移除这些监听器；如果同一个页面在网页上运行，则需要提供该插件支持的网页行为或替代的用户界面。如果同一页面在网页上运行，请提供该插件支持的网页行为或替代的用户界面。

有关 Capacitor 的工作流程，请参考[使用插件](https://capacitorjs.com/docs/basics/using-plugins)部分；而关于该库文档宿主的相关信息，请参阅[插件生命周期规范](integration.md#treat-packaged-code-and-data-as-extractable)。

## 构建配置

现有的 Vite 或 esbuild 插件能够自动处理文档资源文件的准备工作。

```ts
workersCapacitorPlugin({
  worker: "./workers/hono.tsx", // 也可以使用 Workers Express 入口。
});
```

只有 `render` 函数在运行时才会处理文档的渲染工作；它并不涉及应用是否使用了 `form[action]` 属性。即使对于仅基于 Fetch 技术的应用，构建过程中也会包含一些内部资源。但是，除非设置了 `render` 函数，否则不会注册 Service Worker，也不会启动原生文档渲染功能。

进行原生渲染时，请将 Vite 配置为 `base: '/'`，并在 Capacitor 的 copy/sync 操作前完成构建。Fetch-only 开发仍可使用 Vite 开发服务器，原生文档渲染则必须使用打包资源。esbuild 会将资源写入 `outfile` 旁边或 `outdir` 中（仅在内存中运行的 `write: false` 构建不会准备原生文档资源）。将需要单独复制的静态文件在构建前放入输出目录，才能纳入资源清单。

生成的`workers-capacitor-assets.json`文件列出了需要打包到的资产，这些资产可以直接访问 Worker 模块。所有其他本地路径则都会指向 Worker 模块。Android 平台使用`workers-capacitor-sw.js`来处理浏览器原生级别的请求/响应操作以及重定向处理。这些文件名代表的是实现相关的资产，而非应用的导入文件。在采用原始 ESM 架构的情况下，需要提供相应的 SW 文件以及资产清单文件；目前，自动化的资产集成功能已经支持 Vite 和 esbuild 环境了。

## 原生实现

- iOS 保留应用原有的控制器。插件保留现有 WebView 作为运行时宿主，并在内部添加文档控制器。在创建文档 WebView 前即注册协议处理程序。宿主通过库原有的 Worker 传输层调用同一个 Fetch Handler。
- Android 保留原有 Activity 和可见 WebView。插件使用打包的启动程序的内部宿主模式创建持久宿主。Service Worker 将请求转发到该宿主，并通过常规浏览器导航提供响应。启动程序会在宿主中再次执行，因此请勿将会产生副作用的应用启动逻辑放在运行时启动之后或与之并列执行。
- 包的原生源码位于 `native/`。npm 压缩包包含 `Package.swift` 和 Android 库项目。测量与报告钩子位于 `demo/tests/`，没有混入原生实现。

无需替换应用的 Activity/ViewController，也无需使用 iframe、Turbo 或替换 HTML DOM。两个 WebView 的生命周期由适配器内部管理。

## 适用范围与限制

这是预览版发布。文档的渲染功能目前仅支持原生方式；普通浏览器/Electron/Tauri 环境下的文档加载功能尚未实现。现有的仅基于浏览器 API 的获取数据方式保持不变。响应数据以有限大小的块形式进行加载；文档上传仍然处于缓冲状态，最大缓冲大小为 8MiB。Worker 环境下的 HTTP 缓存功能被禁用。外部重定向请求也会被拒绝。在 iOS 平台上，页面端的 Fetch 桥会将重定向元数据以 JavaScript 属性形式进行处理，而不是使用浏览器内部的 Response 槽位。iOS 平台的多部分表单功能支持在同一窗口内进行本地 POST 提交；但命名窗口和 iframe 目标则不被支持。所观察到的源地址和 Fetch 元数据头信息会被保留下来。当 iOS 平台省略了表单的源地址时，该地址只会从经过验证的本地 WebKit 安全源地址中恢复出来。对于不可信的发起方，其请求仍然会被视为不可信。其他原生请求仍然可以省略源地址；不过仍然需要保持 CSRF 保护机制，例如使用经过验证的令牌。源地址本身并不用于身份验证。

该解决方案实现了原生主机/子进程的生命周期管理、等待请求时的超时处理以及资源的主动释放机制。应用的终止/重新启动、后台/前台运行、无需删除数据的资产更新操作，以及关机后的一次性初始化操作，都包含在所提供的原生功能中，其中包括针对某些物理设备场景的特别处理。请确保在目标设备上对应用进行验证；不过，WebView 的崩溃恢复机制、内存压力问题以及第三方插件的相关行为则不在本解决方案的覆盖范围内。

## 演示与验证

[demo/rendering](../demo/rendering) 文件夹中包含可阅读的 Hono/TSX 和 Workers Express 示例：包括根 HTML 结构、链接、通过 POST 请求实现的 303 重定向功能，以及用于返回 JSON 数据的端点。而仅用于演示功能的 Fetch-only 示例则单独放在一个文件夹中。

`tests/unit/documents.test.ts` 文件包含了关于公共入口点、启动过程中的错误、资源恢复、资源释放以及路由处理的测试。关于 Service Worker 的测试则涵盖了 POST 请求的处理、重定向映射，以及更新后资源清单的变化情况。无论是使用 Vite 还是 esbuild，都会将公共入口点构建到`demo/tests/build/documents.test.ts`文件中。

位于`demo/tests/fixtures/apps/packaged-native`目录下的包装后的原生测试组件，会调用相同的公共 API。仅用于测试的 Worker 包装器会将在返回的 HTML 文件中添加浏览器测试驱动程序；该驱动程序是从真实的压缩包中解压到独立的测试环境中，然后可以通过常规的`cap add`/`cap sync`命令来使用。没有任何原生代码或注册过程需要被修改。有关如何重现测试结果的说明，请参考`demo/tests/README.md`文件。

### 关闭流程与信任边界

Android 关闭或启动失败时，只禁用并注销本库的 Service Worker。Fetch-only 启动时也会清理此前的文档注册；请等待 `ready` 后再使用应用。已受控制的页面会直接切换到原生请求处理，无需等待导航。禁用状态在 Service Worker 因空闲终止后仍会保留。不支持关闭协议的旧传输层需在注销后重新加载。在迁移尚未完成时，Android Fetch-only 的 `dispose()` 可能返回 Promise。

位于根作用域中的现有应用服务 Worker 不会被覆盖。文档渲染功能则会出现冲突。在清理过程中，其他应用注册信息也不会被移除。

所包含的 Worker 组件以及它生成的 HTML 代码都属于受信任的应用代码。这些页面在 Capacitor 本地环境中运行，可以访问应用的原生插件，就像受信任的 HTML 页面一样。渲染过程并不适用于未受信任的 HTML 代码；应用必须能够正确处理未受信任的数据，并且不得将任何来自远程的 HTML 代码视为受信任的应用页面。这种信任模型适用于 iOS 和 Android 平台。

### 文章的绝对链接

如果主框架中的普通链接指向已配置的 `baseURL` 所在的源，则会导航到相应的本地文档路径，并保留查询参数和片段。若应用的 Worker 生成绝对链接，请将 `baseURL` 设为该 Worker 的源。相对链接仍按原方式解析。

该处理程序会尊重由框架处理的点击操作、修饰键操作、下载行为以及非自身目标的操作。它不会重新编写来自外部源的链接、iframe 标签、绝对形式的操作，也不会进行任何任意的编程式导航操作。对于 Android 平台，需要支持 WebView 中的 document-start 脚本；而 iOS 平台则使用现有的 document-start 脚本来实现这一功能。
