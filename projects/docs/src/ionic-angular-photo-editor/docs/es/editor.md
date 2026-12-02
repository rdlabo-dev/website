---
title: "Photo Editor"
sourceRevision: "a0592d194ebd215bfa5979ccb5ebb8f6d29b0d023d4f39d9b650fe0fa1c9bf99"
---
Muestra `PhotoEditorPage` en un modal de Ionic al pulsar un botón o desde un método existente de la página. Hazlo después de la [instalación](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/readme#installation).

```typescript
import { Component, inject } from '@angular/core';
import type { ApplicationConfig } from '@angular/core';
import { ModalController, IonButton } from '@ionic/angular';
import { PhotoEditorProps, PhotoEditorResult, providePhotoEditor } from '@rdlabo/ionic-angular-photo-editor';
import { PhotoEditorPage } from '@rdlabo/ionic-angular-photo-editor/editor';
import { createTuiImageEditor } from '@rdlabo/ionic-angular-photo-editor/editor/tui';

export const appConfig: ApplicationConfig = {
  providers: [providePhotoEditor({ createImageEditor: createTuiImageEditor })],
};

@Component({
  selector: 'app-edit-photo',
  imports: [IonButton],
  template: `<ion-button type="button" (click)="openEditor()">Edit photo</ion-button>`,
})
export class EditPhotoPage {
  private readonly modalCtrl = inject(ModalController);

  async openEditor(): Promise<void> {
    const componentProps = {
      requireSquare: false,
      value: 'https://picsum.photos/200/300',
      toolbarColorScheme: 'dark',
      labels: {
        save: '送信', // sustituye el valor predeterminado '保存'
      },
    } satisfies PhotoEditorProps;
    const modal = await this.modalCtrl.create({
      component: PhotoEditorPage,
      componentProps,
    });
    await modal.present();
    const { data } = await modal.onWillDismiss<PhotoEditorResult>();
    if (data?.action === 'save') {
      console.log(data.value);
    }
  }
}
```

## Resultado del modal

Al guardar, el modal se cierra y devuelve lo siguiente:

```typescript
interface PhotoEditorResult {
  action: 'save';
  value: string; // URL de datos de la imagen editada
}
```

Si el usuario cierra el modal sin guardar, no se devuelve ningún dato.

## Opciones

### requireSquare: boolean

Cuando se especifica `true`, la imagen debe ser recortada en un cuadrado antes de que se continúe con la edición.

### value: string

URL de la imagen o URL de los datos que se desean editar.

### toolbarColorScheme: 'light' | 'dark'

**Obligatorio.** Usa `dark` para una `ion-toolbar` oscura o negra y `light` para una barra de herramientas clara o blanca. La biblioteca no puede deducir la apariencia final de la barra a partir del CSS, la translucidez ni los cambios de tema en tiempo de ejecución. Consulta [Tema](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/theme).

### labels: Partial&lt;PhotoEditorLabels&gt;

Permite personalizar los textos de la interfaz. Las claves que omitas conservarán estos valores predeterminados en japonés:

| Clave        | Por defecto (ja)   |
| ---------- | -------------- |
| save       | 保存           |
| close      | 閉じる         |
| back       | 戻る           |
| apply      | 適用           |
| crop       | 切り抜き・回転 |
| rotate     | 回転           |
| cropCover  | 画像に合わせる |
| crop16x9   | 16対9          |
| cropSquare | 正方形         |
| cropFree   | 自由           |
| filter     | フィルター     |
| brightness | 明るさ         |
| original   | オリジナル     |
| invert     | 反転           |
| sepia      | セピア         |
| vintage    | ヴィンテージ   |
| blur       | ぼかし         |
| grayscale  | グレースケール |
| sharpen    | 輪郭           |
| emboss     | エンボス       |
