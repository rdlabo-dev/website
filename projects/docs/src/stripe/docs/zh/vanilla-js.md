---
title: "Vanilla JS 快速入门"
code: []
scrollActiveLine: []
sourceRevision: "f0552f127c5436067c6c64745a9682837dc7ec06a915f2cde89a03f51cf8680c"
---
Web 使用名为`stripe-pwa-elements`的自定义元素。请安装与之兼容的依赖库，并在启动过程中一次性注册这些元素，确保在展示 Stripe 用户界面之前完成这一操作。

```bash
npm install stripe-pwa-elements@^5.3.0
```

```ts
import { defineCustomElements } from 'stripe-pwa-elements/loader';
import { Stripe } from '@capacitor-community/stripe';

defineCustomElements();

await Stripe.initialize({
  publishableKey: 'Your Publishable Key',
});
```

`stripe-pwa-elements`是一个模板库。如果你需要关于加载器的详细信息，请参考[Stencil 文档](https://stenciljs.com/docs/overview)。

Web 上的 PaymentSheet 和 PaymentFlow 展示银行卡模态窗口，不会渲染原生 Stripe PaymentSheet。Apple Pay 和 Google Pay 使用 Payment Request Button，要求 HTTPS。Web 会忽略多项原生专用选项，包括 `defaultBillingDetails`、`billingDetailsCollectionConfiguration`、`enableApplePay` 和 `enableGooglePay`。
