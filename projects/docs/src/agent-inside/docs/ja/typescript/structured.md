---
title: "構造化された会話を開始する"
sourceRevision: feeddd15425e84639d1f58b162eafcab48db6fbb6afa09ae1bbe48330aa14092
---

`createAgent({ model, replies: {}, tools })`を使用する場合、ホストがアクセス権を持ちます。`context`を変更すると、現在使用可能なツールが狭まりますが、以前に行った観測結果は保持されます。アクセスが変更されたときに、新しい`agent.thread({ scope: [tenant, user, accessVersion] })`を開始します。これらのスコープ間で、固定メモリを共有してはいけません。依存性注入には独自のファクトリーに対して `typeof agent` または `ReturnType<typeof buildAgent>` を使います。`AgentOptions`と`AgentOf`は、普通の会話を描写しているものです。


予約時間の一覧を得たい場合は、[`output` から `run` まで](invocation.md#get-a-typed-result)を送信してください。アプリが、エージェントが欠けている情報をどのように取得するか、読み取りを行うか、またはタスクを終了するかを制御する場合は、`replies`を使用してください。これらのオプションを `replies` の中に入れてください。`model`、`models`、`instructions`、`tools`を最上位に保持してください。スレッドの各ターンを含め、呼び出しごとに `{ context }` で非公開サービスを渡してください。

計画を立てる前に、ホスト上で必要なツールを有効にしてください。構造化された計画やカスタムなリクエストスキーマでは、エージェントレベルの`auth`設定は無効となります。カスタムリクエストを使用して、`prepare`から現在の許可された読み取り権限に関する情報を返してください。

`agent.thread({ scope })`を使って、範囲を定めた会話を開始し、`agent.thread({ scope, id })`を使って、その会話を再開します。サーバー上での範囲を算出してください。ホストによってすでに隔離されているストアのために、`startThread()`と`resumeThread(id)`を予約してください。この省略記法では追加の引数を受け付けません。

返されたハンドルは、`StructuredThread`です。その`run()`は、タイプされた`reply`を持つ`StructuredTurn`を返します。そして、`text`を表示します。`runStreamed()`は、`StructuredTurnEvent`という値を出力します。拒否された実行を、`StructuredThreadError`を使って処理する。`run()`上の`usage`では、スレッドの結果や計測されたエラーについては、`agent.run()`と同じ`Usage`型が使用されています。`@agent-inside/core`からインポートしてください。不完全な合計は、`null`です。入力値と出力値のカウントは独立しています。呼び出しの詳細と個別の記録はサーバー側に留めます。

固定された説明を持つリクエストの場合は、`constraints: { waitlist: { description: 'Live waitlist position', reply: { message: 'Please contact the host.' } } }`を渡してください。Jevは、難易度に関する質問に対する回答です。少なくとも0.9以上の確率で、確実にターンを終えることができる選択肢です。曖昧な選択肢は、今もなお続いています。アイテム内で、認証処理やデータの検証を行うようにしてください。

レビューされたテキストの回答のために、名前が付けられた携帯用ツールのマップを使用してください。この要求に適切な操作のみを含めるようにしてください。この構造化された計画では、パーミッションカタログや親エージェントが必要となるツールは使用されません。読み取りによって得られる情報は、モデルが見ることができる証拠となります。提案やアクションは公開用の処理記録を返して終了します。実行時には、送信前に承認状況を確認し、生のアクション結果はレスポンスや会話履歴には含めません。

クライアントが所有する履歴については、`conversationContext({ history, context, source, isolated })`によって、最近の対話内容と、要約された情報が区切られています。Set `isolated`を設定すると、呼び出し元がより狭い範囲を選択する際に、そのチェックポイントが除外されます。ホストは、モデルに送信されるすべてのメッセージや観測値を承認する必要があります。

構造化されたプロバイダーを使用する場合、`tools`を省略することで、レビューされる回答や、不明な点を解決するための説明、またはブロックされたリクエストに関する情報を得ることができます。実行時のクラスは、リクエストを分類し、適切なモデルを選択し、返信内容を確認した後、Jevにその内容を確認してもらってから返信します。

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, instructions, replies: {} });
return assistant.handle(request);
```

### 応答言語と選択肢

管理された会話、内蔵されているテキストやスクリーン上の返信内容、そしてエビデンスから得られる草稿などを通じて、モデルは要求された言語を使用するか、またはデフォルトでユーザーの言語を使用するように指示されます。説明書には、製品に特有の言語規則を必ず記載してください。利用者に直接表示するツールの結果を含め、アプリ側で翻訳済みの定型文を渡し、エラーはコードに基づいて翻訳します。

確認のために、モデルは`ask_user`という明示的なインテントを使用して呼び出しを行い、選択肢を、質問と同じ言語で記述します。例えば、このアプリは、何のフランス語の単語も登録することなく、このような返信を受け取るのです。

```json
{
  "message": "Continuer ? Oui ou Non ?",
  "clarification": "yes_no",
  "replyOptions": ["Oui", "Non"]
}
```

提供された順序に従って、`replyOptions`をレンダリングします。Core メッセージ内に、2つから4つの異なるラベルが存在するかどうを確認します。その際、Unicodeの正規表現形式を比較します。選択肢が欠落している、繰り返されている、または有効でない場合、その質問は自由記述で回答されることになります。明確な`yes_no`で、2つの有効なラベルを持つ場合のみ、そのヒントが保持されます。それ以外の質問には、モデルがヒントを省略した場合も含めて `none` を返します。このヒントは、モデルが意図していることを反映しています。つまり、常に与えられたラベルを表示するのです。固定された「はい/いいえ」というテキストではなく、なぜなら、モデルは任意の2択の質問において、そのように指定できるからです。そのヒントは、プレゼンテーションについて説明しています。何かを承認するということはできません。

### 読み取りと独自の応答を組み合わせる

3つの内蔵されている返信機能を保持するために、何らかの手段で、ポータブルツールを使って、何らかのマップを作成してください。SDKを含まないインベントリの検索の場合は、このエントリポイントでその読み取りを行います。実行時には、その検索結果を、レビューされたメッセージに変換します。その生の結果を、HTTPという形式でシリアル化することはありません。

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const stock = tool({
  kind: ToolKind.Read, description: 'Read stock',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }) => inventory.count(sku),
});

const assistant = createAgent({ model: provider, models, tools: { stock }, replies: { memory: conversation } });
return assistant.handle(request);
```

