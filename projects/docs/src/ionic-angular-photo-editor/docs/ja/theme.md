---
title: テーマ
headingAliases:
  "toolbar-color-scheme": "%E3%83%84%E3%83%BC%E3%83%AB%E3%83%90%E3%83%BC%E3%81%AE%E9%85%8D%E8%89%B2"
---

[インストール](/docs/readme#installation)後、エディターの配色を変更できます。

既定の配色はライブラリのスタイルシートで定義されています。変更したい色の CSS カスタムプロパティを上書きしてください。

```scss
:root {
  --ion-photo-editor-background: #2a2a2a;
  --ion-photo-editor-background-tint: #414141;

  --ion-photo-editor-color: #f0f0f0;
  --ion-photo-editor-color-tint: #dbdbdb;

  --ion-photo-editor-primary: #4d8dff;
  --ion-photo-editor-danger: #f24c58;
  --ion-photo-editor-success: #2dd55b;

  --ion-photo-editor-header-button-color-on-light: #222428;
  --ion-photo-editor-header-button-color-on-dark: #f4f5f8;
}
```

定義元は [`core.scss`](https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/photo-editor/src/lib/pages/core.scss) です。

## ツールバーの配色

`PhotoEditorPage` と `PhotoViewerPage` では、モーダルの `componentProps` に `toolbarColorScheme: 'light' | 'dark'` を指定してください。`ion-toolbar` の背景が暗色・黒なら `dark`、明色・白なら `light` を使います。CSS、半透明表示、実行時のテーマ変更が最終的な配色に影響するため、アプリ側で明示します。

`@rdlabo/ionic-theme-ios26` v3 を使う場合は、iOS 26 テーマとダークモードのスタイルを読み込んだ後に、必要に応じて次の連携用スタイルシートをインポートします。

```scss
@import '@rdlabo/ionic-theme-ios26/dist/css/ionic-theme-ios26.css';
@import '@ionic/angular/css/palettes/dark.class.css';
@import '@rdlabo/ionic-theme-ios26/dist/css/ionic-theme-ios26-dark-class.css';
@import '@rdlabo/ionic-angular-photo-editor/css/ios26-header-button-color-scheme.css';
```

必要に応じて、ダークモードのインポートを Always または System 用に置き換えてください。ヘッダー部分の配色をアプリ全体の配色より優先するため、Photo Editor の連携用スタイルシートは最後に読み込みます。iOS 26 テーマを使わないアプリではこのスタイルシートを読み込まず、Ionic のボタンの前景色だけが通常どおり切り替わります。
