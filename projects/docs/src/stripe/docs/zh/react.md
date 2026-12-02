---
title: "React 快速入门"
code: []
scrollActiveLine: []
sourceRevision: "32aa26135655398bbea731ceba51844e8bd7d532fd5fadf74345f4f546d53741"
---
使用 `CapacitorStripeProvider` 来封装该应用的功能。该提供程序会调用 `Stripe.initialize` 方法，检查 Apple Pay 和 Google Pay 的可用性，并在网页上注册 `stripe-pwa-elements` 相关元素。

```tsx:App.tsx
import { IonApp } from '@ionic/react';
import { CapacitorStripeProvider } from '@capacitor-community/stripe/react';

const App: React.FC = () => (
  <CapacitorStripeProvider
    publishableKey="Your Publishable Key"
    fallback={<p>Loading...</p>}
  >
    <IonApp>{/* ... */}</IonApp>
  </CapacitorStripeProvider>
);

export default App;
```

`CapacitorStripeProvider` 也接受 [Stripe Connect](https://stripe.com/docs/connect/authentication) 的可选参数 `stripeAccount`。

此提供程序只初始化 Payment。如果应用还使用 Identity、Terminal 或 Billing，需分别初始化。构建 Web 版本时，请安装兼容的对等依赖：

```sh
npm install stripe-pwa-elements@^5.3.0
```

## 使用 Stripe 客户端

使用 `useCapacitorStripe` 函数来初始化客户端对象。返回的 `stripe` 对象其实就是与 `@capacitor-community/stripe` 中的 `Stripe` 模块相同的插件实例。

```tsx
import { useCapacitorStripe } from '@capacitor-community/stripe/react';

export const PaymentSheet: React.FC = () => {
  const { stripe } = useCapacitorStripe();
  return (
    <button
      onClick={async () => {
        await stripe.createPaymentSheet({
          paymentIntentClientSecret,
          merchantDisplayName: 'App Name',
        });
        await stripe.presentPaymentSheet();
      }}
    >
      Pay
    </button>
  );
};
```

从要求身份验证的后端获取 `paymentIntentClientSecret`，参见[服务器集成](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration)。在界面中处理取消和失败，并以服务端验证过的 webhook 作为履约依据。

在应用启动过程中，会一次性注册所有监听器的回调函数，而不是在支付按钮的 handlers 中分别进行注册。详情请参阅[事件监听器](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners)。

官方的 React 演示代码可以在[capacitor-community/stripe/demo/react](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/react)中找到。
