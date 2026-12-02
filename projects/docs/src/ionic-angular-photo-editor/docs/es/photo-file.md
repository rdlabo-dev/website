---
title: "PhotoFileService"
sourceRevision: "dc55e05c76a753f43a0bc9652feac6f554f3e2ffadff264be70c80199af3702e"
---
Se pueden cargar fotos desde el selector de archivos del navegador, o, en las plataformas nativas, desde la cámara o desde el álbum. Se debe realizar este proceso después de [Instalación](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/readme#installation).

## Navegador: seleccionar y mostrar

La función `createImageEditor` es necesaria, ya que la función `loadPhoto` siempre realiza el ajuste de tamaño de la imagen mediante el adaptador de editor de imágenes. Se puede omitir la función `loadCamera` en aplicaciones diseñadas únicamente para la web.

```typescript
import { Component, inject, signal } from '@angular/core';
import type { ApplicationConfig } from '@angular/core';
import { IonButton, IonImg } from '@ionic/angular';
import { providePhotoEditor, PhotoLoadError } from '@rdlabo/ionic-angular-photo-editor';
import { createTuiImageEditor } from '@rdlabo/ionic-angular-photo-editor/editor/tui';
import { PhotoFileService } from '@rdlabo/ionic-angular-photo-editor/file';

export const appConfig: ApplicationConfig = {
  providers: [
    providePhotoEditor({
      maxSize: 1000,
      createImageEditor: createTuiImageEditor,
    }),
  ],
};

@Component({
  selector: 'app-photo-pick',
  imports: [IonButton, IonImg],
  template: `
    <ion-button type="button" (click)="pick()">Select photo</ion-button>
    @if (previewUrl()) {
      <ion-img [src]="previewUrl()" alt="Selected photo"></ion-img>
    }
  `,
})
export class PhotoPickPage {
  private readonly photoFileService = inject(PhotoFileService);
  readonly previewUrl = signal('');

  async pick(): Promise<void> {
    try {
      const files = await this.photoFileService.loadPhoto({
        limit: 1,
        maxSize: 1000,
      });
      this.previewUrl.set(files[0] ?? '');
    } catch (error) {
      if (error instanceof PhotoLoadError && error.code === 'cancelled') {
        return;
      }
      throw error;
    }
  }
}
```

## Cámara nativa y álbum

Se debe instalar `@capacitor/camera`, configurar los permisos de la plataforma y registrar `loadCapacitorPhotoCamera`. En las plataformas nativas, una pantalla de acción le pide al usuario que seleccione la cámara o el álbum correspondiente. Los valores de `labels` para cada solicitud se combinan con los valores provenientes de `providePhotoEditor({ labels })`.

```typescript
import { providePhotoEditor } from '@rdlabo/ionic-angular-photo-editor';
import { createTuiImageEditor } from '@rdlabo/ionic-angular-photo-editor/editor/tui';
import { loadCapacitorPhotoCamera } from '@rdlabo/ionic-angular-photo-editor/file/capacitor';

export const appConfig = {
  providers: [
    providePhotoEditor({
      maxSize: 1000,
      labels: {
        camera: 'Camera',
        album: 'Album',
        cancel: 'Cancel',
      },
      createImageEditor: createTuiImageEditor,
      loadCamera: loadCapacitorPhotoCamera,
    }),
  ],
};
```

## loadPhoto(options?)

Abre el selector de fotos de la plataforma y devuelve los datos en formato URL normalizados.

| Opción/Alternativa    | Valor predeterminado                        | Descripción                                    |
| --------- | ------------------------------ | ---------------------------------------------- |
| `limit`   | `1`                            | Número máximo de imágenes permitidas (solo para álbumes y páginas web). |
| `maxSize` | El valor de `maxSize` que hayas configurado o `1000` | Longitud en píxeles del lado mayor después de cambiar el tamaño de la imagen.           |
| `labels`  | Las `labels` configuradas            | Texto de los botones de la hoja de acciones (solo en Capacitor).     |

### Comportamiento en el navegador

En la web, la función `loadPhoto()` crea de forma sincrónica un elemento `<input type="file">` oculto. Este elemento se asocia al documento `document.body`, y la función `click()` se llama en el mismo turno en el que se realiza el gesto del usuario. Esto permite mantener la activación temporal del usuario por parte de WebKit. El elemento de entrada no tiene un ID fijo; se elimina después de que se realiza la selección o cancelación del mismo.

No añadas un campo estático de selección de archivos a `index.html`.

### Comportamiento en Capacitor

El registro `loadCapacitorPhotoCamera` proviene de `/file/capacitor`. El punto de entrada base `/file` sigue siendo utilizable por las aplicaciones que solo funcionan en el navegador, sin necesidad de utilizar `@capacitor/camera`.

### Errores

Los fallos esperados generan el error `PhotoLoadError`.

| Código           | Cuando                                                     |
| -------------- | -------------------------------------------------------- |
| `cancelled`    | El usuario cerró el selector o la hoja de acciones.                |
| `invalid-type` | El archivo seleccionado no es una imagen (solo para uso en la web).                 |
| `unavailable`  | Fallo de permisos, del plugin, del selector, de lectura del archivo o de redimensionamiento de la imagen. |

## Etiquetas predeterminadas (ja)

Si no se especifican `labels` globales ni para la solicitud:

| Clave    | Por defecto (ja)     |
| ------ | ---------------- |
| camera | カメラ撮影       |
| album  | アルバムから選択 |
| cancel | キャンセル       |

## providePhotoEditor(config?)

Registre los valores predeterminados a nivel de aplicación en `app.config.ts`. `PhotoFileService` lee estos adaptadores, además de los valores globales `maxSize` y `labels`, de esta configuración. Los valores por solicitud con los mismos nombres anulan esos valores para una única llamada. Para cambiar el tamaño de una imagen, es necesario utilizar `createImageEditor`; para utilizar un selector nativo, es necesario utilizar `loadCamera`. Si los adaptadores no están disponibles, se genera una excepción `PhotoLoadError`, con el código `code: 'unavailable'`.
