---
title: "Protocolo HTTP"
sourceRevision: 1b5788fc64213af223ee8d2461b233eae3f64e66a2707ebe61a22208a1b35222
---

[Configurar una ruta](../examples/http.md)

## Solicitudes

Establece `Content-Type: application/json`. Envía hasta 64 KiB de JSON en UTF-8. Usa solo los campos siguientes y devuelve los ID sin cambios. Ambos SDK eliminan los espacios en los extremos de las preguntas como `String.trim()` de JavaScript y rechazan las preguntas vacías.

| Solicitud | Cuerpo JSON |
| --- | --- |
| Pregunta | `{ "question": "Do you have a table for four?" }` |
| Seguimiento | `{ "threadId": "...", "question": "What about six?" }` |
| Restaurar | `{ "threadId": "...", "restore": true }` |
| Aprobar | `{ "actionId": "...", "action": "approve" }` |
| Rechazar | `{ "actionId": "...", "action": "reject" }` |

Usa el ID de la propuesta mostrada como `actionId`. Tras una elección explícita, establece `action` en `"approve"` o `"reject"`. Los clientes no pueden proporcionar contexto ni límites de gasto.

## Respuestas

Una lectura correcta sin almacenamiento devuelve `status` y la respuesta en `output`.

```json
{"status":"completed","output":"19:00"}
```

Con almacenamiento, `handle` devuelve `threadId` al guardar el hilo, incluso para lecturas. Envía ese UUID con las preguntas de seguimiento. Si el primer turno se detiene antes de guardarse, omite el ID al reintentar.

Envía `restore: true` con el mismo UUID para reabrir una conversación guardada, incluso con un agente de solo lectura. Autoriza el acceso antes de elegir el almacenamiento. El solicitante recibe los mensajes del usuario y las respuestas del asistente conservados tanto en JSON como en SSE. Si `threadId` no es UUID, se devuelve HTTP 400 antes de iniciar la transmisión.

```json
{
  "threadId": "00000000-0000-4000-8000-000000000001",
  "status": "completed",
  "output": "19:00",
  "history": [
    { "role": "user", "content": "What times are available?" },
    { "role": "assistant", "content": "19:00" }
  ]
}
```

Solo la recuperación incluye `history`. Consulta [qué se conserva](context.md#conversation-history) antes de mostrar mensajes. La salida recuperada puede ser ya el último mensaje del asistente.

### Aprobación pendiente

Si `status` es `pending`, muestra el resumen, los cambios, las posibles advertencias y la caducidad. Conserva el `actionId` mostrado para la decisión. El siguiente [ejemplo ASGI](../../test/app_http.py) usa ID abreviados.

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Change the number of guests?",
  "changes": { "guests": 4 },
  "warnings": ["Nonrefundable"],
  "expiresAt": 1797927492855
}
```

### Tras la aprobación

Solo `executed` confirma la escritura. Si el usuario rechaza la propuesta, el estado es `rejected`. Si el SDK confirma que no hubo cambio, el estado es `not_executed`.

Sin resultado actual, la recuperación devuelve el historial conservado con `status: null`. Para `outcome_unknown`, verifica el comprobante original antes de reintentar. JSON y SSE incluyen `actionId` en propuestas pendientes y comprobantes recuperados. Compáralo con el ID enviado al recuperar una respuesta perdida.

```json
{
  "status": "executed",
  "output": "Booked for four guests",
  "threadId": "..."
}
```

## Códigos de estado HTTP

Con HTTP 200, consulta `status` para distinguir respuestas, propuestas y comprobantes. La solicitud se verifica antes de iniciar la transmisión.

| Estado | Significado | Formato de respuesta |
| --- | --- | --- |
| 400 | JSON o campos de mensaje no válidos, incluida una pregunta vacía | JSON y SSE |
| 405 | Método distinto de POST | JSON y SSE |
| 406 | `Accept` no admite ni JSON ni SSE | JSON y SSE |
| 409 | `thread_conflict` | JSON |
| 413 | El cuerpo supera los 64 KiB | JSON y SSE |
| 415 | `Content-Type` no admitido | JSON y SSE |
| 422 | `limit` o `max_steps` | JSON |
| 500 | Error al iniciar o ejecutar el turno | JSON |

Un 422 indica que el turno alcanzó un límite de procesamiento. Ajusta la solicitud o el presupuesto antes de reintentar. Esperar el restablecimiento de la cuota no ayuda. Si el cuerpo supera los 64 KiB, el manejador devuelve 413 antes de iniciar el turno.

Un [turno interrumpido](errors.md#when-a-turn-stops) devuelve un objeto JSON, por ejemplo `{"error":"thread_conflict"}`, `{"error":"limit","limitReason":"token_budget"}`, `{"error":"max_steps"}` o `{"error":"error"}`. Para `limit`, el campo `limitReason` puede ser `request_size`, `token_budget` o estar ausente. Las respuestas 500 omiten los detalles internos. Los errores de solicitud como 400 y 413 tienen el cuerpo vacío.

## Transmisión en flujo

Envía `Accept: text/event-stream` para recibir progreso, fragmentos de texto en vivo y la respuesta final. El manejador respeta los pesos de `Accept` y usa JSON por defecto. Este es un intercambio sencillo.

```text
event: progress
data: "generate"

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

