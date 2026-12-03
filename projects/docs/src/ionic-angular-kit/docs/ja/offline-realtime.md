---
title: オフラインとリアルタイム通信
headingAliases:
  "%E3%82%B9%E3%82%B3%E3%83%BC%E3%83%97%E4%BB%98%E3%81%8Doffline-runtime": "%E3%82%B9%E3%82%B3%E3%83%BC%E3%83%97%E5%88%A5%E3%81%AE%E3%82%AA%E3%83%95%E3%83%A9%E3%82%A4%E3%83%B3%E3%83%A9%E3%83%B3%E3%82%BF%E3%82%A4%E3%83%A0"
  "runtime%E3%82%92install%E3%81%97%E3%81%A6provide%E3%81%99%E3%82%8B": "%E3%83%A9%E3%83%B3%E3%82%BF%E3%82%A4%E3%83%A0%E3%81%AE%E3%82%A4%E3%83%B3%E3%82%B9%E3%83%88%E3%83%BC%E3%83%AB%E3%81%A8%E3%83%97%E3%83%AD%E3%83%90%E3%82%A4%E3%83%80%E3%83%BC%E3%81%AE%E7%99%BB%E9%8C%B2"
  "read-request-strategy": "%E8%AA%AD%E3%81%BF%E5%8F%96%E3%82%8A%E3%83%AA%E3%82%AF%E3%82%A8%E3%82%B9%E3%83%88%E3%81%AE%E5%87%A6%E7%90%86%E6%96%B9%E5%BC%8F"
  "durable-mutation%E3%81%A8generated-create%E3%81%AE%E5%8D%B3%E6%99%82%E9%80%81%E4%BF%A1": "%E6%9B%B4%E6%96%B0%E6%93%8D%E4%BD%9C%E3%81%AE%E6%B0%B8%E7%B6%9A%E5%8C%96%E3%81%A8%E6%96%B0%E8%A6%8F%E4%BD%9C%E6%88%90%E3%82%B3%E3%83%9E%E3%83%B3%E3%83%89%E3%81%AE%E5%8D%B3%E6%99%82%E9%80%81%E4%BF%A1"
  "repository-consistency-boundary": "%E3%83%AA%E3%83%9D%E3%82%B8%E3%83%88%E3%83%AA%E3%81%AE%E6%95%B4%E5%90%88%E6%80%A7%E3%82%92%E4%BF%9D%E3%81%A4"
  "%E8%AA%8D%E8%A8%BC%E6%B8%88%E3%81%BFroute%E3%81%AElazy%E5%8C%96": "%E8%AA%8D%E8%A8%BC%E5%BE%8C%E3%81%AE%E3%83%AB%E3%83%BC%E3%83%88%E3%81%A7%E9%81%85%E5%BB%B6%E8%AA%AD%E3%81%BF%E8%BE%BC%E3%81%BF%E3%81%99%E3%82%8B"
  "%E8%AA%8D%E8%A8%BC%E6%B8%88%E3%81%BFcontent%E3%81%8C%E8%A1%A8%E7%A4%BA%E3%81%95%E3%82%8C%E3%82%8B%E3%81%BE%E3%81%A7remote%E5%87%A6%E7%90%86%E3%82%92%E9%81%85%E5%BB%B6%E3%81%99%E3%82%8B": "%E8%AA%8D%E8%A8%BC%E5%BE%8C%E3%81%AE%E3%82%B3%E3%83%B3%E3%83%86%E3%83%B3%E3%83%84%E3%81%8C%E8%A1%A8%E7%A4%BA%E3%81%95%E3%82%8C%E3%82%8B%E3%81%BE%E3%81%A7%E9%80%9A%E4%BF%A1%E3%82%92%E9%81%85%E3%82%89%E3%81%9B%E3%82%8B"
  "realtime%E6%8E%A5%E7%B6%9A": "%E3%83%AA%E3%82%A2%E3%83%AB%E3%82%BF%E3%82%A4%E3%83%A0%E6%8E%A5%E7%B6%9A"
---

## スコープ別のオフラインランタイム

> **実験的機能。** `@rdlabo/ionic-angular-kit/offline` 全体は Kit のセマンティックバージョニングによる互換性保証の対象外です。安定版になるまで、マイナーリリースやパッチリリースでも公開 API、永続化スキーマ、同期の挙動に互換性のない変更が入ることがあります。使用時は Kit のバージョンを固定し、更新のたびに移行ガイドを確認してください。

`/offline` は、ユーザーとパーティションごとのローカルレプリカ、未送信の操作を永続化する Outbox、カーソルを使った差分取得、集約ごとに順序を保った再送、楽観的更新のポリシー、リクエストポリシーを適用するインターセプターを提供します。

