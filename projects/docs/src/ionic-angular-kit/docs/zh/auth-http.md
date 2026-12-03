---
title: "身份验证与 HTTP"
sourceRevision: "db12645e577faced6ffd2233b5e6ba1cc3d11a62239d51bc0f4840ccfdd25897"
---
## 访问权限

`provideKitAuth()`函数用于为`user`、`confirm`、`required`、`anonymous`和`unavailable`等认证状态配置相应的路由保护机制。重定向路径以及应用级效果仍然存在于应用中。`AuthService`在下面的示例中属于应用内部组件；您可以提供自己的`authState`观测值和可选的生命周期回调函数。

`KitAuthAccessService`负责记录当前会话可以执行的操作：

| 模式     | 本地副本与待发送队列 | 已认证的 HTTP 请求、实时通信与同步 |
| -------- | ------------------------ | -------------------------------------- |
| `none`   | 已阻止                  | 已阻止                                |
| `local`  | 允许                  | 已阻止                                |
| `remote` | 允许                  | 允许                                |

一个具有权威性的`required`结果已经失效，因此不应再被使用。只有`unavailable`的传输结果才能激活之前已验证过的本地会话。

```ts
import { inject } from '@angular/core';
import type { Routes } from '@angular/router';
import {
  kitRequireAuthorizedGuard,
  kitRequireConfirmingGuard,
  kitRequiredUnauthorizedGuard,
  provideKitAuth,
} from '@rdlabo/ionic-angular-kit';
import { AuthService } from './auth.service';

provideKitAuth(() => {
  const auth = inject(AuthService);
  return {
    authState: () => auth.state$,
    redirects: {
      whenAuthorized: '/home',
      whenConfirming: '/auth/confirm',
      whenNotConfirming: '/auth/signin',
      whenUnauthorized: '/auth',
    },
  };
});

export const routes: Routes = [
  { path: 'auth/signin', canActivate: [kitRequiredUnauthorizedGuard], loadComponent: () => import('./signin.page').then((m) => m.SigninPage) },
  { path: 'auth/confirm', canActivate: [kitRequireConfirmingGuard], loadComponent: () => import('./confirm.page').then((m) => m.ConfirmPage) },
  { path: 'home', canActivate: [kitRequireAuthorizedGuard], loadComponent: () => import('./home.page').then((m) => m.HomePage) },
];
```

在路由定义中可以使用`kitRequiredUnauthorizedGuard`、`kitRequireConfirmingGuard`和`kitRequireAuthorizedGuard`这些功能。当进行受保护的异步决策时，系统会暂停已发布的远程能力操作，直到当前的授权流程成功完成为止。

## 复用启动时的登录请求

`KitAuthLoginExchange<Identity, Result>` 包含一个待处理的后端登录请求。在授权过程中，可以一次性使用预加载到的结果（包括失败信息），该操作在原始导航会话持续期间有效，最长可达 30 秒。后续的授权请求会重新发起请求；这并不是权限缓存机制。

在应用的认证服务中保留一个实例。在构建请求时获取 Firebase 用户的信息，对于被替换的用户，拒绝接收相应的响应；在用户注销时调用`clear()`方法。关于提供者的资格审核、数据删除恢复、条款接受情况以及响应处理方式，均由应用自行负责。

对于在授权之前就初始化本地运行环境的应用，可以在 Firebase 准备就绪且需要重新认证账户之后，但在等待运行时初始化之前，调用`kitPreloadAuthLoginForNavigation(router, isCurrent => auth.preloadTokenLogin(isCurrent))`。如果初始化失败，可以调用其返回的清理函数来处理剩余的工作。当导航结束或被取消时，未使用的工作会被丢弃。对于那些不需要在启动过程中进行额外处理的应用来说，可以直接使用`run(identity, request)`方法。

## HTTP 策略

`provideKitHttp()`函数负责配置`kitAuthInterceptor`组件，以实现凭证注入、绕过规则、临时故障处理以及应用错误处理的机制。需要单独通过`provideHttpClient`来注册该拦截器。实际上只需要使用`getAuthHeaders`这个函数即可；其他所有功能都是可选的，且由应用自行决定是否需要使用。

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject } from '@angular/core';
import type { ApplicationConfig } from '@angular/core';
import { kitAuthInterceptor, provideKitAuth, provideKitHttp } from '@rdlabo/ionic-angular-kit';
import { AuthService } from './auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([kitAuthInterceptor])),
    provideKitAuth(() => {
      const auth = inject(AuthService);
      return {
        authState: () => auth.state$,
        redirects: {
          whenAuthorized: '/home',
          whenConfirming: '/auth/confirm',
          whenNotConfirming: '/auth/signin',
          whenUnauthorized: '/auth',
        },
      };
    }),
    provideKitHttp(() => {
      const auth = inject(AuthService);
      return {
        getAuthHeaders: async () => ({ Authorization: `Bearer ${await auth.token()}` }),
        onUnauthorized: () => auth.signOut(),
      };
    }),
  ],
};
```

自动重试仅适用于 `GET`、`HEAD`、`OPTIONS` 请求或带有 `Idempotency-Key` 请求头的请求。不带幂等键的写入不会自动重试。对于 `0`、`408`、`429`、`502`、`503` 和 `504` 这些临时错误，重试会遵循 `Retry-After` 指定的等待时间。如果指定的等待时间超过平台定时器的上限（2,147,483,647 毫秒，约 24.9 天），拦截器会停止重试并按常规流程处理错误。如果满足调用 `offlineFallback` 的条件，该函数会收到包含原始响应头的错误，并可返回替代响应。否则，错误会传递给调用方。

对于带幂等键的写入，如果响应丢失、请求超时或服务器出错，`isWriteOutcomeUnknown(error)` 会返回 true，即使后续重试收到了不同的 HTTP 状态码也一样。重试这类写入时，请沿用原来的键和请求体。

当启用离线支持功能时，需要在`kitAuthInterceptor`之前注册`offlineInterceptor`组件。在本地模式下，将不会生成凭证，也不会进行网络传输操作；不过，仍然允许使用符合要求的读取策略来访问本地副本。

### 由请求负责的错误通知

`onServerError` 用于接收 HTTP 400、409、422 和 500 错误时的服务器返回信息。对于那些由调用者自行显示错误界面的请求，可以设置公开的布尔型上下文标记 `KIT_SKIP_ERROR_NOTIFICATIONS`（默认值为 `false`）：

```ts
import { HttpContext } from '@angular/common/http';
import { KIT_SKIP_ERROR_NOTIFICATIONS } from '@rdlabo/ionic-angular-kit';

http.post('/applications', payload, {
  context: new HttpContext().set(KIT_SKIP_ERROR_NOTIFICATIONS, true),
});
```

这只会抑制以下那些用于通知用户错误情况的钩子函数：`onUnauthorized`、`onForbidden`、`onNetworkError`、`onRateLimited`、`onMaintenance`、`onServerBusy`和`onServerError`。不过，原始的错误信息仍然会被传递给调用者。这些钩子函数并不能绕过身份验证流程、停止 401 状态恢复/重试机制、改变重试或离线回退策略、防止访问权限被撤销（`onAuthAccessDenial`），也无法解决与认证头相关的错误（`onAuthError`）。
