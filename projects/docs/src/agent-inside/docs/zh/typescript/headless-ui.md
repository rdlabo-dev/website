---
title: "显示审批卡片"
sourceRevision: d4eaceae1a7c47fefc6b60550f73bffe51bca8b2df7ebf26cbcb9d6f1be00d73
---

将[浏览器控制器](../../examples/typescript/approval-chat.mjs)与[预订操作](confirmation.md)配合使用。控制器在内存中保存一段对话。切换登录用户或对话时，请新建控制器。

```js
import { createApprovalChat } from './approval-chat.mjs';

const chat = createApprovalChat({ chatEndpoint: '/chat', resumeEndpoint: '/resume' });
const unsubscribe = chat.subscribe(() => render(chat.getSnapshot()));
await chat.send('Change my booking to three guests.');
```

将`messages`以文本形式显示，将`stage`作为进度显示。仅在`idle`中启用聊天输入功能。在`awaiting_approval`中，显示摘要、所有变更内容、警告信息以及有效期信息。将每个按钮与用户实际看到的卡片的ID关联起来。

```js
function showCard({ interrupt }) {
  const { interruptId } = interrupt;
  renderCard(interrupt, {
    approve: () => chat.decide(interruptId, true),
    decline: () => chat.decide(interruptId, false),
  });
}
```

在继续操作的同时，请清空卡片上的数据。如果价格发生了变化，那么就会生成新的卡片，此时需要再次点击以确认操作。在`error`处停止，然后在[检查结果](confirmation.md#reconcile-an-uncertain-write)处继续操作。当视图关闭后，请调用`unsubscribe()`函数。

## 连接端点

请使用你现有的、具有身份验证功能的获取工具来处理这两个端点。将该工具作为参数`fetch`传递给控制器。

- `/chat` 接受 `{ message }`。将线程 ID 保存在已验证身份的 [服务器会话](http.md) 中并返回 `runStreamed(...).toResponse()`。
- `/resume` 仅接受 `{ threadId, interruptId, approved }`。验证请求体，确认线程匹配此会话，并在服务器端解析当前作用域和上下文。调用 `agent.resumeThread(threadId, { scope })`，再以 JSON 返回 `(await thread.resume({ interruptId, approved }, { context })).toResponse()`。不要把模型文本或工具参数作为批准发送。

## 在界面中订阅

- React: `useSyncExternalStore(chat.subscribe, chat.getSnapshot)`
- Vue: `const state = shallowRef(chat.getSnapshot()); onScopeDispose(chat.subscribe(() => { state.value = chat.getSnapshot(); }));`
- Angular: `const state = signal(chat.getSnapshot()); destroyRef.onDestroy(chat.subscribe(() => state.set(chat.getSnapshot())));`
