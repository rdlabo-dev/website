---
title: "可选功能"
sourceRevision: "2523f6f570b57cfdeb738b3da67afb5b275eb11e9efb4e408385bd4547106083"
---
这些可选功能使用了额外的入口点，因此它们的原生插件和 SDK 不会进入那些不使用这些功能的应用中。

## Web 应用更新

在启动过程中，来自 `/app-update` 的 `provideKitAppUpdate()` 方法会先检查 Angular 服务-worker 版本是否完整。这种阻塞策略适用于那些更重视保留所有正在进行中的操作，而不是进行缓慢的版本检查的应用。

那些能够预先加载所有可执行程序的应用，可以选择进行非阻塞式的启动检查。

```ts
provideKitAppUpdate({ strategy: 'background' });
```

现有的后台策略仅在 Angular 完成第一次渲染之前进行数据加载。而后续的更新则会在下一次自然页面加载时再进行，这样用户的输入就不会被丢弃。

应用可以选择使用独立的`confirm`策略，以实现用户可控制的即时更新。该提示会在第一次渲染之后出现，并且处于 Angular 框架的上下文中。在跨越异步边界之前，应同步解决所有依赖关系。如果返回`true`，则系统会重新加载完整的下载版本；如果返回`false`，则会将数据保留到下一次自然页面加载时再处理；如果返回`undefined`，则会在之后尝试重新加载，因为可能无法显示该提示（例如，当另一个警报处于活动状态的情况下）。

```ts
provideKitAppUpdate({
  strategy: 'confirm',
  promptForUpdate: () =>
    inject(KitOverlayController).tryAlertConfirm({
      header: 'The latest version is ready',
      message: 'Reload now to update?',
      okText: 'Reload and update',
    }),
});
```

这两种非阻塞策略都不会调用`activateUpdate()`函数，因此可以避免将正在运行的 shell 与来自另一个版本的延迟数据块混合在一起。对于无法恢复的启动过程，会再次尝试使用`ngsw-bypass`机制；同时，当前的历史状态以及离线安全机制也会被保留下来。

## 主题与评价

`provideKitTheme()`和`KitThemeController`会保存用户的偏好设置，会根据`prefers-color-scheme`选项来设置主题，同时可以切换应用提供的颜色方案，并同步 Android 系统的状态栏显示效果。

```ts
provideKitTheme({
  storageKey: 'theme',
  darkClasses: ['ion-palette-dark'],
  lightClasses: ['ion-palette-light'],
});
```

从 `/review` 导入 `kitRequestReview()` 函数，用于在每个应用定义的窗口内最多调用一次进行原生评论操作。在网页环境中，这个函数的执行效果相当于空操作而已。

## 打印机

`/printer` 这个入口点包含了一些辅助功能，比如将 DOM 数据转换为 PNG 图片、图片旋转处理、 Brother 打印机设置管理、多页标签布局处理，以及 PDF 格式的生成功能。而调用此功能的应用则负责处理纸张选择、加载界面、数据存储、数据传输等相关操作，同时还负责复制策略的管理。

## Firebase 身份验证

`/auth-firebase` 这个入口点通过 `provideKitFirebase()` 函数来初始化 `firebase/auth` 模块。该模块提供了 `KIT_FIREBASE_AUTH` 变量以及一些辅助函数，如 `kitSignIn`、`kitSignUp`、`kitSignOut`、`kitResolveAuthStatus` 和 `kitReauthWithRetry`。

Kit 不负责显示 UI。应用通过钩子处理加载状态、导航和错误展示。各社交身份提供方拥有独立的 `/auth-firebase/apple`、`/auth-firebase/facebook` 和 `/auth-firebase/google` 入口，因此每种提供方只需自己的可选插件。组合入口 `/auth-firebase/social` **已弃用，仅为向后兼容保留**。请分别将其中的 Apple 与 Facebook 导入迁移到 `/apple` 和 `/facebook`。

该兼容性处理程序仍然能够加载 Apple 和 Facebook 的插件。这些插件的功能保持不变，而现有的 Apple 响应对象也仍然具有兼容性。

社交登录辅助函数在 `before` 执行前记录当前 Firebase 用户，并在异步操作前后检查身份。成功钩子收到的 `user` 就是经过身份验证的那个用户，可用它将后端请求绑定到同一会话。如果同一 `Auth` 上并发发起 Apple、Facebook 或 Google 流程，后发调用会在其 `before` 钩子或 SDK 调用开始前通过 `error('other', error)` 被拒绝，并返回 `status: false`。清理期间仍保持互斥。不同的 `Auth` 实例相互独立。

这些应用还需要协调电子邮件/密码认证、注销操作，以及直接与 Firebase 进行通信。在这个 JavaScript 环境中，该功能主要用于管理辅助工具；它无法取消已经开始的 Firebase 请求，也无法撤销已完成的服务链接操作，也无法在另一个浏览器标签页中保存更改。

如果 `before`、凭据交换或 `success` 失败，会执行错误钩子并返回 `status: false`。`finally` 始终执行，包括调用重叠的情况。`error` 或 `finally` 抛出的错误会使 Promise 被拒绝。各钩子负责自行清理界面状态。

Apple 产品的用户需要在安装`@capawesome/capacitor-apple-sign-in`（`>=0.1.4 <1`）之后，再运行`npx cap sync`。在更换为`@capacitor-community/apple-sign-in`之后，还需要进行这样的操作。这种原生依赖项的迁移在使用已不再被支持的 `/social` 入口点时同样适用；其导入方式和响应类型仍然保持兼容。如果需要对原生插件进行更改，则需要生成一个新的原生二进制文件。

在 iOS 上，Apple 辅助函数使用原生登录；在 Web 上，使用 Firebase 弹窗。此辅助函数未提供 Android Service ID 和重定向配置。Capawesome 的类型化错误 `SIGN_IN_CANCELED` 会被识别为取消；其他原生错误仍被视为操作失败。原生 `idToken` 映射到已有的 `identityToken` 响应字段。在 Web 上，`authorizationCode` 为 `null`，弹窗访问令牌则通过 `accessToken` 单独返回。

## Live Update

来自 `/live-update` 的 `provideLiveUpdateReadiness()` 函数在调用 Capawesome 的 `LiveUpdate.ready()` 方法之前，会等待 Angular 环境稳定下来、第一个路由完成处理，以及动画效果完成播放。在网页环境中，这个函数实际上并不执行任何操作。

Live Update 只替换现有原生应用中的 Web 层。原生代码、Capacitor 配置或插件版本发生变化时，需要重新构建并提交应用商店版本，同时为新构建号创建专用渠道。
