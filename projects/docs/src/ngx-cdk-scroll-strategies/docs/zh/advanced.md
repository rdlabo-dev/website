---
title: "进阶用法"
sourceRevision: "b3e16888d18be980391532beb9626121ab5a56ce09e841290a23ddb946aa840c"
---
在[安装](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/readme#installation)之后进行调用。复用[简单使用](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/simple)的视口、CDK 导入、`trackBy`以及尺寸模型规则。将已知的`itemSize`值替换为实际测量的高度。

> 将每个列表项作为独立组件测量，再把结果写入驱动 `[itemDynamicSizes]` 的尺寸模型。

- 演示：https://rdlabo-ionic-angular-library.netlify.app/main/scroll-strategies/advanced
- 源码：https://github.com/rdlabo-dev/ionic-angular-library/tree/v22.0.11/projects/demo/src/app/scroll-strategies/pages/scroll-advanced

以 `trackId` 为键缓存测量结果。待列表项渲染完成后读取其高度并更新缓存。父组件通过 `computed` 将列表项映射为 `itemDynamicSize[]`：优先使用缓存，首次测量前可以先用临时估值：

```ts
import { afterRenderEffect, Component, computed, ElementRef, inject, Injectable, input, signal, untracked } from '@angular/core';
import { CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { CdkDynamicSizeVirtualScroll, itemDynamicSize } from '@rdlabo/ngx-cdk-scroll-strategies';

type Row = { trackId: string; body: string };
type SizeCache = { trackId: string; itemSize: number };

@Injectable()
export class RowSizeCache {
  readonly entries = signal<SizeCache[]>([]);
}

@Component({
  selector: 'app-measured-row',
  template: `<div class="row">{{ item().body }}</div>`,
  styles: `:host { display: block; } .row { white-space: pre-wrap; padding: 12px; }`,
})
export class MeasuredRow {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly sizes = inject(RowSizeCache);
  readonly item = input.required<Row>();

  constructor() {
    afterRenderEffect((onCleanup) => {
      const trackId = this.item().trackId;
      const element = this.el.nativeElement;
      const measure = () => {
        const itemSize = Math.ceil(element.getBoundingClientRect().height);
        if (itemSize <= 0) return;
        untracked(() => this.sizes.entries.update((cache) => {
          const previous = cache.find((entry) => entry.trackId === trackId);
          if (previous?.itemSize === itemSize) return cache;
          return [...cache.filter((entry) => entry.trackId !== trackId), { trackId, itemSize }];
        }));
      };
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      measure();
      onCleanup(() => observer.disconnect());
    });
  }
}

@Component({
  selector: 'app-scroll-advanced',
  providers: [RowSizeCache],
  styles: `cdk-virtual-scroll-viewport { height: 320px; width: 100%; }`,
  imports: [CdkVirtualScrollViewport, CdkVirtualForOf, CdkDynamicSizeVirtualScroll, MeasuredRow],
  template: `
    <cdk-virtual-scroll-viewport
      [itemDynamicSizes]="dynamicSize()"
      minBufferPx="900"
      maxBufferPx="1350"
    >
      <app-measured-row
        *cdkVirtualFor="let item of items(); trackBy: trackByFn"
        [item]="item"
      />
    </cdk-virtual-scroll-viewport>
  `,
})
export class ScrollAdvancedPage {
  private readonly sizes = inject(RowSizeCache);
  readonly items = signal<Row[]>(
    Array.from({ length: 20 }, (_, index) => ({
      trackId: String(index),
      body: `Row ${index + 1}\n`.repeat(1 + (index % 4)),
    })),
  );
  readonly dynamicSize = computed<itemDynamicSize[]>(() =>
    this.items().map((item) => {
      const cached = this.sizes.entries().find((entry) => entry.trackId === item.trackId)?.itemSize;
      return {
        trackId: item.trackId,
        itemSize: cached ?? 80,
        source: cached === undefined ? 'temporary' : 'cache',
      };
    }),
  );
  trackByFn = (_: number, item: Row) => item.trackId;
}
```

每个`itemSize`必须是一个大于零的有限数值。在测量结果出来之前，先提供一个临时的正值估计值，以确保长度保持一致；当缓存数据更新后，再更换该值。有关无限滚动、刷新以及`DynamicSizeVirtualScrollService`辅助功能的详细信息，请参阅相关演示源代码。
