---
title: "Mostrar una tarjeta de aprobación"
sourceRevision: e86a715302a73808c7a7e3261c5f750a52d062c6a98d8629d2f8421aa47788b7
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
- `/resume` solo acepta `{ threadId, interruptId, approved }`. Valida el cuerpo, verifica que el hilo corresponda a la sesión e identifica al usuario actual en el servidor. Llama a `agent.resumeThread(threadId, { principal })` y devuelve `(await thread.resume({ interruptId, approved })).toResponse()` como JSON. No envíes texto del modelo ni argumentos de herramientas como aprobación.

## Suscribirse desde la interfaz

- React: `useSyncExternalStore(chat.subscribe, chat.getSnapshot)`
- Vue: `const state = shallowRef(chat.getSnapshot()); onScopeDispose(chat.subscribe(() => { state.value = chat.getSnapshot(); }));`
- Angular: `const state = signal(chat.getSnapshot()); destroyRef.onDestroy(chat.subscribe(() => state.set(chat.getSnapshot())));`
