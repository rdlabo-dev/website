---
title: "Uso básico"
sourceRevision: "2aba01f7d0e82cf3a4fc75ba854212d2ed4a202e5a09a1aba35115552a6f7648"
---
Realiza esta llamada después de la [instalación](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/readme#installation).

> Para aquellos artículos cuya altura variable ya se conoce de antemano.

- Demo: https://rdlabo-ionic-angular-library.netlify.app/main/scroll-strategies/simple
- Fuente: https://github.com/rdlabo-dev/ionic-angular-library/tree/v22.0.11/projects/demo/src/app/scroll-strategies/pages/scroll-simple

Déle al viewport una altura definida en el CSS global:

```css
cdk-virtual-scroll-viewport {
  width: 100%;
  height: 320px;
}
```

```ts
import { Component, computed, signal } from '@angular/core';
import { CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { CdkDynamicSizeVirtualScroll, itemDynamicSize } from '@rdlabo/ngx-cdk-scroll-strategies';

type Item = itemDynamicSize & { trackId: number };

@Component({
  selector: 'app-scroll-simple',
  imports: [CdkVirtualScrollViewport, CdkVirtualForOf, CdkDynamicSizeVirtualScroll],
  template: `
    <cdk-virtual-scroll-viewport
      [itemDynamicSizes]="dynamicSize()"
      minBufferPx="900"
      maxBufferPx="1350"
    >
      <div
        *cdkVirtualFor="let item of items(); trackBy: trackByFn"
        class="dynamic-item"
        [style.height.px]="item.itemSize"
      >
        itemSize: {{ item.itemSize }}
      </div>
    </cdk-virtual-scroll-viewport>
  `,
})
export class ScrollSimplePage {
  readonly items = signal<Item[]>(
    Array.from({ length: 20 }, (_, index) => ({
      trackId: index,
      itemSize: 40 + (index % 5) * 16,
    })),
  );
  readonly dynamicSize = computed<itemDynamicSize[]>(() =>
    this.items().map((item) => ({ trackId: item.trackId, itemSize: item.itemSize })),
  );
  trackByFn = (_: number, item: Item) => item.trackId;
}
```

Las filas tienen diferentes alturas, por lo que al desplazarse, los tamaños que permanecen visibles también cambian. Aparte de `[itemDynamicSizes]`, funciona de la misma manera que `@angular/cdk/scrolling`.
