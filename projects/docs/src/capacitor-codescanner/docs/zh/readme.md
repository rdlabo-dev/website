---
title: "快速入门"
sourceRevision: "5a9028935db26cb0542936414eb0826a116eef78a9dea9e3fd92bac0bd99adc9"
---
# @rdlabo/capacitor-codescanner

<!-- rdlabo-docs-omit -->
[![npm version](https://badge.fury.io/js/@rdlabo%2Fcapacitor-codescanner.svg)](https://badge.fury.io/js/@rdlabo%2Fcapacitor-codescanner) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
<!-- /rdlabo-docs-omit -->

通过 Capacitor 原生模态框扫描二维码和条形码。

相机在模态框内运行，无需在 Web 资源中管理相机视图。支持单次或连续多次扫描，每次识别都会通过 `event.code` 返回结果。

<!-- rdlabo-docs-omit -->
**完整文档：** [https://docs.rdlabo.dev/projects/capacitor-codescanner](https://docs.rdlabo.dev/projects/capacitor-codescanner)
<!-- /rdlabo-docs-omit -->

**文档：** [阅读完整文档](https://docs.rdlabo.dev/projects/capacitor-codescanner)

## 安装

```bash
npm install @rdlabo/capacitor-codescanner
npx cap sync
```

### 相机权限（首次扫描前需要获取）

插件使用设备相机。在 iOS 上，请向应用的 `Info.plist`（例如 `ios/App/App/Info.plist`）添加相机使用说明：

```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access to scan QR codes and barcodes.</string>
```

Android 插件清单已声明 `android.permission.CAMERA`；打开扫描器时，操作系统仍可能在运行时提示用户授权。修改原生配置后，请同步并重新构建原生应用（先执行 `npx cap sync`，再打开 Xcode／Android Studio，或运行惯用的 Capacitor 原生构建流程）。

## 用法

请参阅 [CodeScanner](https://docs.rdlabo.dev/projects/capacitor-codescanner/docs/code-scanner)。完成安装和相机配置后，通过点击按钮等用户操作启动扫描。

<!-- rdlabo-docs-omit -->
注册监听器，在按钮处理程序中打开模态框，然后在 `present` 结束后移除监听器句柄。用户没有扫描而直接关闭模态框时也要移除：

```ts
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

<!-- /rdlabo-docs-omit -->

## 适用场景

需要可直接使用的扫描模态框，又希望省去自定义相机界面的开发时，可使用此插件。例如：

- 扫描收据、商品或票券上的二维码或条形码。
- 使用 `isMulti: true` 在一次会话中收集多个码。

## 功能

- **自动补光**：默认会在环境较暗时开启闪光灯。
- **振动反馈**：检测到码时振动。
- **扫描区域标记**：用红框显示有效扫描区域。
- **检测结果高亮**：在检测到的码周围绘制红框。
- **关闭按钮**：右上角默认显示关闭按钮。
- **连续扫描模式**：设置 `isMulti: true` 后持续扫描，直到用户关闭模态框。

## 平台说明

- **iOS 和 Android**：完整支持。
- **Web**：不支持，插件需要原生相机访问能力。

## API

<docgen-index>

* [`present(...)`](/docs/readme#present)
* [`addListener('CodeScannerCatchEvent', ...)`](/docs/readme#addlistenercodescannercatchevent-)
* [接口](/docs/readme#interfaces)
* [类型别名](/docs/readme#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### present(...)

```typescript
present(scannerOption: ScannerOption) => Promise<void>
```

| 参数               | 类型                                                    |
| ------------------- | ------------------------------------------------------- |
| **`scannerOption`** | <code><a href="#scanneroption">ScannerOption</a></code> |

--------------------


### addListener('CodeScannerCatchEvent', ...)

```typescript
addListener(eventName: 'CodeScannerCatchEvent', listenerFunc: (event: { code: string; }) => void) => Promise<PluginListenerHandle>
```

| 参数              | 类型                                               |
| ------------------ | -------------------------------------------------- |
| **`eventName`**    | <code>'CodeScannerCatchEvent'</code>               |
| **`listenerFunc`** | <code>(event: { code: string; }) =&gt; void</code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### 接口


#### ScannerOption

| 属性                    | 类型                               | 说明                                                                                                                     |
| ----------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **`detectionWidth`**    | <code>number</code>                | 检测区域相对于可用宽度的比例（0–1），默认值为 0.4。                                              |
| **`detectionHeight`**   | <code>number</code>                | 检测区域的高度相对于检测宽度的比例。iOS 默认值为 1；Android 常用 0.15–0.2。              |
| **`enableCloseButton`** | <code>boolean</code>               | 在扫描区左上角显示关闭按钮（默认值为 true）。                                                        |
| **`sheetScreenRatio`**  | <code>number</code>                | 指定扫描区域（底部模态框大小）占屏幕尺寸的比例。Android 默认为 0.9，iOS 默认为 1（pageSheet）。 |
| **`CodeTypes`**         | <code>MetadataObjectTypes[]</code> | 指定要识别的条码类型。默认值为 ["qr", "code39", "ean13"]。                                                    |
| **`isMulti`**           | <code>boolean</code>               | 启用多码扫描模式（默认值为 false）。                                                                                         |
| **`enableAutoLight`**   | <code>boolean</code>               | 光线较暗时自动补光（默认值为 true）。                                                                      |


#### PluginListenerHandle

| 属性         | 类型                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |


### 类型别名


#### MetadataObjectTypes

<code>'aztec' | 'code128' | 'code39' | 'code39Mod43' | 'code93' | 'dataMatrix' | 'ean13' | 'ean8' | 'face' | 'interleaved2of5' | 'itf14' | 'pdf417' | 'qr' | 'upce' | 'catBody' | 'dogBody' | 'humanBody' | 'salientObject'</code>

</docgen-api>

<!-- rdlabo-docs-omit -->
## 预发布渠道

处于打开状态且非草稿的拉取请求，在其 `Validation` 和 `Package Candidate` 工作流通过后，可以发布到 npm 的 `beta` 标签。仓库所有者或维护者必须添加评论，评论全文如下：

```text
/beta
```

该请求仅授权在添加评论时存在的拉取请求头部 SHA 值。在发布之前，工作流程会立即重新验证所有者或维护者的权限以及头部 SHA 值。任何新的提交都需要 CI 通过，并且需要所有者或维护者发布 `/beta` 评论。支持分叉拉取请求。如果拉取请求改变了锁定发布的流程，那么在这些流程更改在 `main` 上生效之前，该拉取请求无法被发布为测试版。

Beta 版本采用 `<base>-beta.pr<PR number>.sha<12-character SHA>` 格式。候选包在没有 npm 发布凭据的只读工作流中构建。具备发布权限的工作流只会发布已验证的不可变构件，并禁用生命周期脚本。即使通知发送失败，已成功发布到 npm 的包仍然有效。

拉取请求合并到 `main` 后，只有针对该合并提交的必需 CI 和 `Package Candidate` 检查全部成功，才会自动发布到 `beta`。直接推送到 `main` 不会发布候选包。

只有执行 `npm run release` 才能创建发布标签。稳定的 `vX.Y.Z` 标签会发布到 npm `latest`；修订版/预发布标签则发布到 `next`。无论是 `beta` 还是 `next` 标签，都不会改变 npm `latest` 的发行标签。

## 维护者

- [rdlabo](https://rdlabo.dev/)
<!-- /rdlabo-docs-omit -->

<!-- rdlabo-docs-omit -->
## 许可证

本项目采用 [MIT 许可证](./LICENSE)。
<!-- /rdlabo-docs-omit -->
