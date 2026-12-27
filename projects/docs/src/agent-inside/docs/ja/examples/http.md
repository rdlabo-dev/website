---
title: "ブラウザーからのチャット"
sourceRevision: "9a830b999a996a3c5bb130cc9363a2637b7c1c6fbd434bccfd6f6fe745fa7fad"
---

質問、追加の質問、提案の承認・拒否、受け取れなかった応答の復旧を 1 つの認証済み POST ルートで扱います。リクエストをまたいで会話を続けるにはスレッドのストレージを設定します。

- [TypeScript](../typescript/storage.md)
- [Python](../python/storage.md)

呼び出し元を認証し、ルートに CSRF 対策を施し、読み込み前に各スレッドへのアクセス権を確認します。`context` はサーバーで組み立てます。

## TypeScript

Hono ミドルウェアで検証したユーザー情報と、そのユーザーに範囲を限定したストレージを使います。`agent` に空席照会ツールを設定します。予約変更にも対応する場合は、同じエージェントに[承認が必要なツールと契約バージョン](../typescript/approval.md#request-approval-in-chat)を設定します。`Context` 型に予約とユーザーの権限を含めます。

```ts
app.post('/chat', c => {
  const context: Context = c.get('context')
  const storage = c.get('storage')
  return agent.handle(c.req.raw, { context, storage })
})
```

Workers ではパッケージの `workerd` 条件により Wasm の静的インポートが選ばれます。手動でバンドルする場合はこの条件を有効にし、インポートした `.wasm` ファイルをコンパイル済みモジュールとして含めます。

## Python

認証済みの ASGI HTTP ルートからリクエストと呼び出し元のコンテキストをエージェントに渡します。

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

JSON とストリーミングの応答については [ASGI の例](../../test/app_http.py)を参照してください。

## リクエストを送信する

ブラウザーから同じ `/chat` ルートに JSON を送信します。HTTP リクエストが成功すると `send()` は結果をそのまま返します。回答を表示するか判断を求めるかは呼び出し元が決めます。アプリが CSRF 対策に使うヘッダーも追加してください。

```js
class ChatHttpError extends Error {
  constructor(status) {
    super('Chat request failed (' + status + ')')
    this.status = status
  }
}

async function send(body, signal) {
  const response = await fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) {
    throw new ChatHttpError(response.status)
  }
  return response.json()
}
```

## 質問する

通常、最初の質問ではスレッド ID を省略します。[初回の応答が届かなかった場合に復元](../reference/http.md#requests)できるようにするには、UUID を生成して保存し、`newThreadId` として送信します。回答を受け取ったら、現在の会話に `threadId` を保存します。

```js
const first = await send({ question: 'Can you seat four tonight?' })
if (first.status === 'completed') {
  console.log(first.output) // 19:00 と 20:00 に空席があります。
}
```

### 会話を続ける

追加の質問には毎回同じ ID を添えます。新しい会話を始めるときは再び省略します。

```js
if (first.status === 'completed' && first.threadId) {
  const next = await send({ question: 'What about six?', threadId: first.threadId })
  if (next.status === 'completed') {
    console.log(next.output) // 20:00 に空席があります。
  }
}
```

## 提案を承認または拒否する

予約変更のリクエストにはステータスが `pending` の提案が返ります。予約を表示するページでブラウザーの入力ダイアログを使ってユーザーの判断を受け取ります。ユーザーがダイアログを閉じたり「approve」「reject」以外を入力したりすると、ブラウザーは何も送信しません。

```js
function askDecision(offer) {
  const text = [
    offer.summary,
    JSON.stringify(offer.changes, null, 2),
    ...(offer.warnings ?? []),
    'Expires at ' + new Date(offer.expiresAt).toLocaleString(),
    'Type "approve" or "reject".',
  ].join('\n')
  const answer = window.prompt(text)
  if (answer === 'approve') {
    return 'approve'
  }
  if (answer === 'reject') {
    return 'reject'
  }
}
```

ユーザーが見た提案の ID を送信します。料金が変わり、再び `pending` が返った場合は、更新された提案を表示して改めて判断を求めます。

```js
async function review(reply) {
  while (reply.status === 'pending') {
    const action = askDecision(reply)
    if (!action) {
      return reply
    }
    const { threadId, actionId } = reply
    try {
      reply = await send({ actionId, action })
    } catch (error) {
      if (error instanceof ChatHttpError && error.status < 500) {
        throw error
      }
      return checkDecision(threadId, actionId)
    }
    if (reply.status === 'outcome_unknown') {
      return checkDecision(threadId, actionId)
    }
  }
  return reply
}
```

## 受け取れなかった応答を復元する

HTTP 409 なら会話を開き直し、HTTP 403 なら権限を確認します。どちらの場合も判断を再送してはいけません。切断やサーバーエラーで結果が不明な場合、`checkDecision()` は判断を送る前に取得したスレッド ID で元の操作を確認します。ページを閉じた後も復旧できるよう、スレッド ID と提案 ID をユーザーのセッションに保存します。

```js
async function checkDecision(threadId, actionId) {
  const saved = await send({ threadId, restore: true })
  if (saved?.status === 'pending') {
    return saved
  }
  const finalStates = ['executed', 'rejected', 'not_executed']
  if (saved?.actionId === actionId && finalStates.includes(saved.status)) {
    return saved
  }
  throw new Error('Check the original operation with the booking service.')
}
```

復元した提案が承認待ちの場合は「提案を開く」ボタンを表示します。ユーザーが選択したときだけ提案を `review()` に渡します。結果が依然として不明な場合や別の提案の結果だった場合は、元の提案 ID で予約サービスの処理記録を照会します。判断は再送しないでください。

これらの関数で予約変更を依頼します。

```js
const offer = await send({ question: 'Change my booking to four guests.' })
const result = await review(offer)
if (result.status === 'executed') {
  console.log('Booking updated.', result.output)
} else if (result.status === 'rejected' || result.status === 'not_executed') {
  console.log('Booking unchanged.', result.output)
} else if (result.status === 'pending') {
  console.log('Waiting for approval.', result.summary)
} else if (result.status === 'completed') {
  console.log(result.output)
}
```

予約変更を確認できるのは `executed` の場合だけです。ダイアログを閉じると提案は `pending` のままです。

## キャンセルボタンを追加する

追加の質問の例を以下のコードに置き換えます。質問ごとに `AbortController` を作り、その `signal` を `send()` の第 2 引数として渡します。

```html
<button type="button" id="cancel">Cancel</button>
```

```js
const controller = new AbortController()
const cancel = document.querySelector('#cancel')
const abort = () => controller.abort()
cancel.addEventListener('click', abort)

try {
  if (first.status !== 'completed' || !first.threadId) {
    throw new Error('Check the first answer and thread ID.')
  }
  const followUp = await send({ question: 'What about six?', threadId: first.threadId }, controller.signal)
  if (followUp.status === 'completed') {
    console.log(followUp.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error.name !== 'AbortError') {
    throw error
  }
  console.log('Stopped waiting for the answer.')
} finally {
  cancel.removeEventListener('click', abort)
}
```

ブラウザーが応答の受信をやめても、サーバーですでに始まった書き込みは続きます。予約変更などの書き込みの結果が不明な場合は、再試行前に[元の操作を確認](../reference/errors.md#when-the-outcome-is-unknown)してください。

[リクエスト、応答、ストリーミング、制限](../reference/http.md)
