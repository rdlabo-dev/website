---
title: "嵌入原生应用"
sourceRevision: "6a9d6426c879d890930515839872ba93b7af21a21e49f6f7798aa44b45619112"
---
# 将 Workers 界面嵌入现有原生应用

在现有 UIKit、SwiftUI 或 Android 应用的页面中加入 Workers 页面。原生应用可以保留原有入口、导航和根页面，复用 Workers 路由，并在 SDK 的 WebView 中渲染。

选择 [iOS](#ios) 或 [Android](#android) 查看原生端设置步骤。两者都采用下文的[共用 Web 构建](#shared-web-build)及相同的运行时选项。如果是新建移动应用或需要一般用途的原生插件，请使用 [Capacitor 集成](integration.md)。

在 Web 项目中构建资源，向应用添加原生 SDK，再通过原生 API 打开和关闭 Workers 页面。SDK 会自行解析 Capacitor 依赖，原生应用无需配置 Capacitor 或执行其 CLI 命令。

**0.1.7：**安装 `cf-workers-native@0.1.7` 及配套的[原生依赖](#dependency-setup)。Android 要求 WebView 支持 `MULTI_PROFILE`。JavaScript 包与原生 SDK 应使用同一版本。

## 共用的 Web 构建

Workers 应用使用与 cf-workers-native 相同的 Worker 源码、选项和 [Vite/esbuild 构建配置](build-setup.md)。按目标平台选择入口：

```ts
import { workersIOS } from "cf-workers-native/ios";

const app = workersIOS({
  baseURL: "https://worker.invalid",
  render: "/",
});
await app.ready;
```

对于 Android，从 `cf-workers-native/android` 导入 `workersAndroid`，并使用相同的选项。这两个入口均返回 `ready`、`execution`、`drain()` 和 `dispose()`，并会在原生页面关闭时释放 Worker 运行时。请完整保留生成的资源目录，包括清单和运行时代码块。在 Web 项目或 CI 中构建 Web 资源；原生项目不需要 npm、`node_modules`、Capacitor CLI 命令或 `capacitor.config.*`。

为每个目标平台构建一个小型 Web 入口。例如，在 `src/main.ts` 中使用上文的 `workersIOS` 初始化代码，并在项目根目录中添加以下 `index.html`：

```html
<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

为移动端单独配置 Vite：

```ts
// vite.mobile.config.ts
import { defineConfig } from "vite";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";

export default defineConfig({
  plugins: [workersCapacitorPlugin({ worker: "./src/worker.ts" })],
  build: { outDir: "dist-mobile" },
});
```

在 Web 项目中运行 `npx vite build --config vite.mobile.config.ts`。三个宿主都使用名为 `workersCapacitorPlugin` 的插件。默认执行策略会让 Worker 在远端运行，请将 `https://worker.invalid` 替换为已部署的 Worker 源站地址。有关生成的 Worker 入口与公开资源，请参阅[框架指南](build-setup.md#frameworks)。在 Android 构建入口中使用 `workersAndroid`，并分别保存各目标平台的输出。

将含 `index.html` 在内的**整个**输出目录打包进原生应用。不要将此构建指向云端部署的输出目录，也不要将此插件添加到 Cloudflare 构建中。本地路由权限与远程身份验证选项和 [Capacitor](integration.md) 相同。SDK 会启动打包好的入口；`render: "/"` 指定最初显示的 Worker 页面。`ready` 表示运行时已初始化，页面的脚本和图片可能仍在加载。

## 设置依赖项

只有一个 npm 包，即 `cf-workers-native`。其 `/ios`、`/android` 和 `/capacitor` 都是子路径导入，并非独立的 npm 包。包根目录不提供可直接导入的运行时入口。`WorkersIOS` 是 SwiftPM 产品，而 `io.github.rdlabo:cf-workers-native-android` 是 Android Maven 构件。

在 Web 项目中安装 npm 上的 Preview 版本。`latest` 标签也可能指向 0.x Preview 版本：

```sh
npm install --save-exact cf-workers-native@0.1.7
```

请使用以下配套依赖。npm 0.1.7 与 SwiftPM `v0.1.7` 对应同一个发布提交。对于 Capacitor，npm 包已包含匹配的 Android 原生实现。独立的 Android SDK 则以同一版本号单独发布到 Maven Central：

| 组件  | 依赖项                                         |
| ---------- | -------------------------------------------------- |
| JavaScript | `cf-workers-native@0.1.7`                          |
| iOS        | SwiftPM 标签 `v0.1.7`，产品 `WorkersIOS`         |
| Android    | `io.github.rdlabo:cf-workers-native-android:0.1.7` |

在本地开发 SDK 时，从对应版本的源码生成 JavaScript 包压缩文件：

```sh
# 在 SDK 的本地仓库中执行：
npm install
npm pack

# 在 Web 项目中执行：
npm install /path/to/cf-workers-native/cf-workers-native-0.1.7.tgz
```

`npm pack` 会通过 `prepack` 运行构建；上文的文件名对应当前源码版本。请安装生成的压缩包，直接安装检出的源码目录会创建指向 SDK 源码树的符号链接，导致位于该目录中的应用可能出现递归路径。iOS Swift 包与 Android 发布构件应使用同一 Git 修订版本。已发布的 `workers-capacitor@0.1.1` 不提供这些入口。

从旧 npm 包迁移时，请先移除 `workers-capacitor` 依赖，再安装 `cf-workers-native`。请参阅[迁移步骤](integration.md#migrating-from-the-old-npm-package)。Web 项目中只需保留更名后的包。

原生项目仅使用生成的资源与原生依赖。源码仓库使用的 npm 和构建工具应留在 Web 构建环境或 CI 中。

## iOS

将 `https://github.com/rdlabo-dev/cf-workers-native` 添加为 Swift 包，为 npm 0.1.7 固定使用 `v0.1.7` 标签（从源码构建时，使用相应的修订版本），并选择 `WorkersIOS` 产品。原有的 `v0.1.2` 标签早于包更名，本次发布应使用 `v0.1.7`。原生依赖的工具链要求 Xcode 26 / Swift 6.2 或更高版本。将生成的资源作为文件夹资源（例如 `WorkerWeb`）添加到应用，然后在主 actor 上从该目录创建控制器：

```swift
import WorkersIOS

let assets = Bundle.main.resourceURL!.appendingPathComponent("WorkerWeb")
let workers = try WorkersViewController(assets: assets)
workers.onStartupError = { message in
    // 在现有的原生页面中显示错误。
    print(message)
}
```

使用标准的 UIKit 子控制器容器机制，或从现有页面呈现此控制器。移除或关闭控制器之前，先等待关闭操作完成：

```swift
try await workers.close()
```

即便 JavaScript 清理失败，关闭操作仍会释放资源。请在应用中按需报告清理错误。已关闭的控制器无法复用，再次打开 Workers 页面时应创建新的控制器。

使用 SwiftUI 时，应在整个视图生命周期中持有控制器，并嵌入 `WorkersView(controller: workers)`。用于桥接 UIKit 的视图被拆除时会关闭控制器。SDK 自带 Capacitor 配置并会注册 Workers 插件，应用无需注册插件或替换应用代理。

Worker 启动失败时，SDK 会释放嵌入的运行时，并通过 `startupError` 和 `onStartupError` 报告错误。SDK 不会弹出或替换应用的原生导航页面。控制器首次出现后，启动必须在 30 秒内完成。该超时机制也能发现入口脚本缺失或损坏、导致 JavaScript 无法报告错误的情况。显式关闭会取消待发送的启动通知。

## Android

将 SDK 发布的 Android Maven 构件添加到应用的依赖项，并将生成的 Web 目录放在 `src/main/assets/` 下，例如 `worker-web`。Maven 会解析 Capacitor 及其他原生依赖。请将 `io.github.rdlabo:cf-workers-native-android:0.1.7` 与 npm 0.1.7 配套使用；旧 Maven 构件不能代替对应版本的原生桥接实现。本地开发 SDK 时，请使用匹配的源码版本和[本地发布流程](development.md#android-maven-publication)。使用 Java 21 与 Android SDK 36，并让 `ANDROID_HOME` 指向已安装的 SDK。在应用的依赖仓库中添加 `google()` 和 `mavenCentral()`。Groovy 依赖声明如下：

```groovy
dependencies {
    implementation 'io.github.rdlabo:cf-workers-native-android:0.1.7'
}
android {
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_21
        targetCompatibility JavaVersion.VERSION_21
    }
    packaging.resources {
        excludes += 'META-INF/INDEX.LIST'
        merges += 'META-INF/io.netty.versions.properties'
    }
}
```

资源规则会合并原生网络依赖项的元数据。有关本地 SDK 开发和发布验证，请参阅[独立的 Android 示例应用](../demo/tests/native-embedding/android/README.md)。将生成的目录保存在 `src/main/assets/worker-web/`，并确保 `index.html` 位于该目录的第一层。

在现有 Activity 中打开由 SDK 管理的页面：

```java
import jp.rdlabo.workerscapacitor.WorkersNative;

if (WorkersNative.isSupported()) {
    WorkersNative.open(this, "worker-web");
} else {
    // Show an unsupported-WebView message in your existing native UI.
}
```

现有 Activity 仍可继承 ComponentActivity。SDK 自行管理其 AppCompatActivity 和 WebView，应用无需更改父类、初始化 Capacitor 桥接或注册 Workers 插件。

设备上安装的 Android WebView 必须支持 AndroidX WebKit 的 `MULTI_PROFILE`。如果不确定设备是否支持，在提供该页面前应调用 `WorkersNative.isSupported()` 检查。若不支持，`open()` 会抛出 `UnsupportedOperationException`；更新设备的 WebView 后可能可以启用此功能。

SDK 使用独立的持久化 WebView 配置文件来管理 cookie、存储和 Service Worker 路由。宿主已有的会话 cookie、Java `CookieHandler` 和 Service Worker 客户端会保持原状。SDK 的 cookie 与宿主隔离，并会在多次打开 SDK 页面之间保留。此宿主不注册 Capacitor 的应用级核心插件。

同一时间只能打开一个 SDK 页面。Activity 重建时会等旧运行时释放所有权后再启动新的运行时。启动须在 30 秒内完成，启动失败或超时将关闭 SDK 页面并返回原有 Activity。

## 兼容性

使用上文列出的兼容 JavaScript 与原生依赖组合；从源码构建时应使用相应的修订版本。新的宿主沿用 cf-workers-native 原有的运行时和构建工具，不会修改 Cloudflare 部署的输入，也不会另外部署远程 Worker。

如果需要一般用途的原生插件，请使用现有的 [Capacitor 集成](native-rendering-api.md)。这些嵌入式宿主提供 Workers 界面以及连接其运行时的能力。

## 验证

在宿主应用中验证真实用户流程，包括打开页面、导航、表单提交、身份验证、关闭和重新打开。在 iOS 上测试 UIKit 移除控制器或 SwiftUI 拆除视图，在 Android 上测试屏幕旋转和 Activity 重建。确认宿主原有的会话和 WebView 流程仍可使用。Android SDK 的 cookie 存储在独立配置文件中，宿主 WebView 的登录状态不会自动传入 SDK。继续使用 Worker 既有的身份验证与授权机制，详见[安全指南](integration.md#5-security-the-device-is-not-a-trusted-server)。

独立的 [iOS 示例应用](../demo/tests/native-embedding/ios/README.md)和 [Android 示例应用](../demo/tests/native-embedding/android/README.md)提供了可重复的 SDK 验收检查，覆盖启动失败、入口脚本缺失，以及超过启动期限后已成功启动的应用能否持续正常运行。这些检查在模拟器中进行，未验证真机行为或测量 WebView 的内存释放情况。Capacitor 演示中对通用框架的验收，也不代表所有框架流程都已在这些嵌入式宿主中测试。
