---
title: "快速入门"
sourceRevision: "5b094362b76208e3af7800b47ade8e90409ba70ca0b3e772bb3e320689482d57"
---
# @rdlabo/capacitor-printer

<!-- rdlabo-docs-omit -->
[![npm version](https://badge.fury.io/js/@rdlabo%2Fcapacitor-printer.svg)](https://badge.fury.io/js/@rdlabo%2Fcapacitor-printer) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
<!-- /rdlabo-docs-omit -->

在 Capacitor 应用中打印文件或当前 WebView 内容。

此插件封装了 iOS 和 Android 的原生打印界面。可以直接打印当前 WebView（无需外部文件），也可以打印本地文件，例如应用生成的 PDF。

<!-- rdlabo-docs-omit -->
**完整文档：** [https://docs.rdlabo.dev/projects/capacitor-printer](https://docs.rdlabo.dev/projects/capacitor-printer)
<!-- /rdlabo-docs-omit -->

**文档：** [阅读完整文档](https://docs.rdlabo.dev/projects/capacitor-printer)

## 安装

```bash
npm install @rdlabo/capacitor-printer
npx cap sync
```

## 用法

在按钮处理程序中打印当前 WebView，即可打开系统打印界面。请参阅[打印 WebView](https://docs.rdlabo.dev/projects/capacitor-printer/docs/web)。如需打印本地已有的 PDF 或其他文件，请参阅[打印 PDF 和文件](https://docs.rdlabo.dev/projects/capacitor-printer/docs/pdf)。

<!-- rdlabo-docs-omit -->
### 打印当前 Web 视图

```ts
import { Printer } from '@rdlabo/capacitor-printer';

const printPage = async () => {
  await Printer.printWebView({ name: 'Document' });
};
```

### 打印文件

```ts
import { Printer } from '@rdlabo/capacitor-printer';

const printPdf = async (filePath: string) => {
  await Printer.printFile({
    path: filePath,
    mimeType: 'application/pdf',
  });
  // await 结束后，操作系统便不再需要源文件，此时可以将其删除。
};
```

<!-- /rdlabo-docs-omit -->

## 适用场景

应用需要显示系统打印对话框时可以使用此插件，例如：

- 将收据或发票打印成 PDF。
- 打印应用生成的报告。
- 打印当前页面内容。

## 平台说明

- **iOS 和 Android**：均支持 `printFile` 和 `printWebView`。
- **Web**：不支持，浏览器已提供 `window.print()`。

## API

<docgen-index>

* [`printFile(...)`](/docs/readme#printfile)
* [`printWebView(...)`](/docs/readme#printwebview)
* [接口](/docs/readme#interfaces)
* [类型别名](/docs/readme#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### printFile(...)

```typescript
printFile(options: PrintFileOptions) => Promise<void>
```

显示原生打印界面以打印文件。

操作系统不再需要源文件后，Promise 才会结束，因此可在 `finally` 块中安全删除该文件。

仅适用于 Android 和 iOS。

| 参数         | 类型                                                          |
| ------------- | ------------------------------------------------------------- |
| **`options`** | <code><a href="#printfileoptions">PrintFileOptions</a></code> |

--------------------


### printWebView(...)

```typescript
printWebView(options?: PrintOptions | undefined) => Promise<void>
```

展示打印界面以打印 Web 视图内容。

| 参数         | 类型                                                  |
| ------------- | ----------------------------------------------------- |
| **`options`** | <code><a href="#printoptions">PrintOptions</a></code> |

--------------------


### 接口


#### PrintFileOptions

| 属性           | 类型                | 说明                                                                                                                                 |
| -------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **`path`**     | <code>string</code> | 文件路径。Android 支持文件路径、`file://` URL 和 `content://` URL；iOS 支持文件路径和本地 `file://` URL。 |
| **`mimeType`** | <code>string</code> | 文件的 MIME 类型。仅在 Android 上使用。                                                                                            |


#### PrintOptions

| 属性       | 类型                | 说明                | 默认值                 |
| ---------- | ------------------- | -------------------------- | ----------------------- |
| **`name`** | <code>string</code> | 打印任务名称。 | <code>'Document'</code> |


### 类型别名


#### PrintWebViewOptions

<code><a href="#printoptions">PrintOptions</a></code>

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
