---
title: "API"
sourceRevision: "d179539904ee32dc277d263f4f01a6f54bd3a81ba0b386d6f2fbb05f61b11add"
---
这是`@rdlabo/ionic-angular-kit` v22.0.8 的公共入口点地图。相关的指南页面详细描述了各个 API 的功能生命周期以及集成要求；而此页面则指明了每个 API 属于哪个包路径。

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

## 可选入口点

#### `module` @rdlabo/ionic-angular-kit/offline

离线存储库、同步副本、待发送邮件列表、请求策略、模式设置、身份识别相关接口以及恢复功能接口。可以使用`provideOffline`或其相关接口作为组件的根节点。

`OfflineStorageLifecycle`和`OfflineStorageGenerationChangedError`用于管理可一次性使用的存储资源。详情请参阅[离线和实时存储](/docs/offline-realtime)。

#### `module` @rdlabo/ionic-angular-kit/offline/storage-generation

`inspectOfflineStorageGeneration`功能用于检查启动时的存储标记，而无需立即加载离线的运行环境。

#### `module` @rdlabo/ionic-angular-kit/forms

使用 `KitIonicFormField`、`provideKitIonicSignalForms`、`kitDefaultSignalFormErrorMessage`、`KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER` 和 `KitSignalFormErrorMessageResolver` 将 Angular 22 Signal Forms 适配到 Ionic 控件。请参阅[表单](/docs/forms)。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase

Firebase 认证服务支持多种类型的登录、注册、链接账户、重新认证、验证、密码管理以及账户更新功能。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/apple

Apple 的登录功能以及用于关联用户信息和选项类型的工具。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/facebook

Facebook 登录、关联账户以及注销功能的辅助工具，包括相应的响应机制和选项类型。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/google

Google 的弹出式登录功能/原生登录方式、Firebase 的会话链接功能，以及用于处理用户注销操作的辅助功能，还包括相关的响应类型和选项类型说明。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/social

**已弃用，为兼容性保留。** 提供 Apple 和 Facebook 社交身份验证辅助函数以及相应的响应与选项类型。建议使用各提供方的专用入口；此组合入口需要同时安装两个插件。

#### `module` @rdlabo/ionic-angular-kit/app-update

`provideKitAppUpdate`和`KitAppUpdateService`用于协调 Angular 的缓存更新工作。

#### `module` @rdlabo/ionic-angular-kit/live-update

设置`provideLiveUpdateReadiness`参数，以协调 Live Update 功能的启动准备过程。

#### `module` @rdlabo/ionic-angular-kit/printer

PDF 格式布局设置、从 DOM 格式转换为 PNG 格式、预览功能、下载功能、旋转功能、纸张尺寸设置，以及 Brother 打印机的相关设置辅助工具。

#### `module` @rdlabo/ionic-angular-kit/review

用于原生审核提示的`kitRequestReview`和`KitRequestReviewOptions`接口。

#### `module` @rdlabo/ionic-angular-kit/theme

用于保存主题选择的参数包括：`provideKitTheme`、`KitThemeController`、`KitThemeConfig`以及`KitThemeMode`。
