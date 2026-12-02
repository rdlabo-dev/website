---
title: "快速入门"
sourceRevision: "ae63d20966a0317f4311f27fb1a17d946b93c2b341d0d31831fa8fb881ae0df8"
---
# cf-workers-native

**将使用 Workers 或 Void 构建的应用带到 iOS 和 Android。**

有些用户习惯使用浏览器，有些用户更喜欢从应用商店安装应用。在 Web 应用之外提供移动版，让用户自行选择合适的平台。

## 为现有 Web 应用添加移动版

如果已有运行在 Cloudflare Workers 上的 Web 应用，就可以利用现有页面和后端构建 iOS 与 Android 应用。例如，使用 D1 表单的 Void 应用可以继续在 Workers 上运行加载器、操作和数据库逻辑，而移动应用负责显示页面，并将公开的 JavaScript 和 CSS 文件打包到应用中。

cf-workers-native 将 Workers 应用与使用 Capacitor 构建的移动应用连接起来。Capacitor 提供 iOS 和 Android 项目以及调用原生插件的能力。只需单独添加移动端构建并测试应用流程，现有 Web 应用仍可照常开发和部署到 Cloudflare。

**从这里开始：[为现有应用添加移动版](/docs/integration)。** 即使还没有原生应用也可以使用本指南。从选择 Worker 入口到在模拟器上运行页面，下面会逐步说明。

## 选择与应用相近的示例

| 现有应用                           | 推荐试用的示例                                      | 示例展示的功能                                                                |
| --------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| 由 Worker 提供的 HTML 页面           | [Hono / Express 页面](/docs/demo/rendering/README) | 移动应用内的页面导航、表单与重定向。                                    |
| 使用 D1 的 Void React Pages 应用         | [Void + D1 示例](/docs/demo/void/README)          | 服务端渲染页面、React 交互以及将数据写入 D1 的表单。                       |
| 通过 OpenNext 部署的 Next.js 应用 | [OpenNext 示例](/docs/demo/opennext/README)       | 将生成的页面与资源接入移动端构建；请留意版本和功能限制。 |

这些示例也是测试夹具。各指南列出了已验证的内容，未将示例作为客户部署案例。可从最接近自己需求的流程开始，再用自己的应用进行验证。

## 可沿用的部分与需要添加的内容

- **沿用现有页面和后端。** 可复用受支持的 HTML、链接、表单和客户端交互。D1、服务端密钥和依赖云端的逻辑仍留在 Workers 上。
- **添加移动端构建。** 将 Worker 和公开资源接入拥有独立名称和应用 ID 的 Capacitor 应用。
- **检查移动端体验。** 在应用中验证登录、导航、数据修改、重新打开应用以及网络恢复流程。
- **准备分发。** 按原生应用的流程配置签名和应用商店信息。提交到商店和接受审核仍需另行完成。

首先让请求在已部署的现有 Worker 上执行。依赖云端的页面需要网络连接，仅将客户端资源打包到应用中并不会让页面支持离线使用。如需在本地执行，请参阅[执行方式指南](/docs/cloudflare-bindings#choosing-execution)和[兼容性限制](/docs/compatibility)。

## 从所用框架入手

| Workers 应用    | 可复用的内容                                                                   | 指南                                                |
| ---------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| **Hono**               | Fetch 处理程序与 HTML 页面，包括其中的链接和表单                             | [Hono 设置](/docs/build-setup#hono)               |
| **Workers Express**    | 使用 Workers 入口的 API 处理程序与 HTML 响应                              | [Express 设置](/docs/build-setup#workers-express) |
| **Void React Pages**   | 由 Worker 渲染的页面、客户端水合与使用 D1 的表单                                 | [Void 设置](/docs/void)                           |
| **Next.js / OpenNext** | 由已部署的 Worker 提供的页面；在受支持的构建中可以指定哪些路由在本地执行 | [OpenNext 设置](/docs/opennext)                   |

各指南说明了经过测试的版本和适用范围。如果已有独立前端调用 Worker API，可保留该前端并使用[仅使用 Fetch 的集成方式](/docs/runtime#fetch-only-integration)。

## 在应用中试用

需要准备应用源码、其 Worker 构建产物，以及用于测试云端流程的 Worker URL。在 iOS 上运行需要 macOS 和 Xcode，在 Android 上运行需要 Android 开发工具。[设置指南](/docs/integration#before-you-start)给出了各平台的环境要求。

在 Web 项目中安装此包，然后按照[完整的移动端设置步骤](/docs/integration#workflow)继续：

```sh
npm install --save-exact cf-workers-native@0.1.7
```

仅安装包不会生成移动项目。指南会说明如何添加 Capacitor、配置移动端构建，并在 iOS 或 Android 上运行。第一步是在模拟器中打开一个现有页面，通过链接前往另一个页面，并成功提交一次表单或执行一次数据操作。

**所有 0.x 版本均为 Preview 版本**，包括 npm 的 `latest` 标签所指向的版本。API 可能变更。分发前请用应用的实际流程评估是否适用。从 `workers-capacitor` 升级时，请按照[迁移步骤](/docs/integration#migrating-from-the-old-npm-package)操作。

## 使用 AI 助手构建应用

打开应用仓库，将以下提示词交给 AI 助手：

```text
Read https://github.com/rdlabo-dev/cf-workers-native/blob/v0.1.8/docs/integration.md.
Add an iOS and Android version of this Workers web app using cf-workers-native@0.1.7
and Capacitor. Preserve the existing pages, backend and Cloudflare deployment configuration.
Use an existing test Worker for cloud-backed requests; ask before any cloud deployment.
Start by verifying one page, navigation and a form or data action on a simulator/emulator.
Then verify the app's authentication and main user flow, and report remaining limits.
```

如果已有应用名称、应用 ID 和测试用 Worker URL，也请一并提供。

## 已有原生应用？

在现有 [UIKit / SwiftUI 应用](/docs/native-embedding#ios)或 [Android 应用](/docs/native-embedding#android)中嵌入由 Workers 驱动的页面。这些集成使用原生 SDK，并共用同一套 Web 构建。有关配套的 npm、SwiftPM 和 Maven 版本以及 Android WebView 的要求，请参阅[依赖设置](/docs/native-embedding#dependency-setup)。

## 为用户发布做好准备

从启动到退出登录，完整走一遍实际流程：加载页面、导航、提交表单、重新打开应用，并检查断网时的行为。密钥应保留在 Worker 上，身份验证和授权也应由 Worker 执行。[集成检查清单](/docs/integration#6-verify-the-existing-application-in-capacitor)和[原生嵌入验证](/docs/native-embedding#verification)列出了需要检查的内容。

对于已有原生应用，请沿用其发布流程。对于 Capacitor 应用，请继续阅读[安全区与原生插件](/docs/native-rendering-api)。提交到应用商店和审核仍属于应用自身的发布流程。

## 了解项目并参与贡献

[文档](/docs/README) · [示例](/docs/demo/README) · [兼容性](/docs/compatibility) · [开发](/docs/development) · [参与贡献](/docs/CONTRIBUTING)

## 许可证

[MIT](LICENSE).
