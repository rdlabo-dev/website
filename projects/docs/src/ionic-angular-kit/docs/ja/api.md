---
title: API
headingAliases:
  "core": "%E3%82%B3%E3%82%A2"
  "optional-entry-point": "%E4%BB%BB%E6%84%8F%E3%81%A7%E5%88%A9%E7%94%A8%E3%81%99%E3%82%8B%E3%82%A8%E3%83%B3%E3%83%88%E3%83%AA%E3%83%BC%E3%83%9D%E3%82%A4%E3%83%B3%E3%83%88"
---

`@rdlabo/ionic-angular-kit` v22.0.8 の公開エントリーポイントと、各パスから利用できる API の一覧です。ライフサイクルや組み込み時の要件は各ガイドを参照してください。

## コア

#### `module` @rdlabo/ionic-angular-kit

| 機能 | 主なエクスポート | ガイド |
| -------------- | ------------------------------------------------------------------- | ------------------------------------------- |
| ストレージ | `KitStorageService`, `kitClearStoragePreservingKeys` | [ストレージとオーバーレイ](/docs/storage-overlays) |
| オーバーレイ | `provideKitOverlay`, `KitOverlayController`, `KitLoadingController` | [ストレージとオーバーレイ](/docs/storage-overlays) |
| 認証 | `provideKitAuth`、ガード関数、`KitAuthAccessService` | [認証・HTTP](/docs/auth-http) |
| HTTP           | `provideKitHttp`, `kitAuthInterceptor`, `KIT_SKIP_ERROR_NOTIFICATIONS`                              | [認証・HTTP](/docs/auth-http)               |
| リアルタイム通信 | `KitRealtimeConnection`, `KitRealtimeLivenessWatchdog` | [オフラインとリアルタイム通信](/docs/offline-realtime) |

起動時のログインリクエストを共有する `KitAuthLoginExchange` と `kitPreloadAuthLoginForNavigation` です。[認証・HTTP](/docs/auth-http)を参照してください。

## 任意で利用するエントリーポイント

#### `module` @rdlabo/ionic-angular-kit/offline

オフラインリポジトリ、レプリカの同期、Outbox、リクエストポリシー、スキーマ、ユーザーの識別、復旧に関する API です。アプリで依存関係を組み立てる際には、`provideOffline` または用途別のプロバイダーを使います。

`OfflineStorageLifecycle` と `OfflineStorageGenerationChangedError` で、明示的に破棄可能としたストレージ世代を管理します。[オフラインとリアルタイム通信](/docs/offline-realtime)を参照してください。

#### `module` @rdlabo/ionic-angular-kit/offline/storage-generation

`inspectOfflineStorageGeneration` は、オフラインランタイムを事前に読み込まずに、起動時にストレージの世代マーカーを確認します。

#### `module` @rdlabo/ionic-angular-kit/forms

`KitIonicFormField`、`provideKitIonicSignalForms`、`kitDefaultSignalFormErrorMessage`、`KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER`、`KitSignalFormErrorMessageResolver` で Angular 22 の Signal Forms を Ionic のフォームコントロールに接続します。[フォーム](/docs/forms)も参照してください。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase

Firebase Authentication のプロバイダーと、サインイン、ユーザー登録、アカウント連携、再認証、検証、パスワードやアカウントの更新に使う型付き関数です。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/apple

Apple でのサインイン、アカウント連携に使う補助関数と、レスポンスやオプションの型です。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/facebook

Facebook でのログイン、アカウント連携、ログアウトに使う補助関数と、レスポンスやオプションの型です。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/google

Google のポップアップ認証またはネイティブ認証、Firebase セッションへの連携、ログアウトに使う補助関数と、レスポンスやオプションの型です。

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/social

**非推奨。互換性のため維持しています。** Apple と Facebook の認証用の補助関数と、レスポンスやオプションの型です。両方のプラグインが必要になるため、プロバイダー別のエントリーポイントを優先してください。

#### `module` @rdlabo/ionic-angular-kit/app-update

`provideKitAppUpdate` と `KitAppUpdateService` で Angular Service Worker による更新を制御します。

#### `module` @rdlabo/ionic-angular-kit/live-update

Live Updateの起動準備を連携する `provideLiveUpdateReadiness` です。

#### `module` @rdlabo/ionic-angular-kit/printer

PDF のレイアウト、DOM の PNG 変換、プレビュー、ダウンロード、回転、用紙サイズ、Brother Print の設定に使う補助関数です。

#### `module` @rdlabo/ionic-angular-kit/review

`kitRequestReview` と `KitRequestReviewOptions` でネイティブのアプリ内レビューを要求します。

#### `module` @rdlabo/ionic-angular-kit/theme

`provideKitTheme`、`KitThemeController`、`KitThemeConfig`、`KitThemeMode` でテーマの選択を保存します。
