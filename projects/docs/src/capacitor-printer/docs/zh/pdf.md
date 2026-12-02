---
title: "打印 PDF 和文件"
sourceRevision: "ed04f0427cf8701ea5a516aabbed9028a0e53f44648eec7996e39a89d336e7c3"
---
# 打印 PDF 和文件

为 PDF 或其他文件显示系统打印界面，仅适用于 Android 和 iOS。请在[安装](/docs/readme#installation)后调用。若要打印当前 WebView，请参阅[打印 WebView](/docs/web)。

传入应用已写入的真实本地文件路径，不要使用占位字符串。Android 支持文件路径、`file://` URL 和 `content://` URL；iOS 支持文件路径和本地 `file://` URL。`mimeType` 仅用于 Android。

```ts
import { Printer } from '@rdlabo/capacitor-printer';

// filePath 必须指向设备上实际存在的文件。
await Printer.printFile({ path: filePath });
// await 结束后，操作系统便不再需要源文件。如果应用也不再需要，可以将其删除。
```

签名见 [API](/docs/api#printfile)。