外部のデータソースや HTTP キャッシュには `mode: 'readCacheOnly'` を使います。同期モードでは iOS・Android ともに `@capacitor-community/sqlite` でデータを暗号化します。現在のランタイムはタブをまたぐ同期ロックに対応していないため、Web で同期モードを指定すると直ちにエラーになります。

### ランタイムのインストールとプロバイダーの登録

Kit のストレージ基盤として Ionic Storage のプロバイダーを一度登録します。Web の読み取りキャッシュ構成では、これがオフラインリポジトリにもなります。ネイティブの同期モードでは、Kit に渡す Community SQLite の接続もアプリ側で管理します。以下の SQLite のインストールとネイティブプロジェクトの同期が必要なのは、同期モードの iOS・Android アプリだけです。

```sh
npm install @ionic/storage-angular @capacitor-community/sqlite@^8
npx cap sync
```

SQLite プラグインのメジャーバージョンを Capacitor に合わせます。Capacitor 7 では `@capacitor-community/sqlite@^7`、Capacitor 8 では `@^8` を指定します。

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { importProvidersFrom } from '@angular/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { IonicStorageModule } from '@ionic/storage-angular';
import { kitAuthInterceptor } from '@rdlabo/ionic-angular-kit';
import { offlineInterceptor, provideOffline } from '@rdlabo/ionic-angular-kit/offline';

const sqliteConnection = new SQLiteConnection(CapacitorSQLite);

export const appConfig = {
  providers: [
    importProvidersFrom(IonicStorageModule.forRoot({ name: '__kit_storage' })),
    provideHttpClient(withInterceptors([offlineInterceptor, kitAuthInterceptor])),
    provideOffline({
      databaseName: 'product_offline',
      replicaSchema,
      sqliteConnection,
      createEncryptionKey: () => secureKeyStore.getOrCreateOfflineKey(),
      requestPolicies: [ProductReadPolicy],
      mutationPolicies: [ProductMutationPolicy],
      commandExecutor: ProductCommandExecutor,
      replicaPuller: ProductReplicaPuller,
      aggregateIntentProjector: ProductAggregateIntentProjector,
    }),
  ],
};
```

`offlineInterceptor` を `kitAuthInterceptor` より前に登録してください。アプリ側のアダプターは、URL と DTO の対応付け、レプリカのスキーマ、暗号鍵の保存、サーバーからの取得やコマンド送信のプロトコル、楽観的更新の反映を担当します。Kit は永続化、セッション間の分離、FIFO 順序の保証、再試行、整合性の回復を担当します。ネイティブのデータベースに意図して平文で保存する場合のみ `databaseEncryption: false` を指定します。既定では暗号化が有効で、最初に開くときに `createEncryptionKey` が必要です。

`mode: 'readCacheOnly'` では、更新ポリシー、コマンド実行、レプリカの差分取得、集約に対する操作の反映を担う実装を省略します。Web は Ionic Storage を使ってこの読み取りキャッシュモードに対応します。リポジトリが複数の実行コンテキスト間でロックを共有できるようになるまで、Web の同期モードは利用できません。

```ts
provideOffline({
  mode: 'readCacheOnly',
  databaseName: 'product_cache',
  databaseEncryption: false,
  replicaSchema,
  requestPolicies: [ProductReadPolicy],
});
```

Web の読み取りキャッシュ構成では Community SQLite をインポートしたり設定に渡したりする必要はありません。SQLCipher はネイティブのリポジトリ専用なので、`databaseEncryption: false` を明示します。

コールドスタート時にオフラインアクセス用に復元できるのは、認証プロバイダーによる識別子（subject）が null でないユーザーに結び付いたマニフェストだけです。リモート処理は次の順序で開始します。

1. 検証済みのリモートセッションを準備する。
2. アクセス状態を `remote` にする。
3. 差分の取得、Outbox の再送、リアルタイム通信を再開する。

`createOfflineAuthBridge()` は、この手順を `provideKitAuth()` と連携させます。同意の取得、エラー画面、認証情報の交換はアプリ側で実装します。

```ts
import { provideKitAuth } from '@rdlabo/ionic-angular-kit';
import { createOfflineAuthBridge, isOfflineFallbackError } from '@rdlabo/ionic-angular-kit/offline';

