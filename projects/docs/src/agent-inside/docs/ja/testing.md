---
title: "予約変更のオフラインテスト"
sourceRevision: "d289462a74d17096cba6d8b9638069bdb68e2f537df9f024f767b0ec75549b6f"
---

**承認**を 2 回押すと予約も 2 件入ってしまうでしょうか。実際のエージェントとローカルの予約リスト、必ず 4 席を提案するモデルで確かめてみましょう。書き込みを承認できるのはアプリだけです。

## サンプルを実行する

SDK をインストールしたプロジェクトに、使う言語のファイルをコピーします。実行時には API キーもネットワーク接続も必要ありません。

| サンプル | 必要なもの | 実行方法 |
| --- | --- | --- |
| [TypeScript](../examples/typescript/testing.mts) | Node.js 24、`@agent-inside/core`、`ai` 7、`zod` 4 | `node testing.mts` |
| [Python](../examples/python/testing.py) | Python 3.12 以降、`agent-inside` | `python testing.py` |

どちらもすべてのアサーションに通ると `One booking for four` と表示します。実行ごとに新しいインメモリストレージを使います。本番での復旧には、ログイン中のユーザーとリソースに範囲を限定した [TypeScript のストレージ](reference/typescript-storage.md)または [Python のストレージ](reference/python-storage.md)を使ってください。

## 確認すること

1. トークン予算を 0 にすると、生成前にターンが停止します。既定の予算ではモデルが予約を提案し、テストの設定どおりに 7 トークンの使用を報告します。事前に割り当てたスレッド ID で承認待ちの提案を復元するとき、モデルの呼び出しは 0 回です。アクセス権を取り消すと承認できません。この時点で予約はまだありません。
2. 1 人あたりの料金が 20 から 25 に上がります。古い提案を承認すると、新しいアクション ID と合計金額 100 が返ります。まだ予約はありません。
3. 修正された提案を拒否すると、リストは空のままです。
4. 新しいリクエストを同じアクション ID で 2 回承認します。どちらも同じ結果を返し、リストにあるのは 4 人分の予約 1 件だけです。

`reserve` を自分のツールに置き換えてみましょう。サービスをテスト用データベースに接続し、判断のたびに保存された行やサービスの処理記録を確認します。アクセス権の確認、入力検証、プレビュー、保存をすべて通してください。サンプルでは、変更後の料金を確認する前にアプリがアクセス権を戻します。

## モデルをテストに合わせる

TypeScript の例では `ai/test` の `MockLanguageModelV4` を使います。`doGenerate` はツール呼び出しを返します。Python では [`generate`](reference/python-model-providers.md) を直接実装します。応答をあらかじめ決めたモデルで確認できるのはアプリと SDK の挙動です。実際のモデルが適切なツールを選べるかどうかは判断できません。

| シナリオ | 変更点 | 検証すること |
| --- | --- | --- |
| 空席検索 | 読み取りを提案し、返された時刻を使って回答します。 | 人数を確認します。モデルへのリクエストに非公開のフィールドを含めません。 |
| 無効なモデル出力 | 必須の人数を省きます。 | サービスへの書き込みが発生しません。 |
| 予算による停止 | `tokenBudget` または `token_budget` を 0 にします。 | モデルへのリクエストや予約の前に `token_budget` で停止します。 |
| ストリームの中断 | 承認前に、モデルが待機している間にストリームを閉じます。 | 予約は入りません。書き込みの実行権を取得済みなら、結果を復元してから再試行します。 |

リポジトリにはインストールした両 SDK で実行できるオフラインテストがあります。[セットアップ](../CONTRIBUTING.md)後に `npm run test:packages` を実行すると、サンプルと次のケースを確認できます。パッケージのインストールにはネットワーク接続が必要です。

| シナリオ | TypeScript | Python |
| --- | --- | --- |
| アプリ、チャット、MCP 経由の検索 | [lookup.mjs](../test/lookup.mjs) | [lookup.py](../test/lookup.py) |
| 会話の継続 | [thread.mjs](../test/thread.mjs) | [thread.py](../test/thread.py) |
| [形式が不正なモデル出力](../test/cases.json) | [agent.mjs](../test/agent.mjs) | [agent.py](../test/agent.py) |
| 生成の中断 | [stream.mjs](../test/stream.mjs) | [stream.py](../test/stream.py) |

関数を 1 つだけ試すなら、[TypeScript](typescript/tools.md#test-a-tool) または [Python](python/tools.md#test-a-tool) の小さなテストから始めてください。
