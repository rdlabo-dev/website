---
title: "HTTP"
sourceRevision: 26a7412ef317111534f65ed6901fccd50298d5f267e124f4a7e18c38f4bbbf5f
---

Una sola ruta POST autenticada gestiona preguntas nuevas, preguntas de seguimiento, decisiones y solicitudes de recuperación de respuestas perdidas. Usa almacenamiento para reabrir hilos entre solicitudes.

La aplicación autentica al solicitante, protege frente a CSRF y autoriza el acceso a cada hilo antes de cargarlo. Crea `context` en el servidor.

## TypeScript

Devuelve una respuesta Fetch desde una ruta autenticada. En Hono, por ejemplo, usa el contexto proporcionado por el middleware.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

En Workers la condición de paquete `workerd` selecciona una importación Wasm estática. Si empaquetas manualmente activa esa condición e incluye el archivo `.wasm` importado como módulo compilado.

## Python

En una ruta HTTP autenticada de ASGI pasa la solicitud y el contexto del solicitante al agente.

```python
await agent.handle(scope, receive, send, context=context)
```

Consulta el [ejemplo ASGI](../../test/app_http.py) de respuestas JSON y en flujo.

## Solicitudes

Define `Content-Type: application/json`. Envía hasta 64 KiB de JSON en UTF-8. Los cuerpos mayores devuelven 413. Los mensajes no válidos devuelven 400 antes de iniciar la transmisión. Usa solo los campos indicados y devuelve los UUID sin cambios. Ambos SDK eliminan los espacios en blanco de los extremos como `String.trim()` de JavaScript y rechazan preguntas vacías.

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

## Transmisión en flujo

Solicita `text/event-stream` para recibir eventos de progreso seguidos del resultado. El controlador respeta las ponderaciones de `Accept` y usa JSON por defecto. Si ningún formato es aceptable devuelve 406 antes de ejecutar el agente.

Al desconectarse, el cliente deja de esperar. En Fetch, cancelar antes del envío impide la escritura. Una vez iniciada la ejecución, el servidor registra el comprobante de todos modos. [Recupera una escritura incierta](../concepts/recovery.md) antes de ofrecer otro cambio.

## Límites

El entorno limita las preguntas a 16 KiB y las solicitudes serializadas al modelo a 64 KiB antes de añadir adjuntos. Aplica límites de adjuntos en el host. Consulta el [contexto de solicitud](context.md#limits).

El host puede definir `tokenBudget` o `token_budget` por solicitud. Si el proveedor aporta datos de uso, el SDK informa de `totalTokens` o `total_tokens`. Cada generación y revisión cuenta. Un presupuesto configurado detiene la siguiente solicitud al modelo si se agota o si el proveedor omite el recuento de tokens o indica valores negativos, fraccionarios o fuera del rango de enteros seguros. Una sola respuesta puede superar la cuota restante.
