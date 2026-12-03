---
title: はじめに
headingAliases:
  "installation": "%E3%82%A4%E3%83%B3%E3%82%B9%E3%83%88%E3%83%BC%E3%83%AB"
  "viewer%E3%83%BB%E3%83%8D%E3%82%A4%E3%83%86%E3%82%A3%E3%83%96%E3%82%AB%E3%83%A1%E3%83%A9%E3%82%92%E8%BF%BD%E5%8A%A0%E3%81%99%E3%82%8B": "%E3%83%93%E3%83%A5%E3%83%BC%E3%82%A2%E3%83%BC%E3%81%A8%E3%83%8D%E3%82%A4%E3%83%86%E3%82%A3%E3%83%96%E3%82%AB%E3%83%A1%E3%83%A9%E3%82%92%E8%BF%BD%E5%8A%A0%E3%81%99%E3%82%8B"
  "package-entry-point": "%E3%83%91%E3%83%83%E3%82%B1%E3%83%BC%E3%82%B8%E3%81%AE%E3%82%A8%E3%83%B3%E3%83%88%E3%83%AA%E3%83%BC%E3%83%9D%E3%82%A4%E3%83%B3%E3%83%88"
---

Ionic Angular アプリのモーダルで写真を編集・閲覧できます。ブラウザーでのファイル選択に対応し、Capacitor アプリではカメラやアルバムも利用できます。

## インストール

```bash
npm install @rdlabo/ionic-angular-photo-editor tui-image-editor
```

## ブラウザで写真を選んで表示する

`loadPhoto` が画像のサイズ調整に使う TUI のアダプターを登録します。次の例では、ファイルを選ぶと、戻り値の data URL を使って画像を表示します。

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

「Select photo」をクリックして画像を選ぶと、プレビューが表示されます。ネイティブのカメラやアルバムを使うための設定は [PhotoFileService](/docs/photo-file) を参照してください。

## ビューアーとネイティブカメラを追加する

追加する機能に合わせて依存をインストールします。

```bash
# viewer
npm install swiper

# native camera and album selection
npm install @capacitor/camera
```

ネイティブカメラを使う場合は、[カメラの権限](https://capacitorjs.com/docs/apis/camera#android-configuration)と [PhotoFileService](/docs/photo-file) のアダプターを設定します。iOS アプリは iOS／iPadOS 16.4 以降が対象です。

## パッケージのエントリーポイント

| インポートパス | エクスポートする項目 |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-photo-editor`                | 型、`providePhotoEditor`、`PHOTO_EDITOR_CONFIG`、`PhotoLoadError` |
| `@rdlabo/ionic-angular-photo-editor/editor`         | `PhotoEditorPage`                                                    |
| `@rdlabo/ionic-angular-photo-editor/editor/tui` | 必要に応じて追加する `createTuiImageEditor` アダプター |
| `@rdlabo/ionic-angular-photo-editor/viewer`         | `PhotoViewerPage`                                                    |
| `@rdlabo/ionic-angular-photo-editor/file`           | `PhotoFileService`                                                   |
| `@rdlabo/ionic-angular-photo-editor/file/capacitor` | 必要に応じて追加する `loadCapacitorPhotoCamera` アダプター |

コンポーネントとサービスは、それぞれの専用エントリーポイントからインポートしてください。共有の型と設定はパッケージのルートからインポートします。

## 編集目的から選ぶ

| 目的                                   | ガイド                                  |
| -------------------------------------- | --------------------------------------- |
| カメラまたはアルバムから写真を読み込む | [PhotoFileService](/docs/photo-file) |
| モーダルで写真を切り抜く・編集する | [Photo Editor](/docs/editor) |
| モーダルで画像を閲覧する | [Photo Viewer](/docs/viewer) |
| エディターの色を変更する | [テーマ](/docs/theme) |
| 以前のバージョンから更新する | [移行ガイド](https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/docs/migration.md#rdlaboionic-angular-photo-editor) |
