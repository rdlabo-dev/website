---
title: "Primeros pasos"
sourceRevision: "c99ebb703044cf6854453c7bf499a2e800f2c5827bee0dc3efb83b9e87a7afad"
---
# @rdlabo/ionic-angular-photo-editor

Páginas modales para editar y visualizar fotos en aplicaciones de Ionic Angular. Permiten elegir archivos en el navegador y, de forma opcional, utilizar la cámara o el álbum mediante Capacitor.

## Instalación

```bash
npm install @rdlabo/ionic-angular-photo-editor tui-image-editor
```

## Selecciona y muestra una foto en el navegador

Regístrese con el adaptador de redimensionamiento de TUI (es necesario para el proceso de redimensionamiento de imágenes en `loadPhoto`). Luego, seleccione un archivo y muestre la URL de los datos devueltos.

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
      const files = await this.photoFileService.loadPhoto({ limit: 1 });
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

Haga clic en “Seleccionar foto” y seleccione una imagen. Se mostrará una vista previa de la imagen. La configuración nativa de la cámara/álbum se realizará más adelante, en la sección [PhotoFileService](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/photo-file).

## Añade un visor o la cámara nativa

Instale las dependencias necesarias para las funcionalidades que vaya a agregar.

```bash
# visor
npm install swiper

# cámara nativa y selección de imágenes del álbum
npm install @capacitor/camera
```

Para el acceso nativo a la cámara, configure [Permisos de cámara](https://capacitorjs.com/docs/apis/camera#android-configuration) y el adaptador en [PhotoFileService](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/photo-file). Las aplicaciones nativas para iOS requieren que el sistema operativo sea iOS/iPadOS 16.4 o posterior.

## Puntos de entrada del paquete

| Ruta de importación                                         | Exportaciones                                                              |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-photo-editor`                | Tipos: `providePhotoEditor`, `PHOTO_EDITOR_CONFIG`, `PhotoLoadError` |
| `@rdlabo/ionic-angular-photo-editor/editor`         | `PhotoEditorPage`                                                    |
| `@rdlabo/ionic-angular-photo-editor/editor/tui`     | adaptador opcional `createTuiImageEditor`                                |
| `@rdlabo/ionic-angular-photo-editor/viewer`         | `PhotoViewerPage`                                                    |
| `@rdlabo/ionic-angular-photo-editor/file`           | `PhotoFileService`                                                   |
| `@rdlabo/ionic-angular-photo-editor/file/capacitor` | adaptador opcional `loadCapacitorPhotoCamera`                            |

Se deben importar componentes y servicios únicamente desde su punto de entrada. Los tipos compartidos y la configuración se deben importar desde el paquete raíz.

## Elige según la tarea de edición

| Objetivo                              | Guía                                                                                                                               |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Carga una foto desde la cámara o desde un álbum. | [PhotoFileService](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/photo-file)                                     |
| Cosechar y editar en un modal.          | [Photo Editor](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/editor)                                             |
| Navegue entre las imágenes en un modal.          | [Photo Viewer](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/viewer)                                             |
| Sobreescribir los colores del editor            | [Tema](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/theme)                                                     |
| Actualización desde una versión anterior.   | [Guía de migración](https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/docs/migration.md#rdlaboionic-angular-photo-editor) |

<!-- rdlabo-docs-omit -->

**Documentación completa:** [https://docs.rdlabo.dev/projects/ionic-angular-photo-editor](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor)

<!-- /rdlabo-docs-omit -->
