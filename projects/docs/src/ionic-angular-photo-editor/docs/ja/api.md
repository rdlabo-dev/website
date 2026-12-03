---
title: API
headingAliases:
  "entry-point": "%E3%82%A8%E3%83%B3%E3%83%88%E3%83%AA%E3%83%BC%E3%83%9D%E3%82%A4%E3%83%B3%E3%83%88"
  "editor": "%E7%94%BB%E5%83%8F%E7%B7%A8%E9%9B%86"
  "viewer": "%E7%94%BB%E5%83%8F%E3%81%AE%E9%96%B2%E8%A6%A7"
  "%E4%BB%BB%E6%84%8Fadapter": "%E4%BB%BB%E6%84%8F%E3%81%A7%E8%BF%BD%E5%8A%A0%E3%81%99%E3%82%8B%E3%82%A2%E3%83%80%E3%83%97%E3%82%BF%E3%83%BC"
---

`@rdlabo/ionic-angular-photo-editor` v22.0.11 の公開エントリーポイントを示します。コンポーネント、サービス、任意で追加する実装には、それぞれ専用のインポートパスがあります。

## エントリーポイント

| インポートパス                                         | 主なエクスポート                                                            |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-photo-editor`                | 設定、共有型、`PhotoLoadError`                                       |
| `@rdlabo/ionic-angular-photo-editor/editor`         | `PhotoEditorPage`                                                     |
| `@rdlabo/ionic-angular-photo-editor/editor/tui`     | `createTuiImageEditor`                                                |
| `@rdlabo/ionic-angular-photo-editor/viewer`         | `PhotoViewerPage`                                                     |
| `@rdlabo/ionic-angular-photo-editor/file`           | `PhotoFileService`                                                    |
| `@rdlabo/ionic-angular-photo-editor/file/capacitor` | `loadCapacitorPhotoCamera`                                            |

## 設定・写真読み込み

#### `function` providePhotoEditor(config?: PhotoEditorConfig): EnvironmentProviders

写真を読み込むときの既定値と、必要に応じて画像編集・カメラ用のアダプターを登録します。

#### `constant` PHOTO_EDITOR_CONFIG

解決済みの `maxSize`、ラベル、画像エディターのファクトリー、カメラのローダーを保持する Angular の DI トークンです。

#### `interface` PhotoEditorConfig

| プロパティ                      | 型                         | 説明                                      | 既定値     |
| ------------------------- | ---------------------------- | ------------------------------------------------ | ----------- |
| **`maxSize`**             | `number`                     | サイズ調整後の長辺のピクセル数。 | `1000`      |
| **`labels`**              | `Partial<PhotoFileLabels>`   | カメラ、アルバム、キャンセルの文言。 | `undefined` |
| **`createImageEditor`**   | `PhotoImageEditorFactory`    | 編集とサイズ調整に使うアダプター。 |             |
| **`loadCamera`**          | `PhotoCameraLoader`          | ネイティブのカメラやアルバムを使うためのアダプター。 |             |

#### `class` PhotoFileService

`@rdlabo/ionic-angular-photo-editor/file` からインポートします。ブラウザーや Capacitor で選択した写真を正規化します。

| メンバー                   | 型                                                     | 説明                                        |
| ------------------------ | -------------------------------------------------------- | -------------------------------------------------- |
| **`loadPhoto(options?)`** | `(options?: PhotoLoadOptions) => Promise<string[]>`      | 写真選択画面を開き、正規化した data URL を返します。 |

#### `interface` PhotoLoadOptions

| プロパティ          | 型                       | 説明                                          | 既定値                        |
| ------------- | -------------------------- | ---------------------------------------------------- | ------------------------------ |
| **`limit`**   | `number`                   | アルバムまたはブラウザーで一度に選べる画像の最大数。 | `1`                            |
| **`maxSize`** | `number`                   | サイズ調整後の長辺のピクセル数。 | 設定済みの `maxSize` または `1000` |
| **`labels`**  | `Partial<PhotoFileLabels>` | ネイティブのアクションシートに表示する文言を呼び出し単位で指定します。 | 設定済みのラベル                |

#### `class` PhotoLoadError

写真選択時に想定されるエラーを表す型です。読み取り専用の `code` には `PhotoLoadErrorCode` が入ります。

#### `type alias` PhotoLoadErrorCode

`'cancelled' | 'invalid-type' | 'unavailable'`

#### `interface` PhotoFileLabels

| プロパティ         | 型     | 説明          |
| ------------ | -------- | -------------------- |
| **`camera`** | `string` | カメラを選ぶ項目のラベル。 |
| **`album`**  | `string` | アルバムを選ぶ項目のラベル。 |
| **`cancel`** | `string` | キャンセルのラベル。 |

## 画像編集

#### `component` PhotoEditorPage

`@rdlabo/ionic-angular-photo-editor/editor` からインポートし、Ionic のモーダルで表示します。

| 入力                         | 型                           | 説明                                         | 既定値     |
| ----------------------------- | ------------------------------ | --------------------------------------------------- | ----------- |
| **`value`**                   | `string`                       | 画像の URL または data URL。必須。 |             |
| **`requireSquare`**           | `boolean`                      | 編集の前に画像を正方形に切り抜くよう求めます。 | `false`     |
| **`toolbarColorScheme`**      | `PhotoToolbarColorScheme`      | ヘッダーボタンの背後にあるツールバーの配色。必須。 |             |
| **`labels`**                  | `Partial<PhotoEditorLabels>`   | エディターのラベルを上書きします。 | `undefined` |

#### `interface` PhotoEditorProps

モーダルの `componentProps` の型です。上記の `value`、`requireSquare`、`toolbarColorScheme`、`labels` を指定できます。

#### `interface` PhotoEditorResult

| プロパティ         | 型       | 説明                         |
| ------------ | ---------- | ----------------------------------- |
| **`action`** | `'save'`   | 保存に成功したことを示します。 |
| **`value`**  | `string`   | 編集済み画像の data URL。 |

#### `interface` PhotoEditorLabels

次の文字列フィールドがあります。 `save`、`close`、`back`、`apply`、`crop`、`rotate`、`cropCover`、`crop16x9`、`cropSquare`、`cropFree`、`filter`、`brightness`、`original`、`invert`、`sepia`、`vintage`、`blur`、`grayscale`、`sharpen`、`emboss`。

## 画像の閲覧

#### `component` PhotoViewerPage

`@rdlabo/ionic-angular-photo-editor/viewer` からインポートし、Ionic のモーダルで表示します。

| 入力                           | 型                                              | 説明                                      | 既定値     |
| ------------------------------- | ------------------------------------------------- | ------------------------------------------------ | ----------- |
| **`imageUrls`**                 | `string[]`                                        | 画像の URL または data URL。必須。 |             |
| **`index`**                     | `number`                                          | 最初に表示する画像のインデックス。 | `0`         |
| **`isCircle`**                  | `boolean`                                         | 画像を円形で表示します。                         | `false`     |
| **`enableDelete`**              | `boolean`                                         | 削除ボタンを表示します。 | `false`     |
| **`enableFooterSafeArea`**      | `boolean`                                         | iOS でフッターにセーフエリア分の余白を追加します。 | `false`     |
| **`toolbarColorScheme`**        | `PhotoToolbarColorScheme`                         | ヘッダーボタンの背後にあるツールバーの配色。必須。 |             |
| **`imageAlt`**                  | `string \| ((url: string, index: number) => string)` | 画像の代替テキスト、またはそのテキストを返す関数。 | `''`        |
| **`labels`**                    | `Partial<PhotoViewerLabels>`                      | ビューアーのラベルを上書きします。 | `undefined` |

#### `interface` PhotoViewerProps

モーダルの `componentProps` の型です。`PhotoViewerPage` の入力と同じフィールドを持ちます。

#### `interface` PhotoViewerResult

| プロパティ         | 型       | 説明                         |
| ------------ | ---------- | ----------------------------------- |
| **`action`** | `'delete'` | 削除が要求されたことを示します。 |
| **`index`**  | `number`   | 選択した画像のインデックス。 |
| **`value`**  | `string`   | 選択した画像の URL または data URL。 |

#### `interface` PhotoViewerLabels

| プロパティ         | 型     | 説明          |
| ------------ | -------- | -------------------- |
| **`close`**  | `string` | 閉じるボタンのラベル。 |
| **`delete`** | `string` | 削除ボタンのラベル。 |

#### `type alias` PhotoToolbarColorScheme

`'light' | 'dark'`

## 任意で追加するアダプター

#### `function` createTuiImageEditor

`@rdlabo/ionic-angular-photo-editor/editor/tui` からインポートします。TUI Image Editor の実装を、バンドラーが解決できるチャンクとして遅延読み込みする `PhotoImageEditorFactory` です。

#### `function` loadCapacitorPhotoCamera

`@rdlabo/ionic-angular-photo-editor/file/capacitor` からインポートします。Capacitor Camera の実装を、バンドラーが解決できるチャンクとして遅延読み込みする `PhotoCameraLoader` です。

#### `type alias` PhotoImageEditorFactory

`(host: Element, options: PhotoImageEditorOptions) => Promise<PhotoImageEditor>`

#### `interface` PhotoImageEditorOptions

| プロパティ                 | 型     | 説明                         |
| -------------------- | -------- | ----------------------------------- |
| **`cssMaxWidth`**    | `number` | エディターのキャンバスの最大幅。 |
| **`cssMaxHeight`**   | `number` | エディターのキャンバスの最大高さ。 |

#### `interface` PhotoCropRect

数値フィールド `left`、`top`、`width`、`height` で表す矩形です。

#### `interface` PhotoImageEditor

画像編集アダプターが実装する最小限のインターフェースです。

| メンバー                   | 型                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| **`applyFilter`**         | `(type: string, options?: Exclude<PhotoFilterOptions, null>) => Promise<unknown>`             |
| **`crop`**                | `(rect: PhotoCropRect) => Promise<unknown>`                                                  |
| **`destroy`**             | `() => void`                                                                                 |
| **`getCropzoneRect`**     | `() => PhotoCropRect`                                                                        |
| **`hasFilter`**           | `(type: string) => boolean`                                                                  |
| **`loadImageFromFile`**   | `(file: File) => Promise<{ newWidth: number; newHeight: number }>`                            |
| **`removeFilter`**        | `(type: string) => Promise<unknown>`                                                         |
| **`rotate`**              | `(angle: number) => Promise<unknown>`                                                        |
| **`setCropzoneRect`**     | `(ratio?: number) => void`                                                                   |
| **`startDrawingMode`**    | `(mode: string) => void`                                                                     |
| **`stopDrawingMode`**     | `() => void`                                                                                 |
| **`toDataURL`**           | `(options?: { multiplier?: number }) => string`                                              |

#### `type alias` PhotoCameraLoader

`() => Promise<PhotoCameraAdapter>`

#### `interface` PhotoCameraAdapter

| メンバー           | 型                                                                          | 説明   |
| ---------------- | ----------------------------------------------------------------------------- | ------------- |
| **`getPhoto`**   | `(options: PhotoCameraOptions) => Promise<PhotoCameraImage>`                  | カメラで撮影します。 |
| **`pickImages`** | `(options: PhotoCameraOptions) => Promise<{ photos: PhotoCameraImage[] }>`     | アルバムから選択します。 |

#### `interface` PhotoCameraOptions

| プロパティ          | 型         | 説明                         |
| ------------- | ------------ | ----------------------------------- |
| **`quality`** | `number`     | 要求する画質。 |
| **`width`**   | `number`     | 要求する画像の幅。 |
| **`limit?`**  | `number`     | アルバムで一度に選べる画像の上限（任意）。 |
| **`source?`** | `'camera'`   | 入力元をカメラに限定する値（任意）。 |

#### `interface` PhotoCameraImage

| プロパティ           | 型     | 説明                    |
| -------------- | -------- | ------------------------------ |
| **`dataUrl?`** | `string` | 画像の data URL。 |
| **`webPath?`** | `string` | ブラウザーから参照できる画像の URL。 |

## 画像関連の補助型

#### `interface` PhotoFilter

描画済みのフィルタープレビューです。`name`、`type`、`option`、`data`、`width`、`height` を持ちます。

#### `type alias` PhotoFilterOptions

`{ blur: number } | { brightness: number } | { noise: number } | { blocksize: number } | { color: string; distance: number; useAlpha?: boolean } | { mode: string; color: string; alpha?: number } | { maskObjId: number } | null`

#### `interface` PhotoFilterPreset

フィルターメニューのプリセットです。`name`、`type`、`option` を持ちます。

#### `interface` PhotoSize

ピクセル単位の寸法を、数値の `width` と `height` で表します。
