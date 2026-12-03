---
title: "Embedded Payment Element"
sourceRevision: "48b70497c1db160b8be1d1fe17c9de48550fb098b3d212ec863eeedc2cf3a02f"
---

# 在订单页面嵌入付款方式

如果 iOS 或 Android 应用的订单摘要和付款按钮由 Web 界面呈现，可以使用 Stripe 的原生 Embedded Payment Element。用户选择付款方式时，Stripe 可能会打开原生面板，供用户填写该付款方式所需的信息。

## 安装

Payment 9.0.0 使用支持 Capacitor 9 的 WebView Native UI Engine 1.2.0。Android 和 Swift Package Manager 会自动解析相应的原生依赖。使用 CocoaPods 时，如需嵌入付款组件，还要安装匹配的本地 pod。

```sh
npm install --save-exact @webview-native-ui/engine@1.2.0
```

在 Podfile 中找到应用现有的 target，在调用 `capacitor_pods` 后添加以下两行，然后运行 `npx cap sync ios`。如果项目采用非标准目录结构，请调整这两个路径。

```ruby
pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'
pod 'CapacitorCommunityStripe/Embedded', :path => '../../node_modules/@capacitor-community/stripe'
```

## Ionic 浮层

如果 Ionic 应用会在付款方式选择器上方显示模态框、提醒框或其他浮层，请将 `@webview-native-ui/engine@1.2.0` 安装为应用依赖。在应用启动时启用一次浮层跟踪，确保在显示任何浮层之前完成。

```ts
import { enableSupportIonicOverlays } from '@webview-native-ui/engine/ionic';

enableSupportIonicOverlays();
```

## 挂载选择器并确认付款

应用只需[初始化 Stripe](initialize.md) 一次。在后端计算订单总额、创建 PaymentIntent，并返回其客户端密钥、以货币最小单位表示的金额和币种。挂载选择器时使用相同的值。

```html
<div id="payment-methods" style="min-height: 1px"></div>
<button id="pay" disabled>Pay</button>
```

```ts
import { EmbeddedPaymentElement, EmbeddedPaymentElementEventsEnum, Stripe } from '@capacitor-community/stripe';

const host = document.querySelector<HTMLElement>('#payment-methods')!;
const pay = document.querySelector<HTMLButtonElement>('#pay')!;
const listener = await Stripe.addListener(EmbeddedPaymentElementEventsEnum.Change, ({ ready, height }) => {
  pay.disabled = !ready;
  if (height) host.style.height = `${height}px`;
});
const payment = await EmbeddedPaymentElement.create(host, {
  merchantDisplayName: 'My store',
  amount: order.amount,
  currency: order.currency,
  paymentIntentClientSecret: order.clientSecret,
});

pay.onclick = async () => {
  pay.disabled = true;
  const { paymentResult } = await payment.confirm();
  showPaymentStatus(paymentResult);
};
```

等待 `create()` 完成以获取已挂载的元素，并捕获初始化错误。Change 事件的 `ready` 标志表示是否可以调用 `confirm()`。

对于 iOS 上需要重定向的付款方式，请将 `returnURL` 传给 `create()`，并将应用收到的 URL 转交给 `Stripe.handleURLCallback()`。参见 [iOS 返回 URL 设置](initialize.md#redirect-based-payment-methods-on-ios)。

在 Web 上，`create()` 返回的 Promise 会以 Capacitor 的 `UNIMPLEMENTED` 错误被拒绝。在 iOS 和 Android 上，每次只挂载一个元素，替换前先等待 `destroy()` 完成。请在调用 `create()` 之前注册 Change 监听器，以接收初始状态。

在宿主元素可见后再挂载。传入主文档中宽高都大于零的矩形块。对于空块，可使用上例中的最小高度。保持块的边与视口的坐标轴平行，并允许它按 Stripe 报告的内容高度扩展。选择器会一直挂载到关闭订单页面为止。离开页面时请释放这两项资源，即使 Ionic 会在导航时缓存页面也要释放。

```ts
await listener.remove();
await payment.destroy();
```

导航到其他文档时，原生选择器会被释放。如果应用从浏览器的往返缓存恢复付款页面，请在 `pageshow` 事件中检查 `event.persisted`，如果其值为 true，则重新挂载选择器。

确认操作通过 `paymentResult` 返回 `EmbeddedPaymentElementEventsEnum` 中的 Completed、Canceled 或 Failed，并触发相应事件。订阅 `EmbeddedPaymentElementEventsEnum.Failed` 后，可通过 `{ error }` 获取 SDK 的错误消息。

如果在等待确认期间卸载元素，确认操作的 Promise 会被拒绝，插件也会停止发送该操作的结果事件。Stripe 端仍有可能完成收款。

在 Android 上，Activity 可能会在用户进行身份验证时重建。恢复后的付款页面可能收不到确认结果。请在重建前后保留订单 ID，并在重新启用付款按钮前向后端查询原 PaymentIntent 的状态。根据实际状态将订单显示为已付款或处理中。只有后端确认订单仍需付款时，才允许用户重试。

确认结果反映的是客户端流程。请在验证 Stripe 的 webhook 后履行订单。参见[服务端集成](server-integration.md)。

## 避免应用栏遮挡选择器

如果内容会滚动到半透明页头或悬浮标签栏下方，请向 `create()` 传入 `visibleArea` 回调，返回可用矩形区域，其坐标和尺寸均以视口 CSS 像素表示。即使宿主元素静止不动，选择器的位置也会随栏的移动而调整。只有与可用区域相交的部分才能显示原生选择器并接收触摸事件。返回 `undefined` 时，则按常规方式依据视口和滚动容器的边界裁剪。

```ts
const payment = await EmbeddedPaymentElement.create(host, {
  ...paymentOptions,
  visibleArea: () => {
    const top = header.getBoundingClientRect().bottom;
    const bottom = tabBar.getBoundingClientRect().top;
    return { x: 0, y: top, width: window.innerWidth, height: Math.max(0, bottom - top) };
  },
});
```
