---
title: "打印 WebView"
sourceRevision: "145f2af17ecb0168492978f5495d7f1cdfe1647f0a4c589e5180a0730c1813aa"
---
# 打印 WebView

为当前 WebView 内容显示系统打印界面，仅适用于 Android 和 iOS。请在[安装](/docs/readme#installation)后调用。在按钮处理程序中即可快速验证系统打印界面，无需外部文件。如需打印 PDF 或其他文件，请参阅[打印 PDF 和文件](/docs/pdf)。

```ts
import { Printer } from '@rdlabo/capacitor-printer';

await Printer.printWebView({ name: 'Document' });
```

`name` 是打印任务名称，默认为 `'Document'`。

<!-- !::printWebView:: -->

<!-- !::PrintWebViewOptions:: -->
