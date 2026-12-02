---
title: "FAQ"
sourceRevision: "4325f749560a0e1bd0048508f9fd931bdcfd01139efe772d0e2731e1629b0dba"
---
### Angular CDK 虚拟滚动支持可变或动态的列表项高度吗？

标准 `[itemSize]` 策略假定所有列表项的尺寸相同且固定。可以使用本库的 `[itemDynamicSizes]` 指令，分别提供每个列表项已知或实测的高度。

### 它与 `autosize` 策略有何区别？

Angular CDK Experimental 的 `autosize` 策略测量已渲染的列表项，并用平均尺寸估算尚未测量的列表项。`[itemDynamicSizes]` 则根据应用提供的每项尺寸计算滚动范围和偏移量。

https://github.com/angular/components/blob/main/src/cdk-experimental/scrolling/auto-size-virtual-scroll.ts#L49C3-L59

如果已知每个列表项的高度，或可在渲染后测量高度，就能避免按平均值估算，并可精确计算虚拟滚动的位置与尺寸。

### 这会为 `cdk-virtual-scroll-viewport` 本身设置动态高度吗？

不会。本库处理的是视口中各列表项的可变高度。根据内容调整视口容器自身的高度或 `max-height` 是另一个问题。
