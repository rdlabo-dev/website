---
title: "ツール · TypeScript"
sourceRevision: d07152508b35ef7f9a7de5da089355b3d9b57dff02d2deba056571c28873f1d6
---

## tool()

`tools: { tables }` 内のキーがチャットと MCP でのツール名になります。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `id` | string | アクション | なし | レジストリ内で一意の固定識別子。 |
| `enabled` | 真偽値または述語関数 | MCP | [呼び出し元による](#context-and-permissions) | 現在の呼び出し元のコンテキストを確認します。 |
| `preview` | 関数 | アクション | 読み取り専用 | 書き込みを行わずに[提案](approval.md#define-an-action)を作成します。 |
| `description` | string | はい | — | ツールを呼び出すタイミングを説明します。 |
| `inputSchema` | オブジェクトスキーマ | はい | — | 引数を検証します。 |
| `outputSchema` | スキーマ | はい | — | 公開結果を検証します。 |
| `execute` | 関数 | はい | — | 検証済みの引数で操作を実行します。 |

どちらのハンドラーも検証済みの入力と `{ context, signal }` を受け取り、Promise を返すことができます。承認済みの書き込みには `actionId` と `revision` も渡されます。呼び出し可能な関数は `id`、`description`、`enabled`、`inputSchema`、`outputSchema` を公開します。

## スキーマ

直接の読み取りでは、非同期バリデーターを含めて [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema) を使えます。チャット、構造化出力、MCP には Standard JSON Schema V1 も実装するスキーマを選びます。`agent.handle` は `agent.run` と同じツールスキーマを使います。

- モデルの入力には draft-07、ツールの結果と MCP には draft-2020-12 を使います。
- Zod オブジェクトでは厳密なキー検査が維持されます。他のバリデーターでは必要に応じて追加フィールドを拒否するように設定してください。
- 変換は同じ入力に対して常に同じ結果を返し、出力をスキーマで表現できるようにします。承認時には元の入力を再検証します。

## コンテキストと権限

| `enabled` | 直接の読み取り | チャット | MCP |
| --- | --- | --- | --- |
| 省略 | 許可 | 利用可能 | 登録失敗 |
| `true` | 許可 | 利用可能 | 利用可能 |
| `false` | 拒否 | 非表示 | 非表示 |
| 述語関数 | 真なら許可 | 真なら表示 | 真なら表示 |

公開データには `true` を使います。非公開の予約では、ログイン中の利用者から [`context`](../guides/context.md) を作成し、サービスでアクセス権を再確認します。

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

直接呼び出す場合に必要なのはそのツール用のコンテキストだけです。複数のツールを登録すると、`createAgent` と [`createMcpServer`](mcp.md#share-permissions-across-callers) はすべてのツールの要件を満たす 1 つのコンテキストを推論します。たとえば `booking` が `allowed` と `time` を、別のツールが `venueId` を必要とする場合、ログイン済みの利用者についてこの 3 フィールドをすべて渡します。TypeScript がフィールドの不足をチェックします。組み合わせた型に名前を付ける場合は [`ToolServices<typeof tools>`](../reference/@agent-inside.core.md#toolservices) を使います。

## 直接呼び出し

読み取りには `context`、`logger`、`signal` を渡せます。残りのオプションはアクションに適用されます。

第 1 引数に入力、第 2 引数にオプションを渡します。読み取りは検証済みの出力を返す Promise を返します。判断を送るときは元の引数を省略します。復旧時はアクションの `restore` メソッドにスレッド ID を渡します。承認を求める呼び出しは [Result](agent.md#result) を返します。復元時には `null` が返ることもあります。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `context` | アプリが定義 | 必要な場合 | なし | 現在の権限とサービス。 |
| `storage` | [スレッドのストレージ](approval.md#thread-storage) | 提案、判断、復元 | なし | 呼び出し元とリソースに範囲を限定します。 |
| `version` | string | いいえ | ツールの `id` | 保存されたアクションの契約バージョン。 |
| `preview` | Boolean | いいえ | `true` | 新しい提案に承認を求めます。 |
| `approvalTimeoutMs` | 整数 | いいえ | 900000 | 提案ごとの有効期間。ミリ秒単位の正の値。 |
| `actionId` | string | 判断時 | — | 承認待ちの提案を識別します。 |
| `action` | string | 判断時 | — | `approve` または `reject`。 |
| `threadId` | string | 復元 | — | 開き直すスレッド。 |
| `logger` | [ロガー](../guides/context.md#observing-calls) | いいえ | なし | 直接呼び出しを監視します。 |
| `signal` | AbortSignal | いいえ | なし | コミット前に呼び出しをキャンセルします。復元時は省略します。 |

## アクション

アクションは既定で承認を求めます。範囲を限定した `storage` を関数またはエージェントに渡します。アプリが即時実行を許可する場合に限り、信頼できるホストのコードで `preview: false` を設定します。

見積もりには料金を返す読み取りを登録します。エージェントや MCP サーバーは、読み取りの ID も含めて ID の重複を拒否します。[アクションの定義](approval.md#define-an-action)と [TypeScript リファレンス](../reference/@agent-inside.core.md#tool)を参照してください。

## 承認を求める

[モデルを使わずにフォームを送信](approval.md#request-approval-from-a-form)するか、[チャットを使います](approval.md#request-approval-from-chat)。どちらも同じ[確認と復旧の手順](approval.md#confirm-or-decline)を使います。

引数は JSON で送ります。スキーマによる変換では、有効な `Date` または通常の JSON 値を返せます。SDK は元の入力を保存し、承認時に再検証します。同じ入力からは常に同じ変換結果が得られるようにし、重要な条件はすべてリビジョンに紐付けてください。

読み取りとプレビューには、利用可能な場合、呼び出し元のシグナルが渡されます。承認済みの書き込みが始まると、呼び出し元が切断しても SDK は結果の記録を完了します。

### バージョンの競合

リビジョンが変わり、何も書き込まなかった場合は `{"status":"version_conflict"}` を返します。呼び出し元には `{"status":"not_executed"}` が返ります。新しいプレビューを取得し、改めて確認を求めます。

即時実行では検証済みの出力または `{"status":"not_executed"}` が返ります。バージョンとタイムアウトは省略してください。承認済みのリビジョンやアクション ID は渡されません。永続化した状態から復旧するには[スレッドでの承認](approval.md)を使います。
