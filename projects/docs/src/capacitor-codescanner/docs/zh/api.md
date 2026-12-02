---
title: "API"
sourceRevision: "cf8b5c2aca340a50a3101fb66911664d555ebe3ecc4db163c8d6943535bf86e8"
---
* [`present(...)`](#present)
* [`addListener('CodeScannerCatchEvent', ...)`](#addlistenercodescannercatchevent-)
* [接口](#interfaces)
* [类型别名](#type-aliases)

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