provideKitAuth(() => ({
  authState: () => auth.state$,
  ...createOfflineAuthBridge({
    exchange: async (context) => exchangeCredential(context),
    currentAuthSubject: () => auth.currentSubject(),
    isUnavailableError: isOfflineFallbackError,
    availability: () => auth.authorityAvailable$,
  }),
  redirects,
}));
```

明示的にサインアウトする場合は、先に `KitAuthAccessService` の状態を消去し、それからオフラインセッションの後始末が終わるのを待ちます。これにより、保存済みのユーザーデータを削除する前に、使用中のリースが無効になります。

### 読み取りリクエストの処理方式

`OfflineRequestPolicy` は、条件に一致する GET リクエストに `kind: 'read'` と `readLocal()` 関数、必要に応じて共通の `projectResponse()` 関数を割り当てます。どの結果をいつ返すかは `readStrategy` で指定します。

| 処理方式 | 動作 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `network-first` | 既定の方式。最初にネットワークに接続し、オフラインなどで通信できない場合はローカルの結果を返します。 |
| `local-first` | ローカルの読み取りと通信を同時に開始し、利用できるローカルの結果を先に通知してから、リモートで再検証した結果を通知します。 |
| `fastest-first` | 先に利用可能になった結果を通知します。ローカルが先ならリモートで再検証した結果も通知し、リモートが先なら実行中のローカルの読み取りを取り消します。 |
| `local-only` | HTTP 通信を開始しません。サーバー側にまだ存在しえない仮の識別子に使います。 |

`local-first` と、ローカルの結果が先に得られた `fastest-first` は、結果を二回通知することがあります。再検証が終わるまで HTTP の Observable を購読し続けてください。`firstValueFrom()` と `take(1)` は、最初の通知後に通信を取り消します。画面上でリモートの完全なコレクションと、不完全で空のローカルスナップショットを区別するには、`offlineReadEmission()` と `shouldCommitOfflineCollection()` を使います。

`projectResponse(response, source)` はリモートとローカル両方の結果に対して実行されます。永続化は `source === 'remote'` のときだけ行ってください。レプリカの更新を待ってから読み取り専用の計算を行う場合は、`serializeResponseProjection: true` を指定します。計算処理自体がレプリカの更新を始める場合はこの設定を無効にし、読み取り、計算、書き込みの一連の処理には `OfflineSyncService.runSerializedReplicaMutation()` を使用してください。

### 更新操作の永続化と新規作成コマンドの即時送信

更新ポリシーはサーバーの応答に先立って `HttpResponse` を作ります。アプリ側では、応答を返す前に対応する操作を永続キューに登録してください。`enqueue()` は既定で UUID を生成します。操作を関連する別の処理と対応付ける場合や、新規作成した仮の識別子を直ちに送る場合は、固定の `commandId` を渡します。Kit は通信を再試行しても同じ ID を使います。

フォアグラウンドから送った書き込みが既にサーバーに届いた可能性がある場合は、元のペイロードと元の `commandId` を使い、`serverCommitUnknown: true` を指定してキューに登録します。サーバーが再試行までの待ち時間を指定した場合は、再試行できる時刻を Unix エポックからのミリ秒数で `retryAt` に渡してください。Kit は書き込み結果が不明であることと再試行できる時刻を、楽観的更新と同じトランザクションで保存します。

```ts
import type { OfflineGeneratedCommandLocator } from '@rdlabo/ionic-angular-kit/offline';

const commandId = crypto.randomUUID();
const localId = crypto.randomUUID();

await offlineSync.enqueue(
  {
    commandId,
    scopeId,
    aggregateType: 'photo',
    identity: { kind: 'generated', localId },
    operation: 'create',
    payload: createPayload,
  },
  { flush: false },
);

const locator = {
  scopeId,
  sourceKey: 'photo',
  localId,
} satisfies OfflineGeneratedCommandLocator;

