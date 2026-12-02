---
title: "事件"
sourceRevision: "0f94c0638e355bf3f97442921a09ae128fba8ac88d31b809b3c58846f4e46bec"
---
# 事件

监听打印机发现与打印结果。请在[搜索](/docs/search)和[打印](/docs/print)之前注册监听器，避免错过首个事件。

```typescript
import type { PluginListenerHandle } from '@capacitor/core';
import { BrotherPrint, BrotherPrintEventsEnum } from '@rdlabo/capacitor-brotherprint';

const handles: PluginListenerHandle[] = [];

const registerPrintListeners = async () => {
  handles.push(
    await BrotherPrint.addListener(BrotherPrintEventsEnum.onPrinterAvailable, (printer) => {
      console.log('printer', printer.channelInfo);
    }),
  );
  handles.push(
    await BrotherPrint.addListener(BrotherPrintEventsEnum.onPrint, () => {
      console.log('onPrint');
    }),
  );
  handles.push(
    await BrotherPrint.addListener(BrotherPrintEventsEnum.onPrintFailedCommunication, (info) => {
      console.log('onPrintFailedCommunication', info);
    }),
  );
  handles.push(
    await BrotherPrint.addListener(BrotherPrintEventsEnum.onPrintError, (info) => {
      console.log('onPrintError', info);
    }),
  );
};

const removePrintListeners = async () => {
  await Promise.all(handles.map((handle) => handle.remove()));
};
```

| 事件                        | 触发时机                        |
| ---------------------------- | ------------------------------------ |
| `onPrinterAvailable`         | 已发现可连接的打印机 |
| `onPrint`                    | 打印成功                      |
| `onPrintFailedCommunication` | 无法连接打印机     |
| `onPrintError`               | 打印失败                         |

如果因图像无效、型号或端口不受支持或无法创建打印设置而导致 `printImage` 拒绝请求，插件还会发出 `onPrintError`，其中包含 `code: 0` 和说明原因的 `message`。此代码表示插件校验失败，并非 SDK 错误。如果打开打印机通道失败，插件会改为发出 `onPrintFailedCommunication`。

完整的页面示例见演示应用：

https://github.com/rdlabo-dev/capacitor-brotherprint/blob/v9.0.0/demo/src/app/home/home.page.ts

<!-- !::addListener.BrotherPrintEventsEnum:: -->

<!-- !::BrotherPrintEventsEnum:: -->

<!-- !::PluginListenerHandle:: -->

<!-- !::ErrorInfo:: -->
