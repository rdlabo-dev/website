---
title: "身份验证"
sourceRevision: "876a29c09664c032c29acad5e4b1750831ef35bc8859978d94134a10822c3b50"
---
# 身份验证

在使用这些认证方式之前，请先完成[配置](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration)工作。

## 平台行为

| 方法                  | Android   | iOS                      | Web             |
| ----------------------- | --------- | ------------------------ | --------------- |
| `login`                 | 支持情况 | 默认使用 Limited Login | 支持情况       |
| `logout`                | 支持情况 | 支持情况                | 支持情况       |
| `reauthorize`           | 支持情况 | 支持情况                | 未实现 |
| `getCurrentAccessToken` | 支持情况 | Limited Login 令牌      | 支持情况       |
| `getProfile`            | 支持情况 | 需要 Graph 令牌   | 支持情况       |

`tracking` 登录选项仅适用于 iOS，默认值为 `limited`。在 Limited Login 模式下，iOS 返回 OIDC 身份验证令牌（JWT），不是 Graph API 访问令牌。即使设置 `tracking: 'enabled'`，插件目前也不会返回由此获得的 Graph 访问令牌。

`nonce`选项在 Android 和 iOS 系统中被使用，而在 Web 平台上则被忽略。需要传递原始的 nonce 值；各原生实现会在将 nonce 值传递给 Facebook SDK 之前对其进行哈希处理。

## 登录

只请求您的应用实际需要的权限即可。可以通过用户操作（如按钮点击）来调用`login`函数。

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

const result = await FacebookLogin.login({
  permissions: ['email'],
});

if (result.accessToken) {
  console.log('Facebook login succeeded.');
} else {
  // 操作已取消，或原生平台没有返回令牌。
  console.log('Facebook login canceled or returned no token.');
}
```

请不要记录`accessToken.token`字段的值。在 Web 平台上，如果 Facebook 无法返回有效的令牌，则登录会失败。而在 Android 和 iOS 平台上，即使登录失败，也不需要使用令牌来处理相关逻辑。

### iOS 跟踪模式与 nonce

```ts
const result = await FacebookLogin.login({
  permissions: ['email'],
  tracking: 'limited',
  nonce: crypto.randomUUID(),
});
```

后端应以 OIDC 令牌的方式验证 Limited Login 令牌。请勿将其用作 Graph API 访问令牌。

## 当前令牌

```ts
const result = await FacebookLogin.getCurrentAccessToken();

if (result.accessToken) {
  console.log('Current Facebook token is available.', {
    isExpired: result.accessToken.isExpired,
    permissions: result.accessToken.permissions,
  });
}
```

原生平台在用户已退出登录时正常返回，但不带令牌。Web 在没有已连接的 Facebook 会话时会拒绝该调用。

## 个人资料字段

```ts
const profile = await FacebookLogin.getProfile<{
  id: string;
  email?: string;
}>({ fields: ['id', 'email'] });
```

这些字段必须既在 Meta 应用允许的范围内，也已获得用户授权。结果对象仅包含 Graph API 返回的字段。在 iOS 上，此操作需要 Graph 访问令牌，默认的 Limited Login 令牌无法使用。

## 重新授权数据访问

只有 Android 和 iOS 支持重新授权。

```ts
const result = await FacebookLogin.reauthorize();

if (result.accessToken) {
  console.log('Data access was renewed.');
}
```

## 退出登录

```ts
await FacebookLogin.logout();
```

退出登录会清除由平台 SDK 管理的 Facebook 会话。
