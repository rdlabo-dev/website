---
title: "Chat desde el navegador"
sourceRevision: 9a830b999a996a3c5bb130cc9363a2637b7c1c6fbd434bccfd6f6fe745fa7fad
---

Usa una ruta POST autenticada para preguntar, continuar la conversación, aprobar o rechazar una propuesta y recuperar una respuesta perdida. Configura el almacenamiento de hilos para conservar la conversación entre solicitudes.

- [TypeScript](../typescript/storage.md)
- [Python](../python/storage.md)

Autentica al solicitante, protege la ruta frente a CSRF y comprueba el acceso a cada hilo antes de cargarlo. Crea `context` en el servidor.

## TypeScript

Usa la identidad verificada por el middleware de Hono y almacenamiento limitado a ese usuario. Configura `agent` con la herramienta de disponibilidad. Para modificar reservas, configura en el mismo agente [una herramienta que requiera aprobación y una versión de contrato](../typescript/approval.md#request-approval-in-chat). Incluye la reserva y los permisos del usuario en el tipo `Context`.

```ts
app.post('/chat', c => {
  const context: Context = c.get('context')
  const storage = c.get('storage')
  return agent.handle(c.req.raw, { context, storage })
})
```

En Workers, la condición `workerd` del paquete selecciona una importación estática de Wasm. Si empaquetas manualmente, activa esta condición e incluye el archivo `.wasm` importado como módulo compilado.

## Python

Desde una ruta HTTP de ASGI autenticada, pasa la solicitud y el contexto del solicitante al agente.

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

Consulta el [ejemplo ASGI](../../test/app_http.py) de respuestas JSON y en flujo.

## Enviar una solicitud

Envía JSON desde el navegador a la misma ruta `/chat`. Si la solicitud HTTP tiene éxito, `send()` devuelve el resultado sin modificar. El solicitante decide si mostrar una respuesta o pedir una decisión. Añade las cabeceras que use tu aplicación para protegerse de CSRF.

```js
class ChatHttpError extends Error {
  constructor(status) {
    super('Chat request failed (' + status + ')')
    this.status = status
  }
}

async function send(body, signal) {
  const response = await fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) {
    throw new ChatHttpError(response.status)
  }
  return response.json()
}
```

## Hacer una pregunta

Por defecto, omite el ID del hilo en la primera pregunta. Para [recuperar la primera respuesta si se pierde](../reference/http.md#requests), genera y guarda un UUID antes de enviarlo como `newThreadId`. Cuando recibas la respuesta, guarda `threadId` junto con la conversación actual.

```js
const first = await send({ question: 'Can you seat four tonight?' })
if (first.status === 'completed') {
  console.log(first.output) // Tenemos mesas a las 19:00 y las 20:00.
}
```

### Continuar la conversación

Envía el mismo ID con cada pregunta de seguimiento. Omítelo de nuevo para iniciar otra conversación.

```js
if (first.status === 'completed' && first.threadId) {
  const next = await send({ question: 'What about six?', threadId: first.threadId })
  if (next.status === 'completed') {
    console.log(next.output) // Tenemos una mesa a las 20:00.
  }
}
```

## Aprobar o rechazar una propuesta

Una solicitud de cambio de reserva devuelve una propuesta con estado `pending`. En la página de la reserva, usa un cuadro de diálogo del navegador para obtener la decisión. Si el usuario lo cierra o escribe algo distinto de «approve» o «reject», el navegador no envía nada.

```js
function askDecision(offer) {
  const text = [
    offer.summary,
    JSON.stringify(offer.changes, null, 2),
    ...(offer.warnings ?? []),
    'Expires at ' + new Date(offer.expiresAt).toLocaleString(),
    'Type "approve" or "reject".',
  ].join('\n')
  const answer = window.prompt(text)
  if (answer === 'approve') {
    return 'approve'
  }
  if (answer === 'reject') {
    return 'reject'
  }
}
```

Envía el ID de la propuesta que vio el usuario. Si cambia el precio y la respuesta vuelve a ser `pending`, muestra la propuesta actualizada y pide otra decisión.

```js
async function review(reply) {
  while (reply.status === 'pending') {
    const action = askDecision(reply)
    if (!action) {
      return reply
    }
    const { threadId, actionId } = reply
    try {
      reply = await send({ actionId, action })
    } catch (error) {
      if (error instanceof ChatHttpError && error.status < 500) {
        throw error
      }
      return checkDecision(threadId, actionId)
    }
    if (reply.status === 'outcome_unknown') {
      return checkDecision(threadId, actionId)
    }
  }
  return reply
}
```

## Recuperar una respuesta perdida

Tras HTTP 409, vuelve a abrir la conversación. Tras HTTP 403, comprueba los permisos. En ninguno de los dos casos reenvíes la decisión. Si una desconexión o un error del servidor deja dudas, `checkDecision()` comprueba la operación original con el ID del hilo guardado antes de enviar la decisión. Conserva los ID de hilo y propuesta en la sesión del usuario para poder recuperar la operación tras cerrar la página.

```js
async function checkDecision(threadId, actionId) {
  const saved = await send({ threadId, restore: true })
  if (saved?.status === 'pending') {
    return saved
  }
  const finalStates = ['executed', 'rejected', 'not_executed']
  if (saved?.actionId === actionId && finalStates.includes(saved.status)) {
    return saved
  }
  throw new Error('Check the original operation with the booking service.')
}
```

Si la propuesta recuperada sigue pendiente, muestra un botón «Abrir propuesta». Pasa la propuesta a `review()` solo si el usuario pulsa el botón. Si el resultado sigue siendo incierto o pertenece a otra propuesta, busca el comprobante en el servicio de reservas con el ID de la propuesta original. No reenvíes la decisión.

Usa estas funciones para solicitar un cambio de reserva.

```js
const offer = await send({ question: 'Change my booking to four guests.' })
const result = await review(offer)
if (result.status === 'executed') {
  console.log('Booking updated.', result.output)
} else if (result.status === 'rejected' || result.status === 'not_executed') {
  console.log('Booking unchanged.', result.output)
} else if (result.status === 'pending') {
  console.log('Waiting for approval.', result.summary)
} else if (result.status === 'completed') {
  console.log(result.output)
}
```

Solo `executed` confirma el cambio de reserva. Al cerrar el diálogo, la propuesta queda en estado `pending`.

## Añadir un botón de cancelación

Sustituye el ejemplo de seguimiento por este código. Crea un `AbortController` para cada pregunta y pasa su `signal` como segundo argumento de `send()`.

```html
<button type="button" id="cancel">Cancel</button>
```

```js
const controller = new AbortController()
const cancel = document.querySelector('#cancel')
const abort = () => controller.abort()
cancel.addEventListener('click', abort)

try {
  if (first.status !== 'completed' || !first.threadId) {
    throw new Error('Check the first answer and thread ID.')
  }
  const followUp = await send({ question: 'What about six?', threadId: first.threadId }, controller.signal)
  if (followUp.status === 'completed') {
    console.log(followUp.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error.name !== 'AbortError') {
    throw error
  }
  console.log('Stopped waiting for the answer.')
} finally {
  cancel.removeEventListener('click', abort)
}
```

Una escritura iniciada en el servidor continúa aunque el navegador deje de escuchar. Si el resultado de un cambio de reserva u otra escritura no está claro, [comprueba la operación original](../reference/errors.md#when-the-outcome-is-unknown) antes de reintentar.

[Solicitudes, respuestas, transmisión y límites](../reference/http.md)
