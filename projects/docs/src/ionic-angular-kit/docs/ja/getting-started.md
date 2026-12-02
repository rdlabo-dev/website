---
title: はじめに
headingAliases:
  "entry-point": "%E3%82%A8%E3%83%B3%E3%83%88%E3%83%AA%E3%83%BC%E3%83%9D%E3%82%A4%E3%83%B3%E3%83%88"
---

`@rdlabo/ionic-angular-kit` は Ionic Angular アプリ向けに、型付きのストレージとオーバーレイ、Ionic 向けの Signal Forms アダプターを提供します。各製品の画面、ドメイン固有のルール、翻訳はアプリ側で管理します。

```sh
npm install @rdlabo/ionic-angular-kit
```

## まず設定を保存してみる

既存の Ionic Angular アプリの設定に Ionic Storage のプロバイダーを追加してください。ほかのプロバイダーもそのまま残します。

```ts
import { importProvidersFrom, type ApplicationConfig } from '@angular/core';
import { IonicStorageModule } from '@ionic/storage-angular';

export const appConfig: ApplicationConfig = {
  providers: [importProvidersFrom(IonicStorageModule.forRoot({ name: '__mydb' }))],
};
```

次のスタンドアロンコンポーネントを追加します。

```ts
import { Component, inject, signal } from '@angular/core';
import { IonButton } from '@ionic/angular';
import { disableHandler, KitStorageService } from '@rdlabo/ionic-angular-kit';

@Component({
  selector: 'app-preferences-demo',
  imports: [IonButton],
  template: `<ion-button type="button" (click)="disableHandler($event, save())">Save preference</ion-button>
    <p>{{ result() }}</p>`,
})
export class PreferencesDemo {
  private readonly storage = inject(KitStorageService);
  readonly result = signal('');
  readonly disableHandler = disableHandler;

  async save(): Promise<void> {
    await this.storage.set('theme', 'dark');
    this.result.set((await this.storage.get<string>('theme')) ?? '');
  }
}
```

既存のスタンドアロンページの `imports` に `PreferencesDemo` を追加し、テンプレートに `<app-preferences-demo>` を配置します。「Save preference」をクリックすると `dark` が表示されます。`KitStorageService` がストレージを自動で初期化します。

## 要件

| パッケージ | 対応バージョン |
| ----------------------------------------------- | ----------- |
| Angular                                         | 21.x〜22.x  |
| Ionic Angular                                   | 9.x         |
| RxJS                                            | 7.8.x       |
| Capacitor Core, App, Haptics, Keyboard, Network | 7.x〜8.x    |
| iOS／iPadOS の最小対応バージョン | 16.4 以降 |

コアパッケージは `@ionic/storage-angular` と Capacitor Core、App、Haptics、Keyboard、Network を必須のピア依存関係として宣言しています。コアの一部の機能だけを使う場合も、対応バージョンをインストールしてください。ネイティブアプリで `/offline` を使う場合は、アプリ側で Capacitor のメジャーバージョンに対応した `@capacitor-community/sqlite` をインストールして設定します。Kit のインストールには含まれません。

Firebase、Social Login、Live Update、Preferences、Status Bar、In-App Review、プリンター／PDF の依存パッケージは、各機能を使う場合にだけ必要です。利用するエントリーポイントに応じて、各プラグインが対応するバージョンをインストールしてください。Capacitor 8 専用のプラグインもあります。

`/auth-firebase/google` は `@capawesome/capacitor-google-sign-in` 0.1.x を使うため、Capacitor 8 が必要です。Capacitor 7 のアプリでは、Kit のコアと Capacitor 7 に対応するほかのエントリーポイントを利用できます。

利用するプロバイダーに対応するネイティブプラグインをインストールします。非推奨の `/auth-firebase/social` は後方互換性のために維持され、Apple と Facebook の両方を再エクスポートするため、両方のプラグインが必要です。インポート先は `/auth-firebase/apple` と `/auth-firebase/facebook` に移行できます。`/auth-firebase/internal` はプロバイダー間で共用する内部実装です。アプリ用の公開 API には含まれません。

