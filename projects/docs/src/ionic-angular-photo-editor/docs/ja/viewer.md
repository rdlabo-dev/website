---
title: Photo Viewer
headingAliases:
  "modal-result": "%E3%83%A2%E3%83%BC%E3%83%80%E3%83%AB%E3%81%AE%E6%88%BB%E3%82%8A%E5%80%A4"
  "options": "%E3%82%AA%E3%83%97%E3%82%B7%E3%83%A7%E3%83%B3"
---

[インストール](/docs/readme#installation)後、ボタンを押したときや既存ページのメソッドから、Ionic のモーダルで `PhotoViewerPage` を表示できます。ビューアーには `swiper` もインストールしてください。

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

## モーダルの戻り値

削除ボタンをタップするとモーダルが閉じ、次のデータが返ります。

```typescript
interface PhotoViewerResult {
  action: 'delete';
  index: number;
  value: string; // URL of the image at index
}
```

閉じるボタンや下方向へのスワイプで閉じると、データは返りません。

## オプション

### imageUrls: string[]

**必須。** 表示する画像の URL または data URL。

### index: number

最初に表示するスライドのインデックス。既定値は `0` です。

### isCircle: boolean

`true` の場合、画像を円形で描画します。

### enableDelete: boolean

`true` の場合、削除ボタンを表示します。

### enableFooterSafeArea: boolean

`true` の場合、iOS でフッターにセーフエリア分の余白を追加します。

### toolbarColorScheme: 'light' | 'dark'

**必須。** `ion-toolbar` の背景が暗色・黒なら `dark`、明色・白なら `light` を指定します。[テーマ](/docs/theme)も参照してください。

### imageAlt: string | ((url: string, index: number) => string)

各スライドの画像の代替テキスト（`alt`）。既定値は空文字列です。画像の URL やインデックスに応じて文言を変える場合は関数を渡します。

### labels: Partial&lt;PhotoViewerLabels&gt;

ボタンなどの文言を上書きします。指定しなかったキーには既定の日本語が使われます。

| キー | 既定値（日本語） |
| ------ | ------------ |
| close  | 閉じる       |
| delete | 削除         |

閉じるボタンの `aria-label` にも `close` の文言が使われます。
