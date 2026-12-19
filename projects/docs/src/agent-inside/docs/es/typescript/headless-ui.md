---
title: "Mostrar una tarjeta de aprobación"
sourceRevision: d4eaceae1a7c47fefc6b60550f73bffe51bca8b2df7ebf26cbcb9d6f1be00d73
---

Combina el [controlador del navegador](../../examples/typescript/approval-chat.mjs) con la [acción de reserva](confirmation.md). Cada controlador mantiene una conversación en memoria. Crea otro al cambiar de usuario o de conversación.

```js
import { createApprovalChat } from './approval-chat.mjs';

const chat = createApprovalChat({ chatEndpoint: '/chat', resumeEndpoint: '/resume' });
const unsubscribe = chat.subscribe(() => render(chat.getSnapshot()));
await chat.send('Change my booking to three guests.');
```

Mostrar `messages` como texto, y `stage` como progreso. Active la función de chat únicamente en `idle`. En `awaiting_approval`, mostrar el resumen, todos los cambios realizados, los avisos y la fecha de vencimiento. Vincule cada botón con el ID de la tarjeta que el usuario realmente vio.

```js
function showCard({ interrupt }) {
  const { interruptId } = interrupt;
  renderCard(interrupt, {
    approve: () => chat.decide(interruptId, true),
    decline: () => chat.decide(interruptId, false),
  });
}
```

Borre la tarjeta mientras continúas con el proceso. Un cambio en el precio genera una nueva tarjeta, y se necesita hacer otro clic para continuar. En `error`, detén el proceso y luego continúa desde [Verifique el resultado.](confirmation.md#reconcile-an-uncertain-write). Llama a `unsubscribe()` cuando la vista se cierre.

## Conectar los endpoints

Utilice su wrapper de obtención autenticado, que incluye protección contra CSRF, para ambos extremos. Por favor, paselo como `fetch` al controlador.

- `/chat` acepta `{ message }`. Guarda el ID del hilo en [Sesión del servidor](http.md) tras la autenticación y devuelve `runStreamed(...).toResponse()`.
- `/resume` acepta exactamente `{ threadId, interruptId, approved }`. Valida el cuerpo, coteja el hilo con esa sesión y resuelve ámbito y contexto actuales en el servidor. Llama a `agent.resumeThread(threadId, { scope })` y devuelve `(await thread.resume({ interruptId, approved }, { context })).toResponse()` como JSON. No envíes texto del modelo ni argumentos como aprobación.

## Suscribirse desde la interfaz

- React: `useSyncExternalStore(chat.subscribe, chat.getSnapshot)`
- Vue: `const state = shallowRef(chat.getSnapshot()); onScopeDispose(chat.subscribe(() => { state.value = chat.getSnapshot(); }));`
- Angular: `const state = signal(chat.getSnapshot()); destroyRef.onDestroy(chat.subscribe(() => state.set(chat.getSnapshot())));`
