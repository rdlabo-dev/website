---
title: "快速入门"
sourceRevision: "bf76807958489fc2814887796606cf9f043ec69331351cfa7d64884ea3e528cd"
---
# @rdlabo/ngx-cdk-scroll-strategies

> 在 Angular CDK 虚拟滚动列表中使用不同高度或动态高度的列表项。

`@rdlabo/ngx-cdk-scroll-strategies` 为列表项高度不一的 Angular CDK 虚拟列表提供滚动策略。可以分别指定每个列表项的精确像素尺寸，无需为整个列表设置相同的 `[itemSize]`。

将已知或实测的列表项高度传给 `[itemDynamicSizes]`。与实验性的 `[autosize]` 策略不同，此库不使用平均值估算尚未测量的列表项。它与 `@angular/cdk/scrolling` 配合使用，无需依赖 Ionic。

## 安装

```bash
npm install @rdlabo/ngx-cdk-scroll-strategies
```

然后按照[简单使用说明](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/simple)来配置具有已知高度的完整视口。

每个数据项必须按相同顺序对应一个 `itemDynamicSizes` 条目；每个 `itemSize` 都必须是大于零的有限数。如果 Angular 在不同轮次更新数据和尺寸对应的 signals，策略会在二者长度一致前保留上一次完整的布局信息，不会估算未知高度。

## 何时使用此策略

在以下情况下使用此库：

- 列表项或各行的高度不同；
- 可以通过数据计算列表项的动态高度，或在组件渲染后测量；
- `scrollToIndex` 和滚动位置必须根据每个列表项的实际高度精确计算；或
- 聊天界面需要反向虚拟滚动。

如果无法提前知道某个元素的高度，请进行测量，并将结果如[高级用法](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/advanced)所示传递。这不是一种能够自动发现所有未知 DOM 高度的策略。

该库主要基于[使用 Angular 实现可变高度的内容虚拟滚动](https://dev.to/georgii/virtual-scrolling-of-content-with-variable-height-with-angular-3a52)。

## 按滚动需求选择

| 目标 | 指南 |
| --- | --- |
| 分别指定列表项高度 | [基本用法](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/simple) |
| 测量列表项组件 | [进阶用法](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/advanced) |
| 反向聊天式滚动 | [反向滚动](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/reverse) |

<!-- rdlabo-docs-omit -->
**完整文档：** [https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies)
<!-- /rdlabo-docs-omit -->