Las etapas son `compress` (cuando el SDK [resume turnos anteriores](context.md#long-conversations)), `generate`, `tool` (al elegir o construir una llamada), `review`, `read` y `preview`. Para `tool`, `read` y `preview`, si la herramienta autorizada tiene descripción, `event: progress` envía `{"stage":"tool","description":"..."}` en lugar de una cadena simple.

Solo se transmiten fragmentos `text` en vivo cuando no hace falta revisar la respuesta (turnos de solo lectura o sin herramientas y sin esquema `output` estructurado). HTTP rechaza campos de adjuntos. En la API directa de streaming del SDK, las respuestas con adjuntos se almacenan en búfer porque el proveedor podría rechazar formatos solo al finalizar. Si el modelo escribe un preámbulo antes de llamar a una herramienta o se detiene pronto, el manejador envía `event: reset` (`data: null`) para que el cliente borre el borrador antes de `progress: "tool"` o del evento final. Con acciones autorizadas, el texto permanece en búfer hasta superar `answer.review` y se entrega la respuesta verificada en `event: result`.

Una vez iniciada la transmisión, el estado HTTP sigue siendo 200. Gestiona ambos eventos finales. Un `result` correcto contiene el mismo JSON anterior y siempre prevalece sobre fragmentos `text` previos. El evento `error` contiene el mismo objeto de error que JSON, incluido el motivo del límite cuando esté disponible.

Al desconectarse, el cliente deja de esperar. En Fetch y ASGI, cancelar antes de la ejecución puede impedir la escritura. Una vez iniciada, el servidor continúa hasta guardar el comprobante. Un fallo del proceso o del almacenamiento puede dejar el resultado incierto. [Comprueba el resultado de la escritura original](errors.md#when-the-outcome-is-unknown) antes de proponer otro cambio.

## Límites

El entorno de ejecución limita cada pregunta a 16 KiB y cada solicitud serializada al modelo a 64 KiB antes de añadir adjuntos. El anfitrión limita los adjuntos. Consulta el [registro del turno](context.md#limits) para ver límites y recuentos de tokens.

El anfitrión puede fijar `tokenBudget` o `token_budget` por solicitud. Cada generación y revisión cuenta. Si se agota el presupuesto configurado o el proveedor omite el recuento de tokens o informa de un valor negativo, fraccionario o fuera del intervalo seguro, se bloquea la siguiente solicitud al modelo. Una respuesta puede superar el saldo restante.
