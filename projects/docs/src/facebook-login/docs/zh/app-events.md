---
title: "App Events"
sourceRevision: "92118b9740e77979d9542bc5f63c871412067c2e3887dbc762ef4fdbca28468c"
---
# App Events

记录 Facebook App Events 之前，请先完成[配置](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration)。

## 平台行为

| 方法                             | Android                 | iOS       | Web       |
| ---------------------------------- | ----------------------- | --------- | --------- |
| `logEvent`                         | 支持情况               | 支持情况 | 支持情况 |
| `setAutoLogAppEventsEnabled`       | Promise 保持待处理状态 | 支持情况 | 无操作     |
| `setAdvertiserTrackingEnabled`     | 未实现         | 支持情况 | 无操作     |
| `setAdvertiserIDCollectionEnabled` | Promise 保持待处理状态 | 支持情况 | 无操作     |

## 记录事件

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

await FacebookLogin.logEvent({
  eventName: 'completed_tutorial',
  parameters: {
    content_name: 'Getting Started',
    step: 3,
  },
});
```

参数值必须是字符串或数字。其他类型不属于公开 API，原生实现会忽略。

## 自动记录的事件与广告主设置

在 iOS 上，可等待以下设置调用完成：

```ts
await FacebookLogin.setAutoLogAppEventsEnabled({ enabled: true });
await FacebookLogin.setAdvertiserIDCollectionEnabled({ enabled: true });
await FacebookLogin.setAdvertiserTrackingEnabled({ enabled: true });
```

如果 iOS 应用需要 App Tracking Transparency 授权，请在启用广告主跟踪前单独请求授权。

在 Android 上，`setAutoLogAppEventsEnabled` 和 `setAdvertiserIDCollectionEnabled` 会应用指定的值，但它们返回的 Promise 目前会一直处于待处理状态。Android 未实现 `setAdvertiserTrackingEnabled`。这三个方法在 Web 上都不执行任何操作。
