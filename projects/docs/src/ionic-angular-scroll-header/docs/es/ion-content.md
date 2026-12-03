---
title: "IonContent"
sourceRevision: "64492f4e7015a7e3b8581b63750ff420f13899f1b6325b2db2c850ddfe36f59a"
---
Añade al contenido de Ionic cabeceras que respondan al desplazamiento. Sigue primero los pasos de [instalación](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/readme#installation) e importa el CSS del paquete de forma global. En [Área segura](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/safe-area) se explican las cabeceras que se ocultan en el área segura y las cabeceras nativas que permanecen visibles.

- Demo: https://rdlabo-ionic-angular-library.netlify.app/main/scroll-header
- Fuente: https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/demo/src/app/scroll-header/scroll-header.page.html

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

Desplácese hacia abajo; el encabezado del contenido se ocultará. Desplácese hacia arriba, y el encabezado volverá a aparecer. El elemento `ion-header.hidden` reserva espacio en la zona segura. Consulte [Safe Area](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/safe-area) si necesita un diseño de encabezado diferente.
