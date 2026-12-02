---
title: 任意機能
headingAliases:
  "web%E3%82%A2%E3%83%97%E3%83%AA%E3%82%B1%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%81%AEupdate": "web-%E3%82%A2%E3%83%97%E3%83%AA%E3%81%AE%E6%9B%B4%E6%96%B0"
  "theme%E3%83%BBreview": "%E3%83%86%E3%83%BC%E3%83%9E%E3%81%A8%E3%82%A2%E3%83%97%E3%83%AA%E5%86%85%E3%83%AC%E3%83%93%E3%83%A5%E3%83%BC"
  "printer": "%E5%8D%B0%E5%88%B7"
---

任意の機能には専用のエントリーポイントがあります。使用しない機能のネイティブプラグインや SDK をアプリに含めずに済みます。

## Web アプリの更新

`/app-update` の `provideKitAppUpdate()` は、起動前に Angular Service Worker が新版のファイル一式を取得済みか確認します。更新確認の待ち時間よりも入力中のデータを確実に保つことを優先する場合は、既定の方式を使います。

実行に必要なチャンクをすべて先読みするアプリでは、起動を待たせずに更新を確認する方式も選べます。

```ts
provideKitAppUpdate({ strategy: 'background' });
```

`background` では、Angular の初回描画前ならページを再読み込みします。初回描画後に見つかった更新は、入力内容を失わないよう、次にページが読み込まれるまで保留します。

`confirm` を選ぶと、すぐに更新するかをユーザーに確認できます。確認処理は初回描画後、Angular のインジェクションコンテキストで実行されます。依存関係は非同期処理に入る前に同期的に解決してください。`true` を返すとダウンロード済みの新版で再読み込みし、`false` なら次にページが読み込まれるまで更新を保留します。別のアラートが表示されているなど、確認画面を出せなかった場合は `undefined` を返すと後で再試行します。

```ts
provideKitAppUpdate({
  strategy: 'confirm',
  promptForUpdate: () =>
    inject(KitOverlayController).tryAlertConfirm({
      header: 'The latest version is ready',
      message: 'Reload now to update?',
      okText: 'Reload and update',
    }),
});
```

どちらの方式でも `activateUpdate()` は呼びません。実行中のアプリ本体に別バージョンの遅延読み込みチャンクが混在するのを防ぐためです。起動時に現在の世代を復旧できない場合は、現在の履歴の状態とオフラインでの再試行ループを防ぐ仕組みを維持し、`ngsw-bypass` を使って一度だけ再試行します。

## テーマとアプリ内レビュー

`provideKitTheme()` と `KitThemeController` はユーザーの設定を保存します。ユーザーが上書きするまでは `prefers-color-scheme` に従い、アプリが指定した配色用の CSS クラスを切り替えて Android のステータスバーにも反映します。

```ts
provideKitTheme({
  storageKey: 'theme',
  darkClasses: ['ion-palette-dark'],
  lightClasses: ['ion-palette-light'],
});
```

`/review` の `kitRequestReview()` でネイティブのレビューダイアログを要求できます。要求はアプリが設定した期間内に最大一回で、Web では何も行いません。

## 印刷

`/printer` は、DOM の PNG 変換、画像の回転、Brother Print の設定、複数ページのラベル配置、PDF 生成に使える純粋関数を提供します。用紙を選ぶ画面、読み込み中の表示、保存、転送、印刷部数の指定はアプリ側で実装します。

## Firebase認証

`/auth-firebase` では `provideKitFirebase()` で `firebase/auth` を初期化できます。認証処理には `KIT_FIREBASE_AUTH`、`kitSignIn`、`kitSignUp`、`kitSignOut`、`kitResolveAuthStatus`、`kitReauthWithRetry` などを利用できます。

読み込み中の表示、画面遷移、エラー表示はアプリ側のフックで実装します。ソーシャル認証は `/auth-firebase/apple`、`/auth-firebase/facebook`、`/auth-firebase/google` に分かれ、利用するプロバイダーのプラグインだけが必要です。統合版の `/auth-firebase/social` は**非推奨ですが後方互換性のため維持されます**。Apple は `/apple`、Facebook は `/facebook` からのインポートに移行してください。

互換用のエントリーポイントは引き続き Apple と Facebook の両方のプラグインを読み込みます。実行時の関数参照は同一で、既存の Apple のレスポンスオブジェクトを使うコードもそのまま動作します。

ソーシャル認証の補助関数は `before` の実行前に現在の Firebase ユーザーを記録し、非同期処理の前後で同じユーザーか確認します。成功時のフックには実際に認証された `user` が渡ります。バックエンドへのリクエストを同じセッションに結び付けるために使ってください。同じ `Auth` に対する Apple、Facebook、Google の認証処理が重なると、後から開始した処理は、自身の `before` や SDK 呼び出しを実行する前に `error('other', error)` に通知し、`status: false` を返します。この排他制御は後始末の間も有効です。異なる `Auth` インスタンスは独立しています。

メールアドレスとパスワードによる認証、サインアウト、Firebase の直接呼び出しと競合しないよう、アプリ側でも調整してください。排他制御の対象は同じ JavaScript 実行コンテキスト内の Kit のソーシャル認証処理です。開始済みの Firebase リクエストの取り消し、完了済みのプロバイダー連携の巻き戻し、別タブからの変更の直列化はできません。

`before`、認証情報の交換、`success` が失敗した場合はエラー通知フックが実行され、`status: false` が返ります。呼び出しが重なった場合も含め、`finally` は必ず実行されます。`error` または `finally` 自体が失敗すると Promise は拒否されます。画面の後始末はフックで行ってください。

Apple 認証を利用する場合は、`@capacitor-community/apple-sign-in` を `@capawesome/capacitor-apple-sign-in`（`>=0.1.4 <1`）に入れ替え、`npx cap sync` を実行します。非推奨の `/social` を使う場合も同じ移行が必要です。インポートとレスポンス型には互換性がありますが、ネイティブプラグインの変更を反映するにはアプリの再ビルドが必要です。

Apple 認証では、iOS はネイティブのサインイン、Web は Firebase のポップアップを使います。この補助関数は Android の Service ID とリダイレクト設定を公開していません。Capawesome の型付きエラー `SIGN_IN_CANCELED` をキャンセルとして通知し、ほかのネイティブエラーは処理の失敗として扱います。ネイティブの `idToken` は従来のレスポンスの `identityToken` に対応します。Web の `authorizationCode` は `null` で、ポップアップのアクセストークンは `accessToken` として別に返ります。

## Live Update

`/live-update` の `provideLiveUpdateReadiness()` は、Angular が安定し、最初のルートへの遷移が完了し、アニメーションが一フレーム進むのを待ってから Capawesome の `LiveUpdate.ready()` を呼びます。Web では何も行いません。

Live Update は既存アプリの Web 層だけを置き換えます。ネイティブコード、Capacitor の設定、プラグインのバージョンを変更した場合は、ストア配布用にビルドし、そのビルド番号に対応するチャネルを新しく用意します。
