---
title: "承認カードを表示する"
sourceRevision: d4eaceae1a7c47fefc6b60550f73bffe51bca8b2df7ebf26cbcb9d6f1be00d73
---

[予約アクション](confirmation.md)と[ブラウザーコントローラー](../../examples/typescript/approval-chat.mjs)を組み合わせます。コントローラーは 1 件の会話をメモリに保持します。ログイン中のユーザーや会話が変わるたびに新しいコントローラーを作成してください。

```js
import { createApprovalChat } from './approval-chat.mjs';

const chat = createApprovalChat({ chatEndpoint: '/chat', resumeEndpoint: '/resume' });
const unsubscribe = chat.subscribe(() => render(chat.getSnapshot()));
await chat.send('Change my booking to three guests.');
```

`messages`をテキストとして表示し、`stage`の進捗状況を表示します。`idle`でのチャット入力機能のみを有効にしてください。`awaiting_approval`では、要約、すべての変更点、警告情報、および有効期限を表示します。各ボタンを、ユーザーが実際に見たカードのIDに接続してください。

```js
function showCard({ interrupt }) {
  const { interruptId } = interrupt;
  renderCard(interrupt, {
    approve: () => chat.decide(interruptId, true),
    decline: () => chat.decide(interruptId, false),
  });
}
```

再開する際に、カードをクリアしてください。変更された価格により、新しいカードが生成されます。そのため、もう一度クリックする必要があります。`error`で停止し、続ける前に[結果を確認してください。](confirmation.md#reconcile-an-uncertain-write)を行ってください。ビューが閉じたときに、`unsubscribe()`を呼び出します。

## エンドポイントを接続する

どちらのエンドポイントでも、既存の認証済みのフェッチラッパーを使用してください。その際、CSRF保護機能も含まれています。`fetch`として、それをコントローラーに渡してください。

- `/chat`は`{ message }`を受け入れます。認証された状態での[サーバーセッション](http.md)に、そのスレッドIDを保持し、`runStreamed(...).toResponse()`を返します。
- `/resume` は `{ threadId, interruptId, approved }` だけを受け付けます。本文を検証し、スレッドとセッションを照合してサーバーで現在のスコープとコンテキストを解決します。`agent.resumeThread(threadId, { scope })` を呼び、`(await thread.resume({ interruptId, approved }, { context })).toResponse()` を JSON として返します。承認としてモデルのテキストやツール引数を送信しないでください。

## UI から購読する

- React: `useSyncExternalStore(chat.subscribe, chat.getSnapshot)`
- Vue: `const state = shallowRef(chat.getSnapshot()); onScopeDispose(chat.subscribe(() => { state.value = chat.getSnapshot(); }));`
- Angular: `const state = signal(chat.getSnapshot()); destroyRef.onDestroy(chat.subscribe(() => state.set(chat.getSnapshot())));`
