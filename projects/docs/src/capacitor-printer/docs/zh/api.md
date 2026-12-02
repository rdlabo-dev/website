---
title: "API"
sourceRevision: "9a87c6df063eefb814497dd3ab60440c254b124cfee47ceebb1881f6a3dd5f25"
---
* [`printFile(...)`](#printfile)
* [`printWebView(...)`](#printwebview)
* [接口](#interfaces)
* [类型别名](#type-aliases)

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
