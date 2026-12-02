---
title: "CodeScanner"
sourceRevision: "2a1e905065af178899cfb25f371b7fb81b9ea8cdf8d41794cfdad2839da37c87"
---
# CodeScanner

`CodeScanner` 打开原生扫描模态框并返回识别到的值。请在完成[安装](/docs/readme#installation)和相机权限配置后，通过点击按钮等用户操作启动。在 `present` 之前注册 `addListener`，避免错过首个结果。扫描完成或用户取消时会关闭模态框，此时 `present` 的 Promise 完成。随后请移除监听器句柄，以免再次扫描时重复注册。

## present

扫描一个内容已知的二维码，在监听器中核对 `event.code`，然后关闭模态框（单次扫描模式会自动关闭）：

```typescript
import { CodeScanner } from '@rdlabo/capacitor-codescanner';
import type { PluginListenerHandle } from '@capacitor/core';

const scanQRCode = async () => {
  let handle: PluginListenerHandle | undefined;
  try {
    handle = await CodeScanner.addListener('CodeScannerCatchEvent', (event) => {
      console.log('Scanned code:', event.code);
    });

    await CodeScanner.present({
      detectionWidth: 0.6,
      detectionHeight: 0.15,
      isMulti: false,
    });
  } finally {
    await handle?.remove();
  }
};
```

连续多次扫描时，同样按照“注册监听器 → 打开模态框 → 移除监听器”的顺序，并设置 `isMulti: true`。再次调用 `addListener` 前请先移除原有句柄：

```typescript
await CodeScanner.present({
  detectionWidth: 0.8,
  detectionHeight: 0.2,
  isMulti: true,
});
```

设置 `isMulti: true` 后，模态框会保持打开，可以一直扫描到用户手动关闭。选项字段见 [API](/docs/api#scanneroption)。

## 筛选码制

在 8.0.3 版中，已发布的 TypeScript 类型公开的是 `metadataObjectTypes`，而原生实现期望的是 `CodeTypes`。使用该版本时请保留默认值（`qr`、`code39`、`ean13`）。

事件载荷为 `{ code: string }`。签名见 [API](/docs/api)。
