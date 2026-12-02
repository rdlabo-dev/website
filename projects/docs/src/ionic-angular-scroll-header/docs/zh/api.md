---
title: "API"
sourceRevision: "4ff8d081edb25530e78f08353cb61e774886cd832f12d0ab25fc2fe3f31730fa"
---
关于 `@rdlabo/ionic-angular-scroll-header` v22.0.8 导出的公共独立指令的参考。

## 指令

#### `directive` ScrollHeaderDirective

将 `ion-content` 滚动流与一个投影的标题元素连接。

| 选择器                              | 内容子项  | 说明                                                 |
| ------------------------------------- | -------------- | ----------------------------------------------------------- |
| **`ion-content[rdlaboScrollHeader]`** | `scrollHeader` | 在 IonContent 滚动位置之后的头部元素。 |

#### `directive` VirtualScrollHeaderDirective

将 CDK 虚拟滚动视口与投影标题元素连接，并在销毁时取消其订阅。

| 选择器                                     | 内容子项   | 说明                                            |
| -------------------------------------------- | --------------- | ------------------------------------------------------ |
| **`ion-content[rdlaboVirtualScrollHeader]`** | `virtualScroll` | 需要观察`CdkVirtualScrollViewport`。                 |
| **`ion-content[rdlaboVirtualScrollHeader]`** | `scrollHeader`  | 随虚拟滚动偏移量移动的页头元素。 |

#### `directive` FixVirtualScrollElementDirective

应用了该包 CDK 虚拟滚动集成所使用的视口元素校正。

| 选择器                                                         | 说明                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| **`cdk-virtual-scroll-viewport[rdlaboFixVirtualScrollElement]`** | 在初始化过程中修正了虚拟滚动视口元素。 |
