---
title: "Photo Viewer"
sourceRevision: "8dfb575e465baa0e04ea2b999f132d3c845299ced3ba680de485f505dd36a4ad"
---
Abre `PhotoViewerPage` en un modal de Ionic desde un botón o un método de una página existente tras completar la [instalación](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/readme#installation). Para utilizar el visor, instala `swiper`.

```typescript
import { Component, inject } from '@angular/core';
import { ModalController, IonButton } from '@ionic/angular';
import { PhotoViewerProps, PhotoViewerResult } from '@rdlabo/ionic-angular-photo-editor';
import { PhotoViewerPage } from '@rdlabo/ionic-angular-photo-editor/viewer';

@Component({
  selector: 'app-view-photos',
  imports: [IonButton],
  template: `<ion-button type="button" (click)="openViewer()">View photos</ion-button>`,
})
export class ViewPhotosPage {
  private readonly modalCtrl = inject(ModalController);

  async openViewer(): Promise<void> {
    const componentProps = {
      imageUrls: ['https://picsum.photos/200/300', 'https://picsum.photos/200/301'],
      index: 0,
      isCircle: false,
      enableDelete: true,
      toolbarColorScheme: 'dark',
      imageAlt: (url, index) => `Photo ${index + 1}`,
      labels: {
        delete: 'Delete',
      },
    } satisfies PhotoViewerProps;
    const modal = await this.modalCtrl.create({
      component: PhotoViewerPage,
      componentProps,
    });
    await modal.present();
    const { data } = await modal.onWillDismiss<PhotoViewerResult>();
    if (data?.action === 'delete') {
      console.log(data.index, data.value);
    }
  }
}
```

## Resultado del modal

Cuando el usuario pulsa el botón de eliminar, el modal se cierra y devuelve lo siguiente:

```typescript
interface PhotoViewerResult {
  action: 'delete';
  index: number;
  value: string; // URL de la imagen en la posición indicada
}
```

Si el usuario cierra el modal o desliza el dedo hacia abajo, no se devuelve ningún dato.

## Opciones

### imageUrls: string[]

**Requerido:** URLs de imágenes o URLs de datos que se deseen mostrar.

### index: number

Índice inicial de la diapositiva. Valor por defecto: `0`.

### isCircle: boolean

Cuando se especifica `true`, las imágenes se visualizan en forma de círculo.

### enableDelete: boolean

Cuando sea `true`, se mostrará el botón de eliminación.

### enableFooterSafeArea: boolean

Cuando se especifica `true`, se añade un relleno en la zona segura del pie de página en iOS.

### toolbarColorScheme: 'light' | 'dark'

**Obligatorio.** Usa `dark` para una `ion-toolbar` oscura o negra y `light` para una barra de herramientas clara o blanca. Consulta [Tema](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/theme).

### imageAlt: string | ((url: string, index: number) => string)

Texto `alt` accesible de la imagen de cada diapositiva. El valor predeterminado es una cadena vacía. Pasa una función si el texto alternativo depende de la URL o de la posición de la imagen.

### labels: Partial&lt;PhotoViewerLabels&gt;

Permite personalizar los textos de la interfaz. Las claves que omitas conservarán estos valores predeterminados en japonés:

| Clave    | Por defecto (ja) |
| ------ | ------------ |
| close  | 閉じる       |
| delete | 削除         |

El texto de la etiqueta `close` también se utiliza como `aria-label` del botón de cierre.
