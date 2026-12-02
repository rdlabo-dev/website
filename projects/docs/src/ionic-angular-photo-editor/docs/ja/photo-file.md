---
title: PhotoFileService
headingAliases:
  "browser%3A-%E9%81%B8%E3%82%93%E3%81%A7%E8%A1%A8%E7%A4%BA%E3%81%99%E3%82%8B": "%E3%83%96%E3%83%A9%E3%82%A6%E3%82%B6%E3%83%BC%E3%81%A7%E5%86%99%E7%9C%9F%E3%82%92%E9%81%B8%E3%82%93%E3%81%A7%E8%A1%A8%E7%A4%BA%E3%81%99%E3%82%8B"
  "native-camera%E3%83%BBalbum": "%E3%83%8D%E3%82%A4%E3%83%86%E3%82%A3%E3%83%96%E3%81%AE%E3%82%AB%E3%83%A1%E3%83%A9%E3%81%A8%E3%82%A2%E3%83%AB%E3%83%90%E3%83%A0"
  "browser%E3%81%AE%E5%8B%95%E4%BD%9C": "%E3%83%96%E3%83%A9%E3%82%A6%E3%82%B6%E3%83%BC%E3%81%A7%E3%81%AE%E5%8B%95%E4%BD%9C"
  "capacitor%E3%81%AE%E5%8B%95%E4%BD%9C": "capacitor-%E3%81%A7%E3%81%AE%E5%8B%95%E4%BD%9C"
  "errors": "%E3%82%A8%E3%83%A9%E3%83%BC"
  "default-labels-(ja)": "%E6%97%A2%E5%AE%9A%E3%81%AE%E3%83%A9%E3%83%99%E3%83%AB%EF%BC%88%E6%97%A5%E6%9C%AC%E8%AA%9E%EF%BC%89"
---

ブラウザーではファイル選択画面から、ネイティブアプリではカメラやアルバムから写真を読み込めます。先に[インストール](/docs/readme#installation)を済ませてください。

## ブラウザーで写真を選んで表示する

`loadPhoto` は画像編集アダプターで画像のサイズを調整するため、`createImageEditor` が必要です。Web 専用アプリでは `loadCamera` は省略できます。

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

## ネイティブのカメラとアルバム

`@capacitor/camera` をインストールし、各プラットフォームで必要な権限を設定してから `loadCapacitorPhotoCamera` を登録します。ネイティブアプリでは、アクションシートでカメラまたはアルバムを選びます。呼び出し時に指定した `labels` は、`providePhotoEditor({ labels })` で設定した文言に上書き適用されます。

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

各プラットフォームの写真選択画面を開き、画像を正規化した data URL として返します。

| オプション | 既定値 | 説明 |
| --------- | ------------------------------ | ---------------------------------------------- |
| `limit` | `1` | 一度に選べる画像の最大数（アルバムと Web のみ）。 |
| `maxSize` | 設定済みの `maxSize` または `1000` | サイズ調整後の長辺のピクセル数。 |
| `labels` | 設定済みの `labels` | アクションシートのボタンに表示する文言（Capacitor のみ）。 |

### ブラウザーでの動作

Web では、`loadPhoto()` が非表示の `<input type="file">` を同期的に作成して `document.body` に追加し、ユーザー操作を処理するのと同じイベントループのターンで `click()` を呼び出します。これにより WebKit の一時的なユーザーアクティベーションが維持されます。この入力要素には固定 ID がなく、選択またはキャンセル後に削除されます。

`index.html` にファイル選択用の入力要素をあらかじめ配置しないでください。

### Capacitor での動作

`/file/capacitor` から `loadCapacitorPhotoCamera` を登録します。ブラウザー専用アプリは、`@capacitor/camera` を導入せずに基本の `/file` エントリーポイントを使えます。

### エラー

写真の読み込みで想定されているエラーは、`PhotoLoadError` としてスローされます。

| コード | 発生する条件 |
| -------------- | -------------------------------------------------------- |
| `cancelled` | ユーザーが写真選択画面またはアクションシートを閉じた。 |
| `invalid-type` | 選んだファイルが画像ではない（Web のみ）。 |
| `unavailable` | 権限の取得、プラグインの利用、写真の選択、ファイルの読み込み、または画像のサイズ調整に失敗した。 |

## 既定のラベル（日本語）

アプリ全体でも呼び出し時にも `labels` を指定しなかった場合は、次の文言が表示されます。

| キー | 既定値（日本語） |
| ------ | ---------------- |
| camera | カメラ撮影       |
| album  | アルバムから選択 |
| cancel | キャンセル       |

## providePhotoEditor(config?)

`app.config.ts` でアプリ全体の既定値を登録します。`PhotoFileService` はここからアダプターと `maxSize`、`labels` の既定値を読み込みます。呼び出し時にも同じ項目を指定すると、その呼び出しに限り、指定した値が優先されます。画像のサイズ調整には `createImageEditor`、ネイティブの写真選択には `loadCamera` が必要です。必要なアダプターがない場合は、`code: 'unavailable'` の `PhotoLoadError` がスローされます。
