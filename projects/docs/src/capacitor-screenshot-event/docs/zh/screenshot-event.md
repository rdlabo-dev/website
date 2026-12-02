---
title: "ScreenshotEvent"
sourceRevision: "306fa94bb99c5c34ab5ae0d12ef5c1404f1b60a32c8a4840080e34d2aa463c5e"
---
# ScreenshotEvent

`ScreenshotEvent` 监听截屏操作。请在[安装](/docs/readme#installation)后调用。在 `startWatchEvent` 之前注册 `addListener`，避免错过第一次截屏。在需要通知期间保持监听，并在真机上截屏以确认收到事件；离开或销毁页面时停止监听并移除句柄。

## 监听的生命周期

```ts
import { ScreenshotEvent } from '@rdlabo/capacitor-screenshot-event';
import type { PluginListenerHandle } from '@capacitor/core';

let handle: PluginListenerHandle | undefined;

const start = async () => {
  if (handle) return;
  handle = await ScreenshotEvent.addListener('userDidTakeScreenshot', () => {
    console.log('Screenshot was taken');
  });

  await ScreenshotEvent.startWatchEvent();
  // 在设备上手动截屏，并确认监听器会运行。
};

const stop = async () => {
  await ScreenshotEvent.removeWatchEvent();
  await handle?.remove();
  handle = undefined;
};
```

页面变为活动状态时调用 `start`，离开或销毁页面时等待 `stop` 完成。注册监听器后不要立即移除。

监听器和监听方法的签名见 [API](/docs/api)。
