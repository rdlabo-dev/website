---
title: "Virtual Scroll"
sourceRevision: "6aee3e937181433a5bf2504238e6a0e132005a0fe4508507859a489a61a1076f"
---
Añade cabeceras que respondan al desplazamiento a un área de desplazamiento virtual del CDK que ya tengas. Empieza con el patrón de cabeceras y área segura de [IonContent](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/ion-content) y sustituye el contenedor de desplazamiento por el viewport del CDK. Completa primero la [instalación](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/readme#installation).

- Demo: https://rdlabo-ionic-angular-library.netlify.app/main/virtual-scroll-header
- Fuente: https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/demo/src/app/virtual-scroll-header/virtual-scroll-header.page.html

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

Asigna una altura definida al viewport mediante el CSS global de la sección [Instalación](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/readme#installation).

### Evita saltos y parpadeos al llegar al inicio

Se abren las direcciones [angular/components#27104](https://github.com/angular/components/issues/27104) cuando un viewport del CDK actual se vuelve a la posición inicial durante el desplazamiento.

Añade la directiva a `imports` del componente del ejemplo anterior y aplica su atributo al viewport existente. Conserva las importaciones del CDK y los datos del ejemplo.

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
