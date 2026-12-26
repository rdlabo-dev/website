---
title: "TypeScript モデルとレビュアー"
sourceRevision: "9dc2214d11ac9e21215bb297338143c23e4f77cca831efbe34af701f5c5d9abf"
---

## `model` が受け付ける値

プロバイダーが返したモデルを `model` として `createAgent()` に渡します。たとえば `openai('gpt-4.1')` では、`openai()` 関数がモデル名を受け取ります。エージェントは返されたオブジェクトの `doGenerate()` を呼びます。

| プロパティ | 指定できる型 |
| --- | --- |
| `model` | `LanguageModelV4`（`@ai-sdk/provider` が提供）または `Pick<LanguageModelV4, 'doGenerate'>` の実装。どちらも `reviewer?: DecisionProvider` を含められます。[ルーティング](#route-questions-by-difficulty)する場合は `{ routine, reasoning, advanced }` の各キーにモデルを割り当てます。 |
| `reviewer` | 言語モデル、AI SDK の `Experimental_DecisionModelV4`、または [`DecisionProvider`](typescript-model-providers.md#custom-decision-providers) 関数（`@agent-inside/core` が提供）。 |

- [モデルプロバイダーと対応機能](typescript-model-providers.md)
- [ファイルと型付き応答](../typescript/agent.md#attach-images-and-pdfs)
- [リクエストのコンテキスト](context.md)

## 難易度に応じて質問を振り分ける

`model` に 3 つのモデルすべてを含むオブジェクト `{ routine, reasoning, advanced }` を指定します。各値には[単一モデルと同じ型](#what-model-accepts)を指定できます。

| レベル | 用途 |
| --- | --- |
| `routine` | 分類と単純な照会 |
| `reasoning` | 複数の結果に基づく判断 |
| `advanced` | 複数の制約を考慮した計画 |

### SDK がモデルを選ぶ仕組み

3 段階すべてを設定すると、新しい質問ごとに SDK が `routine` を追加で 1 回呼び出します。時間がかかり、トークン予算も消費します。質問文だけで分類するため、以前のメッセージ、ファイル、ツール、アプリの指示にある詳細を見落とすことがあります。

分類結果が無効な場合や、信頼度 80% 未満で `routine` を選んだ場合は `reasoning` を使います。

選ばれたモデルが呼び出しを提案し、応答を書きます。照会に成功すれば同じモデルを使います。提案の修正が必要なら次の試行で 1 段階上げ、`advanced` を上限とします。同じスレッドでも新しい質問ごとに選び直します。承認、拒否、復元では分類しません。

## レビュアーを選ぶ

### レビュアーの選択順

3 段階の場合、以下の `model` は `routine` を指します。履歴の圧縮も担当します。ターン中にレベルを変えてもレビュアーは変わりません。

1. 明示的に指定した `reviewer` が優先されます。指定先は `createAgent` です。
2. 指定がない場合、プロバイダーが `model.reviewer` を提供していれば SDK はそれを使います。`workersProvider` がその例です。
3. それ以外の場合は `model` が自分の提案をレビューします。

SDK はエージェント作成時にレビュアーを選びます。有効な判定が返らなければレビュアーを切り替えずにターンを停止します。

### `reviewer` を上書きする

`reviewer` を省略すると既定値が使われます。上書きする場合は以下から選びます。

| レビュー方法 | `reviewer` の値 | 提案の評価方法 |
| --- | --- | --- |
| 別の言語モデル | `google('gemini-2.5-flash')` | モデルがレビューの指示を読んで判定を返します。 |
| 判定モデル | `google.decisionModel('gemini-decision-2')` | Decisions エンドポイントが SDK の渡した選択肢から 1 つ選びます。 |
| 独自の判断サービス | `DecisionProvider` 関数 | アダプターがサービスの応答を SDK の判断基準に含まれる選択肢に対応付けます。 |

添付ファイルと利用可能なツールがある場合、ファイル形式に対応する言語モデルを選びます。テキスト専用の判定モデルでは提案や応答を生成する前に SDK がリクエストを拒否します。3 段階の場合はすでに分類の料金が発生している可能性があります。

### レビュアーの確認事項

- ツール呼び出しでは、ユーザーが 4 人と指定したのに 6 人になっているなどの理由で、レビュアーが引数を却下できます。SDK は呼び出しを見送り、提案の修正またはユーザーへの確認をモデルに求めます。同じ照会を再レビューできるのは 1 回だけです。新たな照会をせずに却下された変更を繰り返した場合、SDK はユーザーに確認するか不明点を説明するようモデルに促します。
- 変更可能なツールがある場合、レビュアーは回答が誤って変更成功を伝えていないかも確認します。残り予算内なら修正を求められます。該当ツールがなければ SDK はこの確認を省略します。

レビューもターンの予算を消費します。レビュアーには引数の説明が渡されます。複数ツールで照会する場合は、許可された他の照会の名前とフィールドも渡されます。判定を通っても変更には[ユーザーの承認](../typescript/approval.md)が必要です。


[判定エンドポイントとプロバイダーの設定](typescript-model-providers.md#decision-endpoint-support)
