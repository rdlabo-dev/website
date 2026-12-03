---
title: "API"
sourceRevision: "89be634b5c3a66101563f143ed2e301d3358ab328d16322ba02c97c609f8ef8f"
---
这是`@rdlabo/ionic-angular-kit` v22.0.11 的公共入口点地图。相关的指南页面详细描述了各个 API 的功能生命周期以及集成要求；而此页面则指明了每个 API 属于哪个包路径。

## 核心功能

#### `module` @rdlabo/ionic-angular-kit

| API 类别     | 主要导出项                                                   | 指南                                          |
| -------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| 存储        | `KitStorageService`, `kitClearStoragePreservingKeys`                | [存储与浮层](/docs/storage-overlays) |
| 叠加层        | `provideKitOverlay`, `KitOverlayController`, `KitLoadingController` | [存储与浮层](/docs/storage-overlays) |
| 身份验证 | `provideKitAuth`，保护函数，`KitAuthAccessService`           | [身份验证与 HTTP](/docs/auth-http)     |
| HTTP           | `provideKitHttp`, `kitAuthInterceptor`, `KIT_SKIP_ERROR_NOTIFICATIONS`                              | [身份验证与 HTTP](/docs/auth-http)     |
| 实时       | `KitRealtimeConnection`, `KitRealtimeLivenessWatchdog`              | [离线与实时功能](/docs/offline-realtime) |

`KitAuthLoginExchange`和`kitPreloadAuthLoginForNavigation`共享相同的启动登录请求机制。详情请参阅[身份验证与 HTTP 协议](/docs/auth-http)。

对于带幂等键的写入，可用 `isWriteOutcomeUnknown(error)` 判断服务器是否可能已经执行了操作。`parseRetryAfterMs(error)` 会把 `Retry-After` 响应头中的秒数或 HTTP 日期换算为需要等待的毫秒数。如果响应头缺失或无效，就返回 `null`。

## 可选入口点

#### `module` @rdlabo/ionic-angular-kit/offline

提供离线存储库、同步副本、保存待发送操作的 Outbox、请求策略、数据模式、身份与恢复 API。在应用的依赖组装入口，使用 `provideOffline` 或其按功能拆分的提供者注册这些依赖。

`OfflineStorageLifecycle` 和 `OfflineStorageGenerationChangedError` 管理显式配置为可丢弃的存储代次。参见[离线与实时功能](/docs/offline-realtime)。

将前台写入移交给发件箱时，在 `EnqueueOfflineCommand` 中传入原始请求体和原来的 `commandId`。如果服务器可能已经提交了写入，请设置 `serverCommitUnknown`。用 `retryAt` 指定最早允许自动重试的时刻，单位为自 Unix 纪元起的毫秒数。重放时，如果命令正在发送或可能已经提交，`offlineCommandWithBaseRevision` 会保留原始版本号。

如果写入依赖另一聚合中更早的命令，请实现可选的 `OfflineCommandExecutor.blockedByEarlierCommands` 方法。它接收待发送的命令、其他聚合中尚未确认的先前命令，以及一个 `OfflineRepositoryReader`。请通过这个读取器查询数据，需要推迟发送时返回 true。Kit 在领取待发送命令前以及安排重试时都会检查依赖关系。

如果旧版本在收到 HTTP 408 后将命令记为永久拒绝，发件箱读取它时会将其恢复为可用同一幂等键重试的命令，并将服务器端的执行结果视为未知。

#### `module` @rdlabo/ionic-angular-kit/offline/storage-generation

`inspectOfflineStorageGeneration`功能用于检查启动时的存储标记，而无需立即加载离线的运行环境。

#### `module` @rdlabo/ionic-angular-kit/forms

使用 `KitIonicFormField`、`provideKitIonicSignalForms`、`kitDefaultSignalFormErrorMessage`、`KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER` 和 `KitSignalFormErrorMessageResolver` 将 Angular 22 Signal Forms 适配到 Ionic 控件。请参阅[表单](/docs/forms)。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase

提供 Firebase 身份验证提供者，以及用于登录、注册、关联账号、重新认证、验证、密码管理和更新账号的类型化函数。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/apple

提供 Apple 登录及账号关联的辅助函数，以及对应的响应类型和选项类型。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/facebook

提供 Facebook 登录、关联账号和退出登录的辅助函数，以及对应的响应类型和选项类型。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/google

提供 Google 弹窗登录和原生登录、Firebase 会话关联及退出登录的辅助函数，以及对应的响应类型和选项类型。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/social

**已弃用，为兼容性保留。** 提供 Apple 和 Facebook 社交身份验证辅助函数以及相应的响应与选项类型。建议使用各提供方的专用入口；此组合入口需要同时安装两个插件。

#### `module` @rdlabo/ionic-angular-kit/app-update

使用 `provideKitAppUpdate` 和 `KitAppUpdateService` 协调 Angular Service Worker 更新。

#### `module` @rdlabo/ionic-angular-kit/live-update

通过 `provideLiveUpdateReadiness` 注册提供者，协调 Live Update 的启动就绪状态。

#### `module` @rdlabo/ionic-angular-kit/printer

PDF 布局、DOM 转 PNG、预览、下载、旋转、纸张尺寸和 Brother Print 设置的辅助函数。

#### `module` @rdlabo/ionic-angular-kit/review

使用 `kitRequestReview` 请求显示原生应用内评分提示。`KitRequestReviewOptions` 是它的选项类型。

#### `module` @rdlabo/ionic-angular-kit/theme

`provideKitTheme` 提供主题配置，`KitThemeController` 管理并持久化主题选择，`KitThemeConfig` 和 `KitThemeMode` 分别是配置与模式的类型。
