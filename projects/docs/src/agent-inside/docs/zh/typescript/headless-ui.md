---
title: "显示审批卡片"
sourceRevision: e86a715302a73808c7a7e3261c5f750a52d062c6a98d8629d2f8421aa47788b7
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

- `/chat` 接受 `{ message }`。将线程 ID 保存在已认证的 [服务器会话](http.md) 中并返回 `runStreamed(...).toResponse()`。
- `/resume` 只接受 `{ threadId, interruptId, approved }`。请验证请求体，核对线程是否属于该会话，并在服务器端解析当前主体。调用 `agent.resumeThread(threadId, { principal })` 后，以 JSON 的形式返回 `(await thread.resume({ interruptId, approved })).toResponse()`。切勿将模型文本或工具参数作为审批结果发送。

## 在界面中订阅

- React: `useSyncExternalStore(chat.subscribe, chat.getSnapshot)`
- Vue: `const state = shallowRef(chat.getSnapshot()); onScopeDispose(chat.subscribe(() => { state.value = chat.getSnapshot(); }));`
- Angular: `const state = signal(chat.getSnapshot()); destroyRef.onDestroy(chat.subscribe(() => state.set(chat.getSnapshot())));`
