---
title: "Protocolo HTTP"
sourceRevision: 520982d557695a58599fcd3fb6e6dabf2f8ada037c6c2c3d1cb023d9d07a7038
---

[Configurar una ruta](../examples/http.md)

## Solicitudes

Establece `Content-Type: application/json`. Envía hasta 64 KiB de JSON en UTF-8. Usa solo los campos siguientes y devuelve los ID sin cambios. Ambos SDK eliminan los espacios en los extremos de las preguntas como `String.trim()` de JavaScript y rechazan las preguntas vacías.

| Solicitud | Cuerpo JSON |
| --- | --- |
| Pregunta | `{ "question": "Do you have a table for four?" }` |
| Primera pregunta con un UUID generado por el solicitante | `{ "question": "Do you have a table for four?", "newThreadId": "00000000-0000-4000-8000-000000000001" }` |
| Seguimiento | `{ "threadId": "...", "question": "What about six?" }` |
| Restaurar | `{ "threadId": "...", "restore": true }` |
| Aprobar | `{ "actionId": "...", "action": "approve" }` |
| Rechazar | `{ "actionId": "...", "action": "reject" }` |

Usa el ID de la propuesta mostrada como `actionId`. Tras una elección explícita, establece `action` en `"approve"` o `"reject"`. Los clientes no pueden proporcionar contexto ni límites de gasto.

Para poder recuperar la primera respuesta si se pierde al usar JSON o SSE, guarda un UUID nuevo en almacenamiento persistente antes de enviar la pregunta con `newThreadId`. Necesitas un almacén con un ámbito definido. Solo las preguntas admiten este campo. Si lo combinas con `threadId` o envías un UUID no válido, recibirás HTTP 400 antes de que comience la transmisión.

Si se pierde la respuesta, envía `{ "threadId": "...", "restore": true }` con ese UUID. Comprueba la pregunta guardada y los comprobantes disponibles. Si intentas crear otro hilo con el mismo ID ya guardado, recibirás HTTP 409 o el error SSE `thread_conflict`. Una consulta puede generar un conflicto mientras se procesa la primera solicitud. Antes de reintentarlo, verifica cualquier escritura que haya podido realizarse.

## Respuestas

Una lectura correcta sin almacenamiento devuelve `status` y la respuesta en `output`.

```json
{"status":"completed","output":"19:00"}
```

Con almacenamiento, `handle` devuelve `threadId` en cuanto se guarda el hilo, incluso en las lecturas. Envía ese UUID con las preguntas de seguimiento.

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

Solo la restauración incluye `history`. Consulta [qué se conserva](context.md#conversation-history) antes de mostrar los mensajes. Es posible que la respuesta restaurada ya aparezca como último mensaje del asistente. Si el último par supera el límite del historial, `history` queda vacío y `output` sigue conteniendo la respuesta completada. HTTP devuelve las respuestas estructuradas como texto JSON.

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

Si no hay un resultado actual, la restauración devuelve el historial conservado con `status: null`. En caso de `outcome_unknown`, usa el método de restauración del SDK del anfitrión para obtener el ID de acción y verifica el comprobante original antes de reintentarlo. HTTP y SSE omiten el ID para este estado. JSON y SSE incluyen `actionId` en las propuestas pendientes y en los comprobantes restaurados. Compáralo con el ID enviado al recuperar una respuesta perdida.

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
data: {"stage":"generate"}

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

Cada evento `progress` contiene un objeto JSON. Lee `stage` para identificar el paso actual. Las etapas son `compress` (cuando el SDK [resume turnos anteriores](context.md#long-conversations)), `generate`, `tool` (mientras el modelo selecciona una herramienta o prepara la llamada), `read` y `preview`. Para `tool`, `read` y `preview`, el objeto también puede incluir la descripción de la herramienta autorizada, por ejemplo `{"stage":"tool","description":"List open tables"}`.

Solo se transmiten fragmentos `text` en tiempo real en turnos de solo lectura o sin herramientas que no tengan un esquema de `output` estructurado. Las solicitudes HTTP rechazan los campos de adjuntos. En la API de transmisión directa del SDK se retienen las respuestas con adjuntos porque algunos proveedores solo pueden rechazar archivos no compatibles al terminar. Si el modelo emite texto introductorio antes de iniciar una llamada a una herramienta o se detiene antes de tiempo, el manejador envía `event: reset` (`data: null`) para que el cliente borre el borrador antes de la etapa `tool` o del evento final. Los turnos con acciones autorizadas retienen el texto y entregan la respuesta en `event: result`.

Una vez iniciada la transmisión, el estado HTTP sigue siendo 200. Gestiona ambos eventos finales. Un `result` correcto contiene el mismo JSON anterior y siempre prevalece sobre fragmentos `text` previos. El evento `error` contiene el mismo objeto de error que JSON, incluido el motivo del límite cuando esté disponible.

Al desconectarse, el cliente deja de esperar. En Fetch y ASGI, cancelar antes de la ejecución puede impedir la escritura. Una vez iniciada, el servidor continúa hasta guardar el comprobante. Un fallo del proceso o del almacenamiento puede dejar el resultado incierto. [Comprueba el resultado de la escritura original](errors.md#when-the-outcome-is-unknown) antes de proponer otro cambio.

## Límites

El entorno de ejecución limita cada pregunta a 16 KiB y cada solicitud serializada al modelo a 64 KiB antes de añadir adjuntos. El anfitrión limita los adjuntos. Consulta el [registro del turno](context.md#limits) para ver límites y recuentos de tokens.

Cada pregunta se rige por el límite de pasos que fijó el anfitrión al crear el agente ([TypeScript](../typescript/agent.md#limit-steps-per-question), [Python](../python/agent.md#limit-steps-per-question)). El valor predeterminado es cinco. Si el cliente envía `limits` o `maxSteps` en el cuerpo de la solicitud, recibe HTTP 400.

El anfitrión puede fijar `tokenBudget` o `token_budget` por solicitud. Cada petición al modelo cuenta. Si hay un presupuesto configurado, se impide la siguiente petición al modelo cuando se agota el presupuesto o el proveedor omite el recuento de tokens o comunica un valor negativo, fraccionario o fuera del intervalo seguro. Una sola respuesta puede superar el saldo disponible.
