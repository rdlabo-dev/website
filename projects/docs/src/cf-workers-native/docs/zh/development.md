---
title: "开发与测试"
sourceRevision: "0d229ff9f33eaa4ab26c10cea182679b9e167470679371f6562c75cbbf2c8fce"
---
# 开发与测试

需要 Node 22.18+（22.x）或 24.11+ 和 npm；原生测试还需要相应平台的原生 SDK。这些命令不发布包、不创建 PR，也不部署到云端。

## 库与包的测试

```sh
npm install
npm run build
npm run typecheck
npm test
npx playwright install chromium
npm run test:package
```

## 演示与集成测试

请参考[演示安装指南](../demo/README.md)，了解需要配置哪些文件以及如何运行该应用。

这个模块是一个独立的 npm 项目，位于`demo/`目录下，拥有自己的包清单。依赖文件是在本地生成的，不会被提交到 npm 仓库中。Capacitor、Hono、Express 等模块都属于这个项目。该模块通过`file:..`方式来引用构建好的库文件，因此它不是一个完整的 npm 工作空间。

该演示布局将应用的源代码与相关工具分离开来：

```text
demo/
  src/
    main.ts         Runtime initialization and Worker HTML display
    workers/        Hono and Express application code
  tests/
    validation/     Validation page, runners, contracts and Worker entries
    fixtures/
      apps/         Runtime and build-tool test apps
      workers/      Test-only Worker handlers
    scripts/        Node.js helpers that build test apps
    ...             Automated tests and Playwright/Vitest configurations
  ios/, android/    Native projects
```

`demo/src/main.ts` 初始化运行时并显示 Worker 的 `/` 路由所返回的 HTML。默认使用 Hono；`demo/vite.config.ts` 中已注释的 Express 入口展示了如何切换。浏览器测试使用两种 Worker 分别构建并渲染相同的示例。`demo/tests/validation/` 下的独立页面运行兼容性检查；浏览器测试会单独构建并提供该页面。应用源码不会导入验证代码。共享 HTTP 检查位于 `demo/tests/validation/contracts/http.ts`，供构建工具和运行时测试复用。

应用 Workers 按 `demo/src/workers/<framework>/<scenario>.ts` 布局。Hono 和 Express 示例都在 `/` 渲染 HTML，且在 `/api/hello` 返回 JSON。这个 Fetch-only 示例将返回的 HTML 插入现有页面，不走原生文档渲染路径，不提供导航、执行返回脚本或处理表单的能力。如需在 iOS/Android 上显示由 Worker 管理的文档，`demo/rendering` 使用 `workersCapacitor({ baseURL, render: "/" })` 和打包的原生集成。更广泛的路由与错误处理场景在 `demo/tests/fixtures/workers/{hono,express}/standard.ts` 中，运行时和绑定测试夹具也在 `demo/tests/fixtures/workers/` 下。

```sh
cd demo
npm install
npm run typecheck
npm run build
npx playwright install chromium webkit
npm run test:browser
npm run test:workers
npm run test:runtime
npm run test:runtime:dev
npm run test:build-tools
```

在`demo`目录下执行`npm run test:build-tools`命令时，会同时测试 Vite、esbuild、Hono 以及 Express 模块。此外，还会在 Chromium 和 WebKit 浏览器环境下，测试独立运行的浏览器端 ESM 模块。

`test:workers` 命令会在 `demo/tests/workers/` 目录下对 **本地 workerd** 执行 Vitest 测试，使用 Wrangler 的 `createTestHarness` 工具。Hono 和 Express 版本分别包含了对 demo Worker 的两个检查项，以及针对 WebView 中 API 行为的十项合同级测试。这些测试并非在 Cloudflare 的正式部署环境中进行。若要过滤特定的测试，可以使用类似 `npm run test:workers -- -t hono` 的命令。`test:package` 命令则会将实际的 npm 包文件安装到新的临时环境中，并验证包的类型，同时还会测试直接运行框架的效果，以及在没有使用手动编写的别名/替代方案的情况下运行框架的能力。

## 本地 Cloudflare 开发

Cloudflare CLI 配置位于 `demo/cloudflare.config.ts`。在 `demo/` 下运行 `npx cf build --mode hono` 或 `npx cf build --mode express` 构建相应的 Worker；本地开发请使用 `npx cf dev --mode hono`（或 `express`）。当前安装的 `cf` 为 beta 版本。Wrangler 仍是 CLI 打包工具及测试工具的开发依赖；测试使用相同的兼容性设置，检查示例 Workers 和独立的契约夹具。

## Void React Pages 与 D1

在 iOS 和 Android 平台上，可以使用 Void / @void/react 1.1.12 或更高版本版本来进行 Capacitor 的导航操作。相关示例代码如下：Void / @void/react 1.1.12。在 iOS 和 Android 平台上的测试要求实现成功的页面加载、表单提交、数据在 D1 中的持久存储，以及使用已发布的插件进行客户端导航，且无需进行任何修改。有关设置和使用方法的详细信息，请参考[Void 集成文档](void.md)。

## OpenNext + D1

[`demo/opennext`](../demo/opennext/README.md)是一个独立的 Next.js 应用，采用 D1 技术实现会话管理，包含普通表单和静态资源。使用常规的 Capacitor 构建方式时，该应用会向现有的 Worker 进程发送请求。独立的测试会在本地模拟公共页面的功能，因此远程成功并不能被视为真正的本地 OpenNext 支持。有关 OpenNext 的配置和限制信息，请参见[相关文档](opennext.md)。

## 使用原生嵌入功能的应用

这些独立用户已经验证过，现有的原生应用可以在无需使用 Capacitor 应用设置的情况下使用该 SDK。请先构建该库，然后再进行后续操作。