const remoteId = await offlineSync.sendGeneratedCommandNow(commandId, locator);
```

第2引数の型は `OfflineGeneratedCommandLocator` です。`sendGeneratedCommandNow()` の対象は、確定済みの基準状態もリモート ID もない新しい集約について、保留中の最初の操作だけです。通常は送信前に行う差分取得を省略し、サーバーからの応答をローカルに記録します。リモート ID が確定した場合は、サーバー上の正本と照合するための差分取得をバックグラウンドで予約します。通信できない場合や ID が確定しない場合は `null` を返します。結果が `blocked_auth`、`rejected`、`conflict` のいずれかで確定すると、`OfflineImmediateCommandRejectedError` をスローします。既存の集約や後続の操作には、送信前に差分を取得して競合を検出できるよう `flush()` を使用してください。

コマンドのデータは、情報を失わずに JSON に変換できる必要があります。呼び出し元が指定するコマンド ID は1〜255文字です。アプリやサーバーが冪等性の判定に使う記録を保持している間は再利用しないでください。Kit が検出できるのは、ローカルに残るコマンドとの ID の重複だけです。照合後にローカルのコマンドが消えても、サーバーは再利用された ID を重複として扱うことがあります。

### リポジトリの整合性を保つ

アプリによる更新は `OfflineSyncService` に集約します。読み取り、計算、書き込みを続けて行うには `runSerializedReplicaMutation()` を使います。コールバック内では引数のリポジトリだけを使用し、その `transactReplica()` で書き込みを完了してください。そこから別の `OfflineSyncService` の更新や、コーディネーターの別の処理を開始しないでください。レプリカの行、Outbox のコマンド、カーソル、差分取得時の要確認項目は、同じトランザクションでまとめてコミットします。

複数のクエリで一貫した読み取り専用スナップショットを得るには、`repository.runReadSnapshot()` を使い、コールバックに渡された読み取り用オブジェクトを通じてすべてのクエリを実行します。コールバック内ではリポジトリを更新したり、別の `runReadSnapshot()` を呼び出したりしないでください。リポジトリの `replaceCommand()`、`removeCommand()`、`putPullAttention()`、`removePullAttention()` は非推奨です。`transactReplica()` の `putCommands`、`removeCommandIds`、`putPullAttentions`、`removePullAttentions` をそれぞれ使用してください。

### 認証後のルートで遅延読み込みする

認証前にオフラインランタイムとアプリのスキーマを読み込まずに済ませるには、`provideRouteScopedOffline()` を使います。ルート単位のプロバイダーは、アプリ全体に登録する `provideOffline()` と異なり、独立した Kit サービスのインスタンスを作成し、自動では開始しません。このため、SQLite や IndexedDB を開く前にアプリ側でネイティブストレージのリセットからの復旧を完了できます。

```ts
import { inject } from '@angular/core';
import type { CanActivateFn, Routes } from '@angular/router';
import { OfflineRouteInitializerService, provideRouteScopedOffline } from '@rdlabo/ionic-angular-kit/offline';

const offlineReadyGuard: CanActivateFn = async () => {
  const offlineRouteInitializer = inject(OfflineRouteInitializerService);
  await recoverProductOwnedLocalReset();
  await offlineRouteInitializer.initialize();
  return true;
};

export const routes: Routes = [
  {
    path: '',
    providers: [provideRouteScopedOffline(options)],
    canActivate: [offlineReadyGuard],
    children: [
      {
        path: '',
        canActivate: [authorizedGuard],
        loadComponent: () => import('./authenticated.page').then((module) => module.AuthenticatedPage),
      },
    ],
  },
];
```

認可に初期化済みのオフラインブリッジが必要な場合は、初期化と認可を親子のルートに分けます。同じ `canActivate` 配列に並べたガードの実行順には依存しないでください。

既存のアプリ全体の構成では `provideOffline()` を使い続けられます。プロバイダーをルートに移すかは、アプリの設計に応じて選択できます。

### 認証後のコンテンツが表示されるまで通信を遅らせる

プロバイダーをルートごとに登録したアプリでは、ルートの有効化時にローカルの基盤だけを開き、最初のコンテンツが画面に表示されてから差分取得と Outbox の送信を再開できます。既存のアプリでは、次の二つの設定を両方有効にするまで、起動時に処理の完了を待つ動作が維持されます。

```ts
const offlineReadyGuard: CanActivateFn = async () => {
  await inject(OfflineRouteInitializerService).initialize({ remote: 'deferred' });
  return true;
};

