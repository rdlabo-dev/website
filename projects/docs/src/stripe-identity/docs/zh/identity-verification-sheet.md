---
title: "Identity Verification Sheet"
code: ["identity-verification-sheet/example.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{"example.ts":[1,1]}},{"id":"监听结果","activeLine":{"example.ts":[5,18]}},{"id":"获取会话凭据","activeLine":{"example.ts":[31,34]}},{"id":"初始化-web-平台","activeLine":{"example.ts":[27,31]}},{"id":"创建并展示面板","activeLine":{"example.ts":[34,42]}},{"id":"处理-failedtoload","activeLine":{"example.ts":[18,27]}},{"id":"处理-verificationresult","activeLine":{"example.ts":[5,18]}},{"id":"错误与取消","activeLine":{"example.ts":[5,18]}}]
sourceRevision: "b9dbc38cece1aeb06ec6edc39a25ef22c92933931471124f8a9b809f6bddc9c8"
---
Stripe Identity 在 iOS 和 Android 上通过原生面板验证身份证件，在 Web 上通过 Stripe.js 验证，应用代码仍使用 Capacitor。

插件支持 iOS、Android 和 Web。原生平台使用 `verificationId` 和 `ephemeralKeySecret` 展示 Stripe 的 Identity Verification Sheet。Web 则在 `initialize` 之后用 `clientSecret` 调用 `verifyIdentity`。

## 监听结果

在应用启动阶段注册一次结果监听器，并在调用 `present()` 前完成注册。原生面板打开期间，Android 可能重建 Activity 和 JavaScript 运行时。尽早注册可避免错过已发送的结果。

监听器应与应用级持有者保持相同生命周期，例如 `main.ts`、应用初始化器或启动时初始化的单例服务。不要在 `present()` 返回后立即移除它。在 Android 上，面板一经展示 `present()` 就会完成，而结果稍后才通过 `VerificationResult` 发出。

`Completed`、`Canceled` 和 `Failed` 是通过 `IdentityVerificationResult.result` 传递的结果值，并非各自受支持的 `addListener` 重载。请注册 `IdentityVerificationSheetEventsEnum.VerificationResult`，然后检查 `result`。

<!-- !::IdentityVerificationSheetEventsEnum:: -->

原生平台使用内存暂存待传递的结果。如果操作系统终止进程，不保证可以恢复该结果。

## 获取会话凭据

在后端使用 Stripe 私密密钥创建 VerificationSession，再为此会话创建临时密钥，仅返回可安全交给客户端的字段。

官方测试服务器（`POST /identify`）会创建一个`document`类型的 VerificationSession 对象，同时生成一个以`{ verification_session: session.id }`为键的临时密钥，密钥的版本为 Stripe API 的`2022-11-15`版本。服务器会返回以下字段。在测试环境中，保留了旧的拼写方式`verficationSessionId`；请将其映射到插件选项中的`verificationId`字段。

| 响应字段         | 来源                              | 插件的 `create` 选项 |
| ---------------------- | ----------------------------------- | ---------------------- |
| `verficationSessionId` | `VerificationSession.id`            | `verificationId`       |
| `ephemeralKeySecret`   | `EphemeralKey.secret`               | `ephemeralKeySecret`   |
| `clientSecret`         | `VerificationSession.client_secret` | `clientSecret`         |

在您的后端系统中，请使用一个名称明确的响应字段`verificationId`，例如：

```ts
const session = await stripe.identity.verificationSessions.create({
  type: 'document',
});
const ephemeralKey = await stripe.ephemeralKeys.create(
  { verification_session: session.id },
  { apiVersion: '2022-11-15' },
);

return {
  verificationId: session.id,
  ephemeralKeySecret: ephemeralKey.secret,
  clientSecret: session.client_secret,
};
```

请将 Stripe 私密密钥保留在服务端。Capacitor 应用只应接收可发布密钥（用于 Web 上的 `initialize`）以及 `verificationId`、`ephemeralKeySecret` 和 `clientSecret`。切勿将 `STRIPE_SECRET_KEY` 放入客户端、原生二进制文件或前端构建产物。

设备上的 `Completed` 仅表示用户已完成证件上传，VerificationSession 随后进入处理中状态。请在服务器上通过 `identity.verification_session.verified`、`identity.verification_session.requires_input`、`identity.verification_session.processing`、`identity.verification_session.canceled`、`identity.verification_session.redacted` 等 Identity webhook 核实正式结果。参见[处理验证结果](https://docs.stripe.com/identity/handle-verification-outcomes)。

## 初始化 Web 平台

仅 Web 平台需要 `initialize`，它会使用可发布密钥加载 Stripe.js。原生平台的 `initialize` 不使用该密钥即可正常完成。

<!-- !::initialize:: -->

## 创建并展示面板

将后端字段传给 `create`，然后调用 `present()`。

- **iOS 和 Android** 均需提供 `verificationId` 和 `ephemeralKeySecret`。缺少任一值都会导致 `create` 被拒绝并触发 `FailedToLoad`。
- **Web** 仅使用 `clientSecret`。原生平台会忽略 `clientSecret`，在仅面向原生平台的构建中可以省略；如果同一代码也在 Web 上运行，请将其包含在内。
- 请勿从`@capacitor-community/stripe-identity`包中导入`CreateIdentityVerificationSheetOption`或`InitializeIdentityVerificationSheetOption`这两个类。因为这些选项类型并未被重新导出来供使用。

<!-- !::create:: -->

<!-- !::CreateIdentityVerificationSheetOption:: -->

<!-- !::present:: -->

`present()` 返回 `Promise<void>`，不会返回 `IdentityVerificationResult`。请从 `VerificationResult` 监听器读取结果。

## 处理 FailedToLoad

如果 `create` 无法构建验证界面，将发出 `FailedToLoad` 事件。`create` 的 Promise 也会以相同的错误消息拒绝。

原生平台缺少 `verificationId` 或 `ephemeralKeySecret` 时会触发此事件（Android 的消息是 `Invalid Params. This method require verificationId or ephemeralKeySecret.`；iOS 的内容相同，但 `this` 使用小写）。如果 `Info.plist` 中缺少应用主图标对应的键，iOS 也会触发此事件。

监听器类型为 `StripeIdentityError`。iOS 传递 `{ message }`；Android 目前将文本以字符串形式放在 `error`。请同时处理监听器事件和 `create` 返回的 Promise 被拒绝的情况。

Web 端的 `create` 始终触发 `Loaded`，不验证 `clientSecret`。Web 端 `present` 会抛出 `Stripe is not initialized.` 或 `clientSecret is not set.`，而不是 `FailedToLoad`。

<!-- !::StripeIdentityError:: -->

## 处理 VerificationResult

`IdentityVerificationResult.result`的值可以是`IdentityVerificationSheetResultInterface`接口中定义的三种状态：`Completed`、`Canceled`或`Failed`。

| `result`    | 含义                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `Completed` | 用户已提交证件，验证仍在进行。请等待 webhook 通知。                                                     |
| `Canceled`  | 用户已关闭该页面。请允许他们再次尝试。在网页上，这对应的代码是 Stripe.js 中的`session_cancelled`。                                   |
| `Failed`    | 传输失败。请读取`error.message`字段的内容并展示它。原生平台会发送本地化的错误信息；而网页则会将 Stripe.js 产生的错误信息展示出来。 |

`Failed` 结果包含 `error`。请勿注册 `addListener(IdentityVerificationSheetEventsEnum.Completed)`、`Canceled` 或 `Failed`。这些枚举成员表示结果，不能用作监听的事件名称。

<!-- !::IdentityVerificationResult:: -->

<!-- !::IdentityVerificationSheetResultInterface:: -->

## 错误与取消

用户主动取消不属于崩溃。请保留已注册的监听器，并允许再次执行 `create` / `present` 流程。

`present()` 在各平台的行为有所不同：

- **Android** 在验证界面显示时兑现 Promise。之后通过 `VerificationResult` 报告 `Completed`、`Canceled` 或 `Failed`，结果在被读取前保留在内存中。如果展示时抛出错误，Promise 会被拒绝。
- **iOS** 会等待验证界面关闭，发出 `VerificationResult`，然后兑现 `present()` 的 Promise。
- **Web** 模块正在等待 `verifyIdentity` 函数的执行。如果过程中出现取消或失败的情况，将会通知 `VerificationResult` 接口，并进行相应处理。如果缺少 `initialize` 或 `clientSecret` 参数，则会导致请求被拒绝。

`present()` 成功返回并不代表验证成功。始终根据 `verification.result` 的值决定下一步操作。
