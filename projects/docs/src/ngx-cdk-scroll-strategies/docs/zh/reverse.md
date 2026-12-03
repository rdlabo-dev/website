---
title: "反向滚动"
sourceRevision: "5ef4b93348a88cbe85026b250508de27deb1fe17933c81821c0457d5e1a0956d"
---
在[安装](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/readme#installation)之后进行调用。

> 复用数据模型，`dynamicSize`计算功能、`trackBy`属性，以及从[Simple Usage](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/simple)中导入的视口配置。此页面添加了反向布局的 CSS 样式，并设置了`[isReverse]="true"`，以实现类似聊天列表的布局。

- 演示：https://rdlabo-ionic-angular-library.netlify.app/main/scroll-strategies/reverse
- 源码：https://github.com/rdlabo-dev/ionic-angular-library/tree/v22.0.11/projects/demo/src/app/scroll-strategies/pages/scroll-reverse

如果进行反向滚动，需要在 `cdk-virtual-scroll-viewport` 标签中添加 `isReverse` 指令。

```html
<cdk-virtual-scroll-viewport
  [itemDynamicSizes]="dynamicSize()"
  [isReverse]="true"
  minBufferPx="900"
  maxBufferPx="1350"
>
  <div class="reverse-items">
    <div
      *cdkVirtualFor="let item of items(); trackBy: trackByFn"
      class="dynamic-item"
      [style.height.px]="item.itemSize"
    >
      itemSize: {{ item.itemSize }}
    </div>
  </div>
</cdk-virtual-scroll-viewport>
```

在全局 CSS 文件`styles.css`中，将 CSS 添加到`cdk-virtual-scroll-viewport.reverse-scroll`部分。

```css
cdk-virtual-scroll-viewport {
  width: 100%;
  height: 320px;

  /* 此指令会添加 .reverse-scroll 类。 */
  &.reverse-scroll {
    display: flex;
    flex-direction: column-reverse;

    .cdk-virtual-scroll-content-wrapper {
      top: auto;
      bottom: 0;
    }
  }
}
```

为列表项添加包裹容器。示例使用 `div.reverse-items`，也可自行选择。

```css
div.reverse-items {
  height: 100%;
  display: flex;
  flex-direction: column-reverse;

  position: relative;
  bottom: 0;
}
```

**在 Reverse Scroll 中，CdkVirtualScrollViewport 的 measureScrollOffset 无法正常工作，请使用此指令的 scrollOffset。** https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/scroll-strategies/src/lib/dynamic-size-virtual-scroll-strategy.ts

反向布局使用负的原生 `scrollTop` 值。`scrollToIndex()` 仍接收逻辑列表项索引，并在内部将累积偏移量转换为相应的原生坐标。

### 可选项

该软件包包含一个辅助服务，可简化虚拟滚动功能的开发工作。

```ts
import { DynamicSizeVirtualScrollService } from '@rdlabo/ngx-cdk-scroll-strategies';
```

详情请访问：https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/scroll-strategies/src/lib/dynamic-size-virtual-scroll.service.ts
