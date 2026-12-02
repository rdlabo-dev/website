---
title: "Angular 快速入门"
code: []
scrollActiveLine: []
sourceRevision: "31a13136a38d1d16ab987fa56969eae7f70c088171a1a00de6c6acdac6fb6fd7"
---
在应用启动时初始化该插件一次即可。独立的 Angular 应用可以使用`provideAppInitializer`功能，这样初始化过程可以在 Stripe 用户界面显示之前完成。

```ts:src/app/app.config.ts
import { ApplicationConfig, provideAppInitializer } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { Stripe } from '@capacitor-community/stripe';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideAppInitializer(() =>
      Stripe.initialize({
        publishableKey: 'Your Publishable Key',
      }),
    ),
  ],
};
```

将监听器的注册结果保存在相同的启动路径中。详情请参阅[事件监听器](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners)。

## Web

请安装`stripe-pwa-elements@^5.3.0`模块，然后在 Angular 启动后调用`defineCustomElements()`函数。

```bash
npm install stripe-pwa-elements@^5.3.0
```

```ts:src/main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { defineCustomElements } from 'stripe-pwa-elements/loader';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

bootstrapApplication(AppComponent, appConfig)
  .then(() => defineCustomElements(window))
  .catch((err) => console.log(err));
```

将 `HttpClient` 以 `http` 的名称注入服务或组件；上面的 `provideHttpClient()` 会注册它。通过 Angular 的 `HttpClient` 获取 PaymentIntent 或 SetupIntent 客户端密钥时，请使用 `firstValueFrom`。通过拦截器或请求选项携带应用的身份凭据。下方 `environment.api` URL 仅用于演示响应格式；生产环境应使用自己的、要求身份验证的后端。请勿使用已移除的 `toPromise()` 辅助方法。

```ts
import { firstValueFrom } from 'rxjs';

const { paymentIntent, ephemeralKey, customer } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
    ephemeralKey: string;
    customer: string;
  }>(environment.api + 'intent', {}),
);
```