createOfflineAuthBridge({
  exchange,
  currentAuthSubject,
  isUnavailableError,
  resumeMode: 'background',
  beforeRemoteResume: () => authenticatedContentReady.wait(),
});
```

`activate` は、ガードがアクセスを許可する前に、リモートで検証済みのユーザー情報を設定し、リースが有効か確認します。遅延するのは `resumeRemoteSession()` だけです。最初の差分取得や Outbox の再送を終えてから安全に画面を表示できるルートでは、`resumeMode: 'blocking'` のままにしてください。準備完了を待つ Promise には待機時間の上限と代替処理を用意し、メインコンテンツを表示しないディープリンクで通信が止まり続けるのを防ぎます。認証情報の交換に失敗してローカルアクセスに切り替えた場合も、同じ準備条件または代替条件を満たした時点で `startRemoteRuntime()` を呼び出します。ネットワークの検出が有効になり、オフラインで起動したアプリは接続の復帰時に通信を再開できます。代替処理のタイマーはローカルアクセスの許可後に開始してください。ローカル初期化処理の中で開始すると、時間がかかっている認証情報の交換中にリモートランタイムが起動することがあります。

## リアルタイム接続

`KitRealtimeConnection` を継承し、いつ接続するかと、接続先の `{ url, protocols }` を指定します。Kit はフォアグラウンド状態とネットワークの状態に応じた接続の一時停止、接続先ごとの再接続、指数バックオフ、ping/pong による疎通確認、自分が送信したメッセージの識別、`reconnected$` による再同期の通知を担当します。

認証情報と固定の `KIT_REALTIME_CLIENT_ID` は、`kitRealtimeProtocols()` を使い、WebSocket のサブプロトコルで渡します。オフライン対応の認証済みクライアントでは `requireRemoteAccess: true` を指定し、`none` と `local` のモードではソケットを閉じたままにします。

## 破棄可能なストレージ世代

ローカルデータを段階的に移行する仕組みを維持しない場合は、`OfflineStorageLifecycle` を明示的に選べます。通信プロトコルには影響せず、通常のエラーでストレージがリセットされることもありません。利用するには、アプリが `discardPendingCommands: true` を設定し、対象のレプリカ全体、カーソル、ローカルのスナップショット、未送信の Outbox データの破棄を許可します。認証情報と、オフラインストレージに関係しない設定は、どちらも削除対象から外してください。データの再取得にはネットワーク接続が必要です。

起動用のライフサイクルを一つ作り、同じインスタンスを `provideOffline`／`provideRouteScopedOffline` の `storageLifecycle` に渡します。データベースを開くサービスを作成する前に、`prepare()` の完了を待ってください。Kit もこのインスタンスを通じてリポジトリを初期化できる状態か確認します。`reload-required` が返った場合はリポジトリを開かず、リセット・更新用の画面を表示して `requestRebuildAfterBootstrap(waitUntilReady, location)` を呼び、コールドスタート後に再開します。`beforeCleanup` フックでは、時間のかかるネイティブファイルの削除より前に Live Update の準備完了を通知できます。Kit は Live Update プラグインに依存せず、画面の文言や遷移はアプリが担当します。

軽量な `@rdlabo/ionic-angular-kit/offline/storage-generation` の `inspectOfflineStorageGeneration` は、オフラインランタイムを読み込む前に起動ガードで使えます。世代の値とマーカーのキーはアプリ側が決めます。SeatKeep は `OFFLINE_SCHEMA_VERSION:schemaHash`、Winecode は世代 `4` と既存のキーで識別します。マーカーが一致している場合はデータを保持し、移行のためだけにリセットを要求しません。ローカルスキーマが変わったら設定した世代を変更してください。通信仕様の互換性が失われる場合に限り `wireProtocol` も変更します。世代に固定の数値を使うアプリは、ローカルストレージの構造を変えるたびにその値を増やします。

ネイティブの削除対象には、既存のリセット時の接続管理に対応するデータベースだけを指定します。それ以外のデータベースやメディアファイルは `additionalCleanup` で処理します。削除や完了マーカーの書き込みに失敗した場合、または後始末が中断された場合は、リセットを保留状態のまま維持します。すべての処理が成功した時点で完了を記録します。遅延モードでは、対象のデータベースが存在しない新規インストール時は再読み込みせずに利用を始められます。既存の手動リセットと暗号化移行の API も引き続き同じ動作で利用できます。

Web ではセキュアコンテキストで Web Locks を使います。協調するすべてのランタイムが、既存の `offline:` 名前空間に対してオリジン全体で一つのロックを共用します。準備と書き込みは排他、読み取りは共有です。リポジトリはロックの保持中に世代とリセットのリビジョンを検証します。古いランタイムは、同じ世代が手動リセットされた場合も、再構築後のデータに触れる前に `OfflineStorageGenerationChangedError` をスローします。そのランタイムをアプリ側で再読み込みしてください。Web Locks を利用できない場合、データを削除する前に処理が失敗します。タブ単位のロックに切り替えることはありません。この仕組みに対応していない配布済みのクライアントは、新しいライブラリによる排他制御の対象外です。導入時に古いタブを開き直すか再読み込みしてください。

検証コマンド：

- `npm test -- --project kit --include='../offline/src/lib/offline-storage-lifecycle.spec.ts'`
- `npm run test:storage-lifecycle:browser`（ヘッドレス Chromium を使用し、同一オリジンの2ページで実行）

ブラウザーテストでは、Web Locks と小さな localStorage アダプターを使って実際のライフサイクルを実行します。リポジトリの統合テストでは、KitStorageService を介した処理と、古いリポジトリからの読み書きを別途検証します。
