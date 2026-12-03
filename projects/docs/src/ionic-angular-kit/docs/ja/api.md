---
title: API
headingAliases:
  "core": "%E3%82%B3%E3%82%A2"
  "optional-entry-point": "%E4%BB%BB%E6%84%8F%E3%81%A7%E5%88%A9%E7%94%A8%E3%81%99%E3%82%8B%E3%82%A8%E3%83%B3%E3%83%88%E3%83%AA%E3%83%BC%E3%83%9D%E3%82%A4%E3%83%B3%E3%83%88"
---

`@rdlabo/ionic-angular-kit` v22.0.11 の公開エントリーポイントと、各パスから利用できる API の一覧です。ライフサイクルや組み込み時の要件は各ガイドを参照してください。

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

キーを付けた書き込みが既にサーバーで適用された可能性を調べるには、`isWriteOutcomeUnknown(error)` を使います。`parseRetryAfterMs(error)` は、`Retry-After` ヘッダーの秒数または HTTP 日付をミリ秒単位の待ち時間に変換します。ヘッダーがない場合や値が不正な場合は `null` を返します。

## 任意で利用するエントリーポイント

#### `module` @rdlabo/ionic-angular-kit/offline

オフラインリポジトリ、レプリカの同期、Outbox、リクエストポリシー、スキーマ、ユーザーの識別、復旧に関する API です。アプリで依存関係を組み立てる際には、`provideOffline` または用途別のプロバイダーを使います。

`OfflineStorageLifecycle` と `OfflineStorageGenerationChangedError` で、明示的に破棄可能としたストレージ世代を管理します。[オフラインとリアルタイム通信](/docs/offline-realtime)を参照してください。

フォアグラウンドの書き込みを Outbox に引き継ぐときは、元のペイロードと `commandId` を `EnqueueOfflineCommand` に渡します。サーバーが既に書き込みを適用した可能性がある場合は `serverCommitUnknown` を有効にします。自動再試行を許可する最も早い時刻は、Unix エポックからのミリ秒数で `retryAt` に指定します。再送時、送信中のコマンドや既に適用された可能性があるコマンドでは、`offlineCommandWithBaseRevision` が元のリビジョンを保持します。

別の集約にある先行コマンドの完了を待ってから書き込む必要がある場合は、任意のフック `OfflineCommandExecutor.blockedByEarlierCommands` を実装します。引数には、送信候補のコマンド、別の集約にある未確認の先行コマンド、参照用の `OfflineRepositoryReader` が渡されます。追加の読み取りにはこのリーダーを使い、送信を延期する場合は true を返してください。Kit は送信対象を確保する前と再試行をスケジュールするときに依存関係を確認します。

古いバージョンが HTTP 408 を理由にコマンドを恒久的な拒否として保存していた場合、Outbox は読み出し時にそのコマンドを同じキーで再試行できる状態に戻し、サーバーでの結果を不明として扱います。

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
