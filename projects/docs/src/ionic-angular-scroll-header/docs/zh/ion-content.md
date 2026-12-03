---
title: "IonContent"
sourceRevision: "64492f4e7015a7e3b8581b63750ff420f13899f1b6325b2db2c850ddfe36f59a"
---
在 Ionic 内容中添加支持滚动的头部信息。请在[安装步骤](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/readme#installation)之后调用此功能。首先全局导入相关的 CSS 包。关于安全区域下的隐藏头部信息以及始终可见的原生头部信息，可以参考[安全区域相关说明](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/safe-area)。

- 演示：https://rdlabo-ionic-angular-library.netlify.app/main/scroll-header
- 源码：https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/demo/src/app/scroll-header/scroll-header.page.html

```ts
import { Component } from '@angular/core';
import { IonContent, IonHeader, IonItem, IonLabel, IonList, IonTitle, IonToolbar } from '@ionic/angular';
import { ScrollHeaderDirective } from '@rdlabo/ionic-angular-scroll-header';

@Component({
  selector: 'app-scroll-header',
  imports: [IonContent, IonHeader, IonToolbar, IonTitle, IonList, IonItem, IonLabel, ScrollHeaderDirective],
  template: `
    <ion-header class="hidden">
      <ion-toolbar></ion-toolbar>
    </ion-header>
    <ion-content rdlaboScrollHeader>
      <ion-header>
        <ion-toolbar>
          <ion-title>Scroll header</ion-title>
        </ion-toolbar>
      </ion-header>
      <ion-list>
        @for (item of items; track item) {
          <ion-item>
            <ion-label>{{ item }}</ion-label>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class ScrollHeaderPage {
  readonly items = Array.from({ length: 40 }, (_, index) => `Row ${index + 1}`);
}
```

向下滚动——内容标题会隐藏起来。向上滚动——标题又会重新出现。外部的`ion-header.hidden`元素会占用一定的空间；如果需要不同的标题布局，请参考[安全区域](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/safe-area)的相关说明。
