---
title: Photo Editor
headingAliases:
  "modal-result": "%E3%83%A2%E3%83%BC%E3%83%80%E3%83%AB%E3%81%AE%E6%88%BB%E3%82%8A%E5%80%A4"
  "options": "%E3%82%AA%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3"
---

[インストール](/docs/readme#installation)後、ボタンを押したときや既存ページのメソッドから、Ionic のモーダルで `PhotoEditorPage` を表示できます。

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
        save: '送信', // override default '保存'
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

## モーダルの戻り値

保存するとモーダルが閉じ、次のデータが返ります。

```typescript
interface PhotoEditorResult {
  action: 'save';
  value: string; // data URL of the edited image
}
```

保存せずに閉じると、データは返りません。

## オプション

### requireSquare: boolean

`true` の場合、ユーザーは画像を正方形に切り抜いてから編集を続けます。

### value: string

編集する画像の URL または data URL。

### toolbarColorScheme: 'light' | 'dark'

**必須。** `ion-toolbar` の背景が暗色・黒なら `dark`、明色・白なら `light` を指定します。CSS、半透明表示、実行時のテーマ変更が最終的な配色に影響するため、ライブラリでは自動判定できません。[テーマ](/docs/theme)も参照してください。

### labels: Partial&lt;PhotoEditorLabels&gt;

ボタンなどの文言を上書きします。指定しなかったキーには既定の日本語が使われます。

| キー | 既定値（日本語） |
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
