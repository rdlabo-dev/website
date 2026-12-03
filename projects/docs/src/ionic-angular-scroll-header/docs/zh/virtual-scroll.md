---
title: "Virtual Scroll"
sourceRevision: "6aee3e937181433a5bf2504238e6a0e132005a0fe4508507859a489a61a1076f"
---
扩展现有的 CDK 虚拟滚动视图界面，并添加支持滚动操作的头部区域。以[IonContent](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/ion-content)为例来创建头部/安全区域模式，然后用视图界面替换原来的滚动宿主组件。在[安装步骤](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/readme#installation)之后调用此操作。

- 演示：https://rdlabo-ionic-angular-library.netlify.app/main/virtual-scroll-header
- 源码：https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/demo/src/app/virtual-scroll-header/virtual-scroll-header.page.html

```ts
import { Component } from '@angular/core';
import { CdkFixedSizeVirtualScroll, CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { VirtualScrollHeaderDirective } from '@rdlabo/ionic-angular-scroll-header';

@Component({
  selector: 'app-virtual-scroll-header',
  imports: [
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    CdkVirtualScrollViewport,
    CdkVirtualForOf,
    CdkFixedSizeVirtualScroll,
    VirtualScrollHeaderDirective,
  ],
  template: `
    <ion-header class="hidden">
      <ion-toolbar></ion-toolbar>
    </ion-header>
    <ion-content rdlaboVirtualScrollHeader>
      <ion-header>
        <ion-toolbar>
          <ion-title>Virtual scroll header</ion-title>
        </ion-toolbar>
      </ion-header>
      <cdk-virtual-scroll-viewport
        minBufferPx="900"
        maxBufferPx="1350"
        [itemSize]="44"
        class="ion-content-scroll-host"
      >
        <div *cdkVirtualFor="let item of items; trackBy: trackByFn" style="height: 44px">
          {{ item }}
        </div>
      </cdk-virtual-scroll-viewport>
    </ion-content>
  `,
})
export class VirtualScrollHeaderPage {
  readonly items = Array.from({ length: 80 }, (_, index) => `Row ${index + 1}`);
  trackByFn = (_: number, item: string) => item;
}
```

通过[安装](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/readme#installation)中的全局 CSS 为视口指定一个确定的高度。

### 防止顶部出现滚动跳动或闪烁

在现有 CDK 视口在滚动时回退时，处理[angular/components#27104](https://github.com/angular/components/issues/27104)问题。

在上面的组件的`imports`中添加该指令，然后将其属性添加到现有的视口中。保留 CDK 的导入语句以及那个示例中的数据。

```ts
import { FixVirtualScrollElementDirective } from '@rdlabo/ionic-angular-scroll-header';

```

```html
<ion-content>
  <cdk-virtual-scroll-viewport
    rdlaboFixVirtualScrollElement
    minBufferPx="900"
    maxBufferPx="1350"
    [itemSize]="44"
    class="ion-content-scroll-host"
  >
    <div *cdkVirtualFor="let item of items; trackBy: trackByFn" style="height: 44px">
      {{ item }}
    </div>
  </cdk-virtual-scroll-viewport>
</ion-content>
```
