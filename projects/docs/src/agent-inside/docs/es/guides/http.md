---
title: "Chat por HTTP"
sourceRevision: 70cfb1c6dd44bcbc891a837bb7afc1fccdac69c1ca6c1a59262e978b518b352a
---

Una única ruta POST autenticada atiende preguntas nuevas, preguntas de seguimiento, decisiones y solicitudes para recuperar respuestas perdidas. Para continuar una conversación entre solicitudes, configura el almacenamiento de hilos en [TypeScript](../typescript/approval.md#thread-storage) o [Python](../python/approval.md#thread-storage).

La aplicación autentica al solicitante, protege frente a CSRF y autoriza el acceso a cada hilo antes de cargarlo. Crea `context` en el servidor.

## TypeScript

Devuelve una respuesta Fetch desde una ruta autenticada. En Hono, por ejemplo, usa el contexto proporcionado por el middleware.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context'), storage: c.get('storage') }))
```

En las respuestas JSON, una solicitud Fetch cancelada puede rechazarse con el motivo indicado por la señal antes o durante el envío. Restaura la acción pendiente antes de reintentar la escritura.

En Workers la condición de paquete `workerd` selecciona una importación Wasm estática. Si empaquetas manualmente activa esa condición e incluye el archivo `.wasm` importado como módulo compilado.

## Python

En una ruta HTTP autenticada de ASGI pasa la solicitud y el contexto del solicitante al agente.

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

Consulta el [ejemplo ASGI](../../test/app_http.py) de respuestas JSON y en flujo.

## Solicitudes

Establece `Content-Type: application/json`. Envía hasta 64 KiB de JSON en UTF-8. Usa solo los campos siguientes y devuelve los ID sin cambios. Ambos SDK eliminan los espacios en los extremos de las preguntas como `String.trim()` de JavaScript y rechazan las preguntas vacías.

| Solicitud | Cuerpo JSON |
| --- | --- |
| Preguntar | `{ "question": "A table for four?" }` |
| Continuar | `{ "threadId": "...", "question": "How about six?" }` |
| Restaurar | `{ "threadId": "...", "restore": true }` |
| Aprobar | `{ "approve": "..." }` |
| Rechazar | `{ "reject": "..." }` |

Usa el ID de acción mostrado como valor de `approve` o `reject`. Los clientes no pueden proporcionar contexto ni límites de gasto.

## Respuestas

Una lectura correcta sin almacenamiento devuelve `status` y la respuesta en `output`.

```json
{"status":"completed","output":"19:00"}
```

Con almacenamiento, `handle` devuelve `threadId` al guardar el hilo, incluso para lecturas. Envía ese UUID con las preguntas de seguimiento. Si el primer turno se detiene antes de guardarse, omite el ID al reintentar.

Usa `restore` con el mismo UUID para recuperar una oferta o un comprobante en un agente con acciones. Un agente de solo lectura rechaza la recuperación con `thread_conflict`. Si `threadId` no es un UUID, se devuelve HTTP 400 antes de iniciar la transmisión.

### En espera de aprobación

Si `status` es `pending`, muestra el resumen, los cambios, las posibles advertencias y la caducidad. Conserva el `actionId` mostrado para la decisión. El siguiente [ejemplo ASGI](../../test/app_http.py) usa ID abreviados.

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Seats?",
  "changes": { "guests": 4 },
  "warnings": ["Non-refundable"],
  "expiresAt": 1797927492855
}
```

### Tras la aprobación

Solo `executed` confirma la escritura. Un rechazo devuelve `rejected`. Si se confirma que no hubo escritura, se devuelve `not_executed`. La recuperación devuelve `null` de JSON para un hilo válido sin acción actual. Ante `outcome_unknown`, verifica el comprobante original antes de reintentar. JSON y SSE incluyen `actionId` en las ofertas pendientes y los comprobantes recuperados. Compáralo con el ID enviado al recuperar una respuesta perdida.

```json
{
  "status": "executed",
  "output": "Reserved 4",
  "threadId": "..."
}
```

## Códigos de estado HTTP

Con HTTP 200, consulta `status` para distinguir respuestas, ofertas y comprobantes. La solicitud se verifica antes de iniciar la transmisión.

| Estado | Significado | Se aplica a |
| --- | --- | --- |
| 400 | JSON o campos de mensaje inválidos, incluida una pregunta en blanco | JSON y SSE |
| 405 | Método distinto de POST | JSON y SSE |
| 406 | `Accept` no admite ni JSON ni SSE | JSON y SSE |
| 409 | `thread_conflict` | JSON |
| 413 | El cuerpo supera los 64 KiB | JSON y SSE |
| 415 | `Content-Type` no admitido | JSON y SSE |
| 429 | Límite del entorno de ejecución (`limit`) | JSON |
| 500 | Fallo del turno o del envío | JSON |

El código 409 devuelve `{"error":"thread_conflict"}` y el 429 devuelve `{"error":"limit"}`. Los demás errores de esta lista tienen el cuerpo vacío.

## Transmisión en flujo

Envía `Accept: text/event-stream` para recibir actualizaciones del progreso y una respuesta final. El manejador respeta las ponderaciones de `Accept` y usa JSON por defecto. Un intercambio sencillo podría ser así.

```text
event: progress
data: "generate"

event: result
data: {"status":"completed","output":"19:00"}
```

Una vez iniciada la transmisión, el estado HTTP sigue siendo 200. Gestiona los dos eventos finales posibles. Un `result` correcto contiene el mismo JSON de arriba. Un evento `error` contiene `{"error":"thread_conflict"}`, `{"error":"limit"}` o `{"error":"failed"}`.

Cuando se corta la conexión, el cliente deja de esperar. En Fetch y ASGI, cancelar antes del envío impide la escritura. Una vez iniciada la ejecución, el servidor continúa hasta guardar el comprobante. Si el proceso se cierra o falla el almacenamiento, el resultado aún puede ser incierto. [Recupera la escritura de resultado incierto](recovery.md) antes de ofrecer otro cambio.

## Límites

El entorno de ejecución limita las preguntas a 16 KiB y las solicitudes serializadas al modelo a 64 KiB antes de añadir adjuntos. Limita los adjuntos en el anfitrión. Consulta el [registro del turno](context.md#limits) para conocer los límites y recuentos de tokens.

El anfitrión puede fijar `tokenBudget` o `token_budget` por solicitud. Cada generación y revisión cuenta. Si se agota el presupuesto configurado o el proveedor omite el recuento de tokens o informa de un valor negativo, fraccionario o fuera del intervalo seguro, se bloquea la siguiente solicitud al modelo. Una respuesta puede superar el saldo restante.