1. [iOS: UIKit 与 SwiftUI 的应用场景](../demo/tests/native-embedding/ios/README.md)。
2. [Android 系统：仅通过 Maven 引入的 ComponentActivity 组件使用者](../demo/tests/native-embedding/android/README.md)。

这些测试覆盖导航、POST、关闭和重新打开、启动失败，还会检查启动就绪期限、Android Activity 重建，以及 Android 宿主原有 cookie 和 Service Worker 行为是否保留。生成的资源与本地发布的包是测试夹具的输出，不是发布构件。`Native embedding` 工作流会分别在两个平台上运行，独立于现有的兼容性工作流。

## Capacitor 原生演示应用

该原生版本需要使用 Xcode 26/Swift 6.2 或更高版本，以及 Java 21。HTTP/1.1 请求的封装与响应解析功能通过 JavaScript/WebAssembly 实现。该原生插件提供了 TCP/TLS 协议的字节级 I/O 功能，并支持与 WebView 的集成；iOS 系统使用 Network.framework，但并未使用 AsyncHTTPClient 或 Swift 的 NIO 库。Android 系统则使用 Netty 来处理 TCP/TLS 协议，但并未使用其 HTTP 编解码器。HTTPS 响应体的内容需要采用 Content-Length 格式或分块传输方式；以 EOF 分隔的 HTTPS 响应体会因原生字节桥无法区分已认证的响应数据与数据截断而引发错误。请参阅[相关文档](compatibility.md)。对于 Android 平台，请在应用的`android/app/build.gradle`文件中`android {}`内部添加以下资源配置（这些配置已在示例中已包含）：

```groovy
packaging.resources {
    excludes += 'META-INF/INDEX.LIST'
    merges += 'META-INF/io.netty.versions.properties'
}
```

这些内容包含了 Netty 的依赖元数据信息；该库并不会修改应用的 Gradle 配置。

在从 `demo/` 目录构建完相关 Web 资源后，执行以下命令：

```sh
npm run sync
npm run ios
npm run android
```

Android 需要 Java 21 或更高版本。演示会打开最小 Hono 示例。对于另一个包含 26 项检查的验证应用，先运行 `npm run test:native:prepare -- validation`，再执行相同的 sync/ios/android 命令。这会替换生成的 `dist/` 资源；运行 `npm run build` 和 `npm run sync` 可恢复示例应用。Capacitor 不配置 `server.url` 或开发服务器。结果会显示在界面上，并以 `POC_RESULT` 写入原生控制台。浏览器测试还会在断网时再次运行 18 项 API 检查。

## 持续集成

有关 CI 执行时间的基准、设置整合以及测量限制的详细信息，请参考[测试执行成本报告](test-execution-time.md)。

CI 通过并行任务运行库和类型检查、本地 workerd 契约测试、Chromium/WebKit 集成测试、新安装 npm 压缩包的使用方测试，以及九项 Android 应用场景。iOS 模拟器检查单独运行。有关发布时的 `CI` 门槛、main 分支复用已验证的 PR 结果，以及验证范围，请参阅 [CI 与合并保护](../CONTRIBUTING.md#ci-and-regression-protection)。CI 不阻止合并。

## 将 Android 库发布到 Maven

使用[独立发布的构建包](../scripts/android-release/README.md)，可以在不依赖 Capacitor 应用的情况下，单独准备和验证 Android SDK。原生嵌入功能会检查签名过的密钥包，并从该 Maven 仓库中生成独立的消费者组件。而真正的 Central 发布则要求使用经过验证的命名空间、发布签名密钥，以及明确的发布方式。

## 验证已发布的 npm 包

使用独立的消费者测试工具，对特定的注册表版本进行测试：

```sh
CONSUMER_PACKAGE=cf-workers-native@0.1.5 npm run test:package
```

此操作会下载已发布的 tar 包文件，而不是进行打包处理。同样的检查内容涵盖了打包后的文件、TypeScript 导入文件、Vite/esbuild 配置、浏览器执行机制以及共享运行时合约等部分。`artifacts/package-results.json`文件用于记录临时使用目录的信息。其中的`node_modules/cf-workers-native`目录也可以作为`WORKERS_NPM_PACKAGE_DIR`参数传递给原生嵌入运行器。如果没有设置`CONSUMER_PACKAGE`参数，那么构建过程仍然会像之前一样对本地代码进行打包处理。

如需从软件包注册表全新安装以进行原生验收，请先准备一次，再在已启动的每个模拟器上运行普通 Worker 的入门流程：

```sh
CONSUMER_VERSION=0.1.5 npm run test:events:native:prepare --prefix demo
node demo/tests/experiments/published-package/native.mjs ios <simulator-uuid>
node demo/tests/experiments/published-package/native.mjs android <emulator-serial>
```

依次执行这些命令：消费者会共享其生成的 Web 目录。准备工作环节会验证 npm 文件的 SHA-512 完整性，并记录归档文件的 SHA-256 哈希值。原生构建过程会导入已安装的 Vite 插件和运行环境，并拒绝来自采购流程中的 SDK 模块。测试环节会仅进行一次初始渲染、链接导航以及表单提交操作，同时会对本地 HTTPS Workers 后端进行 POST/303/GET 请求测试。测试过程中不会联系生产服务。

这些证据被保存在 `artifacts/validation/published-<version>/onboarding/` 目录下。`elapsedFlowMs` 指标用于衡量整个流程的完成时间，并非用于评估启动过程的性能。`documentReadyMs` 则是文档加载时间的指标，而 `bundleBytes` 则涵盖了生成的 Web 资源，不包括原生应用二进制文件。[published-package fixture](../demo/tests/experiments/published-package/README.md) 文档中详细说明了相关的测试方法和验证标准。
