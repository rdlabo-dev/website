---
title: "Agent Harness"
sourceRevision: a19b796bc872e0ad505659f0a17412e756279a8d1f13fd6e033c374488bc80f5
---

「4 人分の夕食はいくらですか？」と「予約を 4 人に変更して」は、どちらも `{ "guests": 4 }` という入力になり得ます。入力スキーマはどちらも受け入れますが、変更を求めているのは後者だけです。

<a id="execution"></a>

Agent Harness はモデルの提案をどう扱うかを決めます。両 SDK はターン内の判断に共通の [Rust ランタイム](../../runtime/BOUNDARIES.md)を使い、モデルの呼び出し、ツール、ストレージはホスト言語で扱います。MCP クライアントは独自のループを実行します。

## ツール呼び出しのレビュー

提案されたツールを実行する前に、SDK は引数を検証し、レビュアーに呼び出しを依頼内容や会話と照らし合わせるよう求めます。既定では同じモデルが再確認します。引数の指定がない検索では、レビュアーは情報源と対象範囲を確認します。容量に余裕があれば、ほかの認可済みの読み取り操作の説明とも比較できます。却下後もターンの予算が残っていれば、モデルは引数の修正や追加の根拠の収集ができます。レビュアーはまったく同じ読み取りを 1 度だけ再検討できます。モデルが新たな読み取りをせずに却下された変更を繰り返すと、Agent Harness は依頼内容を明確にするか、検証できない点を説明するよう促します。

```mermaid
flowchart TD
    P["Proposed call"] --> R{"Does it fit the request?"}
    R -->|No| Retry["Retry or stop"]
    R -->|Yes| A{"Access allowed?"}
    A -->|No| Stop["Stop"]
    A -->|Read| Evidence["Return public data to the model"]
    A -->|Change| Offer["Show a preview and pause"]
```

「4 人で夕食を取るといくらですか？」という質問に対し、レビュアーは予約の変更を却下し、料金の照会を許可する必要があります。どちらも同じ料金規則を使います。

## 回答のレビュー

見積もりは「20,000 円になります」という回答の根拠にはなりますが、「予約を変更しました」という回答の根拠にはなりません。

アクションが使える場合、ハーネスはツールによる裏付けのない回答を調べ、このターンで変更したと誤って伝えていないかを確認します。この確認では、生成とツールのレビューで使ったアプリの指示と現在の画面データを除外します。見積もりなど、読み取りに基づく回答ではこの追加確認を省略します。変更を保存したと表示する根拠には、そのアクションの処理記録だけを使ってください。回答のレビューでは出力形式を強制できません。[構造化された応答](../README.md#models-and-structured-output)にはスキーマを使います。

## 人による承認

レビュアーも間違えることがあります。アクセス権の付与や書き込みの承認はできません。変更案が提示されると、Agent Harness はプレビューを保存して一時停止します。アプリは有効期限内の現在のプレビューのアクション ID とともに利用者の判断を送信します。確認中はモデルを実行しません。

```mermaid
flowchart TD
    Offer[Show the saved preview] --> Decision{Guest decision}
    Decision -->|Decline| Decline[Record the refusal]
    Decision -->|Approve| Check[Recheck access and expiry, then compare previews]
    Check -->|Access lost or expired| Stop[Stop without writing]
    Check -->|Terms changed| New[Save a new preview and action ID]
    New --> Offer
    Check -->|Same terms| Claim[Claim the action before writing]
    Claim -->|Expired after claim| Skip[Record that no change was made]
    Claim -->|Still valid| Write[App checks access and revision at commit]
    Write -->|Version conflict| Skip
    Write -->|Success| Receipt[Save the receipt]
    Write -->|Outcome unknown| Hold[Keep the claim pending]
```

アプリは保存時に承認済みのリビジョンを確認します。実際の処理内容は[サービスの処理記録](../guides/recovery.md#verify-the-receipt)で確認できます。

## ステップ数の上限と再試行

最後のステップでモデルは回答や変更の提案ができますが、追加の検索は依頼できません。構造化された回答が検証に失敗し、ステップが残っていれば、Agent Harness はツールなしで 1 度だけ再試行します。修正後の回答が検証またはレビューに通らなければ、ターンはそこで終了します。

## トレードオフ

再確認には時間とトークンがかかり、有用な呼び出しを却下することもあります。1 ターンの生成リクエストは最大 5 回で、生成とレビューは[トークン予算](../guides/http.md#limits)を共有します。[ベンチマーク](benchmarks.md)では、タスク全体の結果と、それを得るためのコストを比較します。
