---
title: "事件监听器"
code: []
scrollActiveLine: []
sourceRevision: "0654fb38a5aa55cb46f4574a2420fdad5a451ddd4a7fa1e7b6cc3cd7e5b337a3"
---
默认通过结果事件接收结果。每次 JavaScript 应用启动时注册一次应用级结果监听器，尽早在启动过程中完成，并确保早于 Stripe 界面的展示。可在 `main.ts`、应用初始化器或启动时初始化的单例服务中注册。

```ts
import {
  ApplePayEventsEnum,
  GooglePayEventsEnum,
  PaymentFlowEventsEnum,
  PaymentSheetEventsEnum,
  Stripe,
} from '@capacitor-community/stripe';

await Promise.all([
  Stripe.addListener(PaymentSheetEventsEnum.Completed, () => handleCompleted()),
  Stripe.addListener(PaymentSheetEventsEnum.Canceled, () => handleCanceled()),
  Stripe.addListener(PaymentSheetEventsEnum.Failed, (error) => handleFailed(error)),
]);
```

<!-- !::PluginListenerHandle:: -->

## Android Activity 重建

这在 Android 上尤为重要：Stripe 界面仍打开时，Activity 和 JavaScript 运行时可能被重建。新的 JavaScript 运行时必须在启动时注册监听器。

原始 JavaScript Promise 和 Capacitor 的 `PluginCall` 无法恢复。如果 Stripe 在重建后发出原生结果，插件会保留对应的结果事件，直至监听器可用。这适用于 PaymentSheet、PaymentFlow 和 Google Pay 的 `Completed`、`Canceled`、`Failed` 事件，以及 PaymentFlow 的 `Created` 事件。

如果原调用仍存在，其行为不变：Promise 正常结束，事件直接传递，不会暂存。备用机制仅在内存中转交原生结果，不会持久化；操作系统终止进程后不保证能恢复。

请在 JavaScript 运行时的整个生命周期中保留应用级结果监听器。如果还需要接收 Android 重建后的付款结果，不要在按钮处理函数中临时注册、并在页面卸载时移除监听器。

## PaymentSheet 事件

<!-- !::addListener.PaymentSheetEventsEnum:: -->

<!-- !::PaymentSheetEventsEnum:: -->

典型的 PaymentSheet 流程：

1. 在应用启动时注册结果监听器。
2. 调用 `createPaymentSheet()`。
3. 等待 `Loaded`，或处理 `FailedToLoad`。
4. 调用 `presentPaymentSheet()`。
5. 接收 `Completed`、`Canceled` 或 `Failed` 中的一个结果。

`Canceled` 表示顾客关闭了面板，应按取消处理，而非抛出错误。`Failed` 和 `FailedToLoad` 包含错误字符串。不要仅凭客户端事件履约；请使用 [webhook](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration) 在服务器上验证 Intent 状态。

## PaymentFlow 事件

<!-- !::addListener.PaymentFlowEventsEnum:: -->

<!-- !::PaymentFlowEventsEnum:: -->

典型的 PaymentFlow 流程：

1. 在应用启动时注册结果监听器。
2. 调用 `createPaymentFlow()`。
3. 等待 `Loaded`，或处理 `FailedToLoad`。
4. 调用 `presentPaymentFlow()`。
5. 先接收 `Opened`，然后接收带有 `{ cardNumber }` 的 `Created`，或接收 `Canceled`。
6. 调用 `confirmPaymentFlow()`。
7. 接收 `Completed`、`Canceled` 或 `Failed` 中的一个结果。

## Apple Pay 事件

<!-- !::addListener.ApplePayEventsEnum:: -->

<!-- !::ApplePayEventsEnum:: -->

`DidSelectShippingContact` 包含 `contact` 和 `updateId`。在 iOS 上，调用 `updateApplePaySheet`，传入该 `updateId` 和更新后的 `paymentSummaryItems`。如果 JavaScript 在 25 秒内没有响应，原生支付界面会使用上一次接受的项目，并保留当前的配送方式。Android 和 Web 均未实现 `updateApplePaySheet`。

`DidCreatePaymentMethod` 包含配送 `contact`。只有付款成功后，Apple 才会返回完整地址。

## Google Pay 事件

<!-- !::addListener.GooglePayEventsEnum:: -->

<!-- !::GooglePayEventsEnum:: -->

Google Pay 可以在 Android 系统和网页上使用。不过在 iOS 系统中并未实现该功能。