ソーシャルログインのコールバックは、成功時に受け取った認証済みの `user` にリクエストを結び付けます。`before` または `success`（Google では `exchange` も）が失敗すると、`error` に通知して `{ status: false }` を返し、必ず `finally` を実行します。`error` や `finally` 自体が失敗すると、呼び出し元の Promise が拒否されます。Apple のネイティブ認証は iOS 専用で、Web では Firebase のポップアップを使います。ネイティブアダプターがキャンセルコードを返した場合だけキャンセルとして扱います。不明なネイティブエラーは `other` です。翻訳されたエラーメッセージからキャンセルを推測しないでください。

## エントリーポイント

| インポートパス | 役割 |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-kit`               | ストレージ、オーバーレイ、ガード、HTTP、リアルタイム通信、ディレクティブ、キーボード、ユーティリティー |
| `@rdlabo/ionic-angular-kit/offline`       | **実験的機能。** スコープ別のローカルレプリカ、Outbox、変更の取得と再送、リクエストポリシー |
| `@rdlabo/ionic-angular-kit/theme`         | ライト／ダークテーマの保存とネイティブのステータスバーとの同期 |
| `@rdlabo/ionic-angular-kit/forms`         | Angular Signal Forms に対応する Ionic のエラーメッセージと状態を示す CSS クラス |
| `@rdlabo/ionic-angular-kit/review`        | 呼び出しの頻度を制限するネイティブのアプリ内レビュー |
| `@rdlabo/ionic-angular-kit/printer`       | DOM の PNG 変換、Brother のラベル印刷、PDF 用の補助関数 |
| `@rdlabo/ionic-angular-kit/auth-firebase` | Firebase の依存関係の設定と認証処理 |
| `@rdlabo/ionic-angular-kit/auth-firebase/apple` | Apple でのサインインとアカウント連携（Apple プラグインのみ） |
| `@rdlabo/ionic-angular-kit/auth-firebase/facebook` | Facebook でのログイン、アカウント連携、ログアウト（Facebook プラグインのみ） |
| `@rdlabo/ionic-angular-kit/auth-firebase/google` | Google のポップアップ／ネイティブでのサインイン、Firebase セッションへの連携、ログアウト |
| `@rdlabo/ionic-angular-kit/auth-firebase/social` | **非推奨。互換性のため維持。** Apple と Facebook の補助関数 |
| `@rdlabo/ionic-angular-kit/app-update`    | Angular Service Worker による、バージョンの混在を防ぐ更新切り替え |
| `@rdlabo/ionic-angular-kit/live-update`   | Capawesome Live Update に起動準備の完了を通知するプロバイダー |

エントリーポイントを分けることで、任意のネイティブプラグインや SDK がコアのバンドルに含まれるのを防ぎます。

`/offline` 全体は実験的機能で、Kit のセマンティックバージョニングによる互換性保証の対象外です。安定版になるまで、マイナーリリースやパッチリリースでも公開 API、永続化スキーマ、同期の挙動に互換性のない変更が入ることがあります。使用時は Kit のバージョンを固定し、更新のたびに移行ガイドを確認してください。

## 必要な機能だけを設定する

多くの機能では、ルート、表示文言、認証情報、アプリ固有の副作用を、プロバイダーに渡すコールバックで指定します。まず[ストレージとオーバーレイ](/ionic-angular-kit/docs/storage-overlays)と[フォーム](/ionic-angular-kit/docs/forms)を参照してください。

## ドキュメント

- [ストレージとオーバーレイ](/ionic-angular-kit/docs/storage-overlays)
- [フォーム](/ionic-angular-kit/docs/forms)
- [ESLintでKitの使い方をチェック](/docs/eslint)
- [認証・HTTP](/ionic-angular-kit/docs/auth-http)
- [オフラインとリアルタイム通信](/ionic-angular-kit/docs/offline-realtime)
- [任意機能](/ionic-angular-kit/docs/optional-features)