オプションの会話ストアは、管理されているアシスタントと同じ`load`および`save`インターフェースを持っています。実行時には、最近の6つのメッセージだけを保持し、古いメッセージは圧縮して保存されます。また、チェックポイントも秘密に保存されます。構造化された応答のための予約量を見積もる前に履歴を読み込み、拒否されたターンは保存しません。許可された会話ごとに、別のストアを使用してください。クライアントが暗号化された会話記録を管理する場合は、代わりに抽出した対話とメモリを渡します。

内蔵されている返信内容をカスタマイズするには、返信用のツールの一覧を明確に指定する必要があります。このリストは、空のリストも含めて、閉じた状態のままです。

```ts
import { createAgent } from '@agent-inside/core';
import { replyTools, ReplyTool } from '@agent-inside/core/structured';

const replies = replyTools({
  descriptions: { [ReplyTool.Answer]: 'Answer using verified inventory data.' },
});
const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: replies.tools,
});
```

`replies.ask`を単独で使用する場合は、検索を行う前に、欠落している情報を入力する必要があるルートの場合です。`replyTools`の中の`format`を使用して、認証された`TextReply`を、アプリケーションの返信形式に変換します。エクスポートされる `ReplyTool` の値と型は、`Answer`（`answer_question`）、`Ask`（`ask_user`）、`Blocker`（`explain_blocker`）に対応しています。カスタムツールの名前については、まだ未定です。
