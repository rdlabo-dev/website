---
title: 認証・HTTP
---

## アクセス権限

`provideKitAuth()` は `user`、`confirm`、`required`、`anonymous`、`unavailable` の認証状態に対応する関数形式のルートガードを設定します。リダイレクト先とアプリ固有の副作用はアプリ側で指定します。次の例の `AuthService` はアプリ側のサービスです。`authState` の Observable と、必要に応じてライフサイクルコールバックを用意してください。

`KitAuthAccessService` は現在のセッションで実行できる操作を公開します。

| モード | ローカルレプリカ・Outbox | 認証付き HTTP・リアルタイム通信・同期 |
| -------- | --------------------- | ------------------------ |
| `none`   | 不可                  | 不可                     |
| `local`  | 可                    | 不可                     |
| `remote` | 可                    | 可                       |

認証元から確定的な `required` の結果が返された場合はサインアウト状態であり、オフラインアクセスを許可してはいけません。以前に検証したローカルセッションを有効化できるのは、通信結果が `unavailable` の場合だけです。

```ts
import { inject } from '@angular/core';
import type { Routes } from '@angular/router';
import {
  kitRequireAuthorizedGuard,
  kitRequireConfirmingGuard,
  kitRequiredUnauthorizedGuard,
  provideKitAuth,
} from '@rdlabo/ionic-angular-kit';
import { AuthService } from './auth.service';

provideKitAuth(() => {
  const auth = inject(AuthService);
  return {
    authState: () => auth.state$,
    redirects: {
      whenAuthorized: '/home',
      whenConfirming: '/auth/confirm',
      whenNotConfirming: '/auth/signin',
      whenUnauthorized: '/auth',
    },
  };
});

export const routes: Routes = [
  { path: 'auth/signin', canActivate: [kitRequiredUnauthorizedGuard], loadComponent: () => import('./signin.page').then((m) => m.SigninPage) },
  { path: 'auth/confirm', canActivate: [kitRequireConfirmingGuard], loadComponent: () => import('./confirm.page').then((m) => m.ConfirmPage) },
  { path: 'home', canActivate: [kitRequireAuthorizedGuard], loadComponent: () => import('./home.page').then((m) => m.HomePage) },
];
```

ルート定義では `kitRequiredUnauthorizedGuard`、`kitRequireConfirmingGuard`、`kitRequireAuthorizedGuard` を使います。保護されたルートの非同期認可を開始すると、新たな認可リースの検証が成功するまで、以前のリモートアクセス権は一時停止されます。

## 起動時のログインリクエストを共有する

`KitAuthLoginExchange<Identity, Result>` は処理中のバックエンドログインリクエストを共有します。事前取得した結果（失敗を含む）は、起点のナビゲーションが継続している間、完了後最大30秒まで認可で一度だけ消費できます。その後の認可呼び出しは新しいリクエストを実行します。権限のキャッシュではありません。

アプリの認証サービスでインスタンスを1つ保持してください。リクエストの構築時にFirebaseユーザーを捕捉し、ユーザーが切り替わった場合はレスポンスを拒否し、サインアウト時に `clear()` を呼びます。プロバイダーの利用可否、削除からの復旧、利用規約への同意、レスポンス処理はアプリが管理します。

認可前にローカルランタイムを初期化するアプリでは、Firebaseの準備と必要なアカウント復旧が終わった後、ランタイム初期化を待つ前に `kitPreloadAuthLoginForNavigation(router, isCurrent => auth.preloadTokenLogin(isCurrent))` を呼びます。初期化に失敗した場合は返されたクリーンアップを実行します。ナビゲーションの終了またはキャンセル時に、未消費の処理は破棄されます。重ねて実行する有用な起動処理がないアプリは `run(identity, request)` だけを使えます。

## HTTPポリシー

`provideKitHttp()` は、認証情報の付与、介入を省略する条件、一時障害の処理、アプリのエラー通知フックを備えた `kitAuthInterceptor` を設定します。インターセプター自体は `provideHttpClient` で別途登録します。必須なのは `getAuthHeaders` だけで、ほかのフックはアプリが必要に応じて実装します。

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject } from '@angular/core';
import type { ApplicationConfig } from '@angular/core';
import { kitAuthInterceptor, provideKitAuth, provideKitHttp } from '@rdlabo/ionic-angular-kit';
import { AuthService } from './auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([kitAuthInterceptor])),
    provideKitAuth(() => {
      const auth = inject(AuthService);
      return {
        authState: () => auth.state$,
        redirects: {
          whenAuthorized: '/home',
          whenConfirming: '/auth/confirm',
          whenNotConfirming: '/auth/signin',
          whenUnauthorized: '/auth',
        },
      };
    }),
    provideKitHttp(() => {
      const auth = inject(AuthService);
      return {
        getAuthHeaders: async () => ({ Authorization: `Bearer ${await auth.token()}` }),
        onUnauthorized: () => auth.signOut(),
      };
    }),
  ],
};
```

自動再試行の対象は `GET`、`HEAD`、`OPTIONS`、または `Idempotency-Key` を持つリクエストです。それ以外の書き込みは自動で再試行しません。対象のステータスは `0`、`408`、`429`、`502`、`503`、`504` で、待ち時間は `Retry-After` に従います。指定された待ち時間がプラットフォームのタイマーの上限（2,147,483,647 ミリ秒、約 24.9 日）を超えると、インターセプターは再試行を打ち切り、通常のエラー処理に移ります。適用条件を満たす `offlineFallback` は元のヘッダーを含むエラーを受け取り、代わりのレスポンスを返せます。それ以外の場合、エラーは呼び出し元に伝わります。

キーを付けた書き込みでレスポンスが失われた場合、またはタイムアウトやサーバーエラーが発生した場合、`isWriteOutcomeUnknown(error)` は true を返します。その後の再試行で別の HTTP ステータスが返っても同様です。この書き込みを再試行するときは、元のキーとペイロードを使ってください。

オフライン対応時は `offlineInterceptor` を `kitAuthInterceptor` より前に登録します。ローカルモードでは、認証情報を生成したりネットワークに接続したりせずに、読み取りポリシーに一致したリクエストに対して対象スコープのレプリカを返せます。

### リクエストの呼び出し元で管理するエラー通知

`onServerError` は HTTP 400、409、422、500 のレスポンス本文のメッセージを受け取ります。呼び出し元が独自のエラー UI を表示するリクエストでは、公開された boolean 型のコンテキストトークン `KIT_SKIP_ERROR_NOTIFICATIONS`（既定値 `false`）を設定します。

```ts
import { HttpContext } from '@angular/common/http';
import { KIT_SKIP_ERROR_NOTIFICATIONS } from '@rdlabo/ionic-angular-kit';

http.post('/applications', payload, {
  context: new HttpContext().set(KIT_SKIP_ERROR_NOTIFICATIONS, true),
});
```

抑制されるのはレスポンスエラーの通知フック `onUnauthorized`、`onForbidden`、`onNetworkError`、`onRateLimited`、`onMaintenance`、`onServerBusy`、`onServerError` だけです。元のエラーは引き続き呼び出し元へ返されます。認証の迂回、401 の回復・再実行の停止、再試行やオフラインフォールバック動作の変更、アクセス権の取り消し（`onAuthAccessDenial`）の阻止、認証ヘッダーのエラー（`onAuthError`）の抑制は行いません。
