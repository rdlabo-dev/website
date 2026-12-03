---
title: "API"
sourceRevision: "970098136cb24808b0cdbda7040a506338d366527a0c681b96ab9782c4d8fc4c"
---
关于 `@rdlabo/ngx-cdk-scroll-strategies` v22.0.11 公开的公共 API 的参考文档。

## 指令

#### `directive` CdkDynamicSizeVirtualScroll

在 CDK 虚拟滚动视口上启用动态尺寸策略。

| 输入                  | 类型                | 说明                                           | 默认值 |
| ---------------------- | ------------------- | ----------------------------------------------------- | ------- |
| **`itemDynamicSizes`** | `itemDynamicSize[]` | 列表项的精确尺寸模型。                  | `[]`    |
| **`minBufferPx`**      | `number`            | 缓冲区剩余长度低于此阈值时，开始渲染更多列表项。 | `100`   |
| **`maxBufferPx`**      | `number`            | 补充渲染后应达到的目标缓冲区长度。             | `200`   |
| **`isReverse`**        | `boolean`           | 启用反向虚拟滚动。                    | `false` |
| **`scrollOffset`**     | `number`            | 反向滚动的归一化偏移量，只读。    |         |

## 类

#### `class` DynamicSizeVirtualScrollStrategy

为预先知道各列表项尺寸的场景实现 Angular CDK 的 `VirtualScrollStrategy`。

| 成员                        | 类型                                                   | 说明                                                 |
| ----------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- |
| **`constructor`**             | `(itemSize, minBufferPx, maxBufferPx, isReverse)`      | 根据尺寸模型和缓冲区限制创建策略。 |
| **`updateItemAndBufferSize`** | `(itemDynamicSize[], number, number, boolean) => void` | 替换尺寸模型和缓冲区配置。           |
| **`scrollToIndex`**           | `(index: number, behavior: ScrollBehavior) => void`    | 滚动到指定索引的列表项。                                   |
| **`scrolledIndexChange`**     | `Observable<number>`                                   | 发出当前滚动到的列表项索引。                         |
| **`measureScrollOffset`**     | `number`                                               | 最近一次归一化后的滚动偏移量。                              |

#### `class` DynamicSizeVirtualScrollService

提供管理视口生命周期、绑定列表项高度、刷新视口和平滑滚动的辅助方法。

| 成员                         | 类型                                                     | 说明                                |
| ------------------------------ | -------------------------------------------------------- | ------------------------------------------ |
| **`onInit`**                   | `(viewport, latestScrollOffset) => void`                 | 恢复视口状态。                   |
| **`onDestroy`**                | `(viewport) => number`                                   | 记录当前偏移量，以便稍后恢复。 |
| **`getBindDynamicItemHeight`** | `(sizes: Signal<itemDynamicSize[]>) => Signal<string[]>` | 将列表项尺寸转换为 CSS 高度。      |
| **`refreshViewport`**          | `(viewport) => void`                                     | 强制刷新视口尺寸。     |
| **`scrollToTopSmooth`**        | `(viewport) => Promise<void>`                            | 平滑滚动到顶部。               |
| **`scrollToPoint`**            | `(viewport, x, y, duration?) => Promise<void>`           | 平滑滚动到指定位置。               |

## 函数

#### `function` sumItemSize

`(dynamicSize: itemDynamicSize[], endIndex: number) => number`

返回 `endIndex` 之前所有列表项的累积尺寸。

#### `function` calculateItemCountForPixelDistance

`(dynamicSize: itemDynamicSize[], itemSizeRange: number, startIndex?: number, isReverse?: boolean) => number`

将像素距离换算为精确的列表项数量，结果可以包含小数部分。

#### `function` calcIndex

`(dynamicSize: itemDynamicSize[], itemSizeRange: number, startIndex?: number, isReverse?: boolean) => number`

为兼容旧版本保留的计算方式。需要连续的计算结果时，请使用 `calculateItemCountForPixelDistance`。

## 类型

#### `interface` itemDynamicSize

| 属性                  | 类型                   | 说明                |
| --------------------- | ---------------------- | -------------------------- |
| **`itemSize`**        | `number`               | 列表项的精确像素尺寸。 |
| **使用方提供的元数据** | `Record<string, string | number>`                   | 使用方提供的可选跟踪字段。 |
