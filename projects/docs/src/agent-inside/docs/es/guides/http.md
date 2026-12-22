---
title: "Chat por HTTP"
sourceRevision: 1d29d093f5a4c648c1846a2acbb6c91990e162ada15a698c81412e6a83a5e960
---

Una única ruta POST autenticada atiende preguntas nuevas, preguntas de seguimiento, decisiones y solicitudes para recuperar respuestas perdidas. Para continuar una conversación entre solicitudes, configura el almacenamiento de hilos en [TypeScript](../typescript/approval.md#thread-storage) o [Python](../python/approval.md#thread-storage).

La aplicación autentica al solicitante, protege frente a CSRF y autoriza el acceso a cada hilo antes de cargarlo. Crea `context` en el servidor.

## TypeScript

Devuelve una respuesta Fetch desde una ruta autenticada. En Hono, por ejemplo, usa el contexto proporcionado por el middleware.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

En las respuestas JSON, una solicitud Fetch cancelada puede rechazarse con el motivo indicado por la señal antes o durante el envío. Restaura la acción pendiente antes de reintentar la escritura.

En Workers la condición de paquete `workerd` selecciona una importación Wasm estática. Si empaquetas manualmente activa esa condición e incluye el archivo `.wasm` importado como módulo compilado.

## Python

En una ruta HTTP autenticada de ASGI pasa la solicitud y el contexto del solicitante al agente.

```python
await agent.handle(scope, receive, send, context=context)
```

Consulta el [ejemplo ASGI](../../test/app_http.py) de respuestas JSON y en flujo.

## Solicitudes

Establece `Content-Type: application/json`. Envía hasta 64 KiB de JSON en UTF-8. Usa solo los campos siguientes y devuelve los UUID sin cambios. Ambos SDK eliminan los espacios en los extremos de las preguntas como `String.trim()` de JavaScript y rechazan las preguntas vacías.

| Solicitud | Cuerpo JSON |
| --- | --- |
| Preguntar | `{ "question": "A table for four?" }` |
| Continuar | `{ "threadId": "...", "question": "How about six?" }` |
| Restaurar | `{ "threadId": "...", "restore": true }` |
| Decidir | `{ "threadId": "...", "actionId": "...", "approved": true }` |

Vincula cada decisión a la oferta mostrada. Los clientes no pueden proporcionar contexto ni límites de gasto.

## Respuestas

Una lectura sin almacenamiento puede devolver solo la respuesta y el motivo de finalización.

```json
{"finishReason":"completed","text":"19:00"}
```

Con almacenamiento, `handle` devuelve `threadId` una vez guardado el hilo, incluso en lecturas. Envía ese ID en preguntas posteriores. Si el primer turno se detiene antes de guardar, omite el ID al reintentar.

### En espera de aprobación

Muestra `interrupt` completo y conserva el `actionId` del nivel superior para la decisión. El siguiente [ejemplo ASGI](../../test/app_http.py) usa ID abreviados.

```json
{
  "finishReason": "interrupted",
  "text": null,
  "threadId": "...",
  "totalTokens": 8,
  "actionId": "...",
  "interrupt": {
    "summary": "Seats?",
    "changes": { "guests": 4 },
    "expiresAt": 1797927492855
  }
}
```

### Tras la aprobación

`actionStatus` confirma si la escritura tuvo éxito. JSON y SSE incluyen `actionId` solo mientras haya una decisión pendiente.

```json
{
  "finishReason": "completed",
  "text": "Reserved 4",
  "threadId": "...",
  "totalTokens": 0,
  "actionStatus": "completed"
}
```

## Códigos de estado HTTP

Comprueba `finishReason` incluso con HTTP 200. Un turno puede quedar en pausa a la espera de aprobación o terminar con un error. Las solicitudes se comprueban antes de iniciar el streaming.

| Estado | Significado | Se aplica a |
| --- | --- | --- |
| 400 | JSON o campos de mensaje inválidos, incluida una pregunta en blanco | JSON y SSE |
| 405 | Método distinto de POST | JSON y SSE |
| 406 | `Accept` no admite ni JSON ni SSE | JSON y SSE |
| 409 | `thread_conflict` | JSON |
| 413 | El cuerpo supera los 64 KiB | JSON y SSE |
| 415 | `Content-Type` no admitido | JSON y SSE |
| 429 | Límite del entorno de ejecución (`limit`) | JSON |
| 500 | Error no capturado al despachar la solicitud | JSON |

Solo los códigos 409 y 429 de esta tabla incluyen un cuerpo JSON. Los demás errores enumerados tienen el cuerpo vacío.

## Transmisión en flujo

Envía `Accept: text/event-stream` para recibir actualizaciones del progreso y una respuesta final. El manejador respeta las ponderaciones de `Accept` y usa JSON por defecto. Un intercambio sencillo podría ser así.

```text
event: progress
data: "generate"

event: result
data: {"finishReason":"completed","text":"19:00"}
```

Una vez iniciado el streaming, el estado sigue siendo 200. Lee `finishReason` en el evento `result` para detectar `thread_conflict` o `limit`. Un error no capturado al despachar la solicitud emite `error` con `{"finishReason":"error"}` en lugar de `result`.

Cuando se corta la conexión, el cliente deja de esperar. En Fetch y ASGI, cancelar antes del envío impide la escritura. Una vez iniciada la ejecución, el servidor continúa hasta guardar el comprobante. Si el proceso se cierra o falla el almacenamiento, el resultado aún puede ser incierto. [Recupera la escritura de resultado incierto](recovery.md) antes de ofrecer otro cambio.

## Límites

El entorno limita las preguntas a 16 KiB y las solicitudes serializadas al modelo a 64 KiB antes de añadir adjuntos. Aplica límites de adjuntos en el host. Consulta el [contexto de solicitud](context.md#limits).

El host puede fijar `tokenBudget` o `token_budget` por solicitud. Las respuestas HTTP usan `totalTokens` en ambos lenguajes cuando hay datos de consumo. Cada generación y revisión cuenta. Si hay un presupuesto configurado, se bloquea la siguiente solicitud al modelo cuando se agota o cuando el proveedor omite el recuento de tokens o indica un valor negativo, fraccionario o fuera del rango de enteros seguros. Una respuesta individual puede superar el saldo restante.
