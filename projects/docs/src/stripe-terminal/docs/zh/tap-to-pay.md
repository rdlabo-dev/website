---
title: "Tap to Pay"
code: ["tap-to-pay/tap-to-pay.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{"tap-to-pay.ts":[1,1]}},{"id":"平台前提条件","activeLine":{"tap-to-pay.ts":[1,1]}},{"id":"配置顺序","activeLine":{"tap-to-pay.ts":[8,11]}},{"id":"检查账户关联状态","activeLine":{"tap-to-pay.ts":[11,16]}},{"id":"交互界面配置","activeLine":{"tap-to-pay.ts":[16,23]}},{"id":"发现并连接","activeLine":{"tap-to-pay.ts":[23,36]}},{"id":"限制","activeLine":{"tap-to-pay.ts":[1,1]}}]
sourceRevision: "8556798bf4b6fcb66bd44b1bfb878f2f71b8f7ba87fe0e112750960a96a12c15"
---
Tap to Pay 功能可以在兼容的手机或平板电脑上进行非接触式支付，无需使用专门的卡片读取器。在完成[配置工作](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/configuration)并获取有效的[连接令牌](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/collect-a-payment)后，就可以使用`TerminalConnectTypes.TapToPay`了。

官方演示在 [demo/angular](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/angular) 中展示了 Tap to Pay、Internet 和蓝牙连接的用法。

## 平台前提条件

| 平台 | 支持情况 | 备注                                                                                                      |
| -------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| Android  | 是       | 设备必须支持 NFC、已授予位置权限，并满足 Stripe Tap to Pay on Android 的使用条件。`minSdkVersion` 为 26。     |
| iOS      | 是       | 支持 Tap to Pay on iPhone。检查账户关联状态需要 iOS 16.4 或更高版本。`setTapToPayUxConfiguration` 尚未实现。 |
| Web      | 否        | `discoverReaders({ type: TapToPay })` 不可用。                                                      |

设备即使满足平台最低要求，也不一定支持 Tap to Pay。请按所用 SDK 版本查阅 Stripe 最新的 [iPhone 要求及 Apple 授权配置](https://docs.stripe.com/terminal/payments/setup-reader/tap-to-pay?platform=ios) 或 [Android 设备资格要求](https://docs.stripe.com/terminal/payments/setup-reader/tap-to-pay?platform=android)。实际使用 Tap to Pay 需要符合要求的物理设备。模拟读卡器无法验证 NFC 支付，也无法确认账户资格。

在 Stripe Dashboard 中完成 Terminal 配置，并创建一个 [Location](https://docs.stripe.com/terminal/fleet/locations)。将其 `locationId` 传入 `discoverReaders`，插件会在连接 Tap to Pay 读卡器时使用该值。

Android 的 `initialize` 会请求[配置](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/configuration)中列出的位置权限。只有在发现 `Bluetooth` 或 `Simulated` 读卡器时才请求 Bluetooth 权限。Tap to Pay 的发现过程本身不请求这些权限。

## 配置顺序

1. 注册应用级监听器。
2. 使用`RequestedConnectionToken`和`setConnectionToken`方法注册一个经过认证的连接令牌提供程序，然后调用`initialize`方法。
3. 在 iOS 平台上，可以调用`isTapToPayAccountLinked`这个函数（不要缓存结果）。
4. 在 Android 上可选调用 `setTapToPayUxConfiguration`。
5. 带有`type: TerminalConnectTypes.TapToPay`以及`locationId`参数的`discoverReaders`接口。
6. 使用发现的读卡器调用 `connectReader`。
7. 像在[收款流程](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/collect-a-payment)中那样，收集并确认一个`card_present`类型的 PaymentIntent。

<!-- !::initialize:: -->

## 检查账户关联状态

`isTapToPayAccountLinked` **仅适用于 iOS**，要求 iOS 16.4 或更高版本。必须先执行 `initialize()`，为 SDK 提供连接令牌提供程序。无需连接读卡器，该调用也不会激活 NFC。

每次调用都会向 Apple 查询。不要缓存 `isLinked`。使用 Stripe Connect 时，将关联账户 ID 作为 `onBehalfOf` 传入；省略时检查 API 密钥所属的账户。

Android 和 Web 会拒绝此调用（`unimplemented` / `unavailable`）。请先检查平台，或参考官方示例处理 Android 专属 UX 配置的做法，用 `.catch()` 捕获错误。

<!-- !::isTapToPayAccountLinked:: -->

<!-- !::IsTapToPayAccountLinkedOptions:: -->

## 交互界面配置

`setTapToPayUxConfiguration` **仅适用于 Android**。在 `initialize()` 之后、`connectReader()` 之前调用。iOS 返回未实现，Web 仅记录日志后返回。

当前安装的 Android 实现支持 `colors`（`primary`、`success`、`error` 的值为 `'default'` 或 `'#FF5733'` 等十六进制颜色字符串）和 `darkMode`（`SYSTEM`、`DARK`、`LIGHT`）。TypeScript 虽然声明了 `tapZone` 字段，但此插件当前使用的 Android Terminal SDK 不会应用该字段。

<!-- !::setTapToPayUxConfiguration:: -->

<!-- !::TapToPayUxConfiguration:: -->

<!-- !::TapToPayColorScheme:: -->

<!-- !::TapToPayColor:: -->

<!-- !::TapToPayTapZone:: -->

<!-- !::TapToPayDarkMode:: -->

## 发现并连接

使用 `TerminalConnectTypes.TapToPay` 和 `locationId` 发现读卡器。模拟 Tap to Pay 时，应在 `initialize` 上使用 `isTest: true`，不应使用 `TerminalConnectTypes.Simulated`。

连接发现结果中的读卡器。Tap to Pay 支持 `autoReconnectOnUnexpectedDisconnect`，其默认值为 `false`。在 iOS 上，`merchantDisplayName` 和 `onBehalfOf` 会传入 Tap to Pay 连接配置。在 Android 上，请改为在 PaymentIntent 中配置这些值。

<!-- !::discoverReaders:: -->

<!-- !::connectReader:: -->

连接后，通过 `collectPaymentMethod` 和 `confirmPaymentIntent` 处理由服务器创建的 `card_present` PaymentIntent。

## 限制

- Web 无法发现或连接 Tap to Pay。
- 仅 Android 可以自定义界面颜色与深色模式；iOS 使用 Tap to Pay on iPhone 的系统界面。
- 仅 iOS 支持查询账户关联状态，每次都必须重新向 Apple 获取。
- `tapZone` 属于 TypeScript API，但当前安装的 Android SDK 尚未接入该字段。
- 读卡器的可选软件更新仍遵循[读卡器生命周期](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/reader-lifecycle)规则。不要在结账过程中安装更新。
- 请将 Stripe 私密密钥保留在服务端，并仅在服务端创建连接令牌。
