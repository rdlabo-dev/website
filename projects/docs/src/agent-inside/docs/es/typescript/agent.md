---
title: "Agente · TypeScript"
sourceRevision: 021fc13b80b83b558003188936b3b63b5cda0cdaaa88c811b9ab1b514c1e16f5
---

Un agente permite al modelo invocar tus herramientas. Aquí el modelo obtiene el número de comensales de la pregunta y `tables` aporta los horarios disponibles.

## createAgent()

Define `OPENAI_API_KEY` en el servidor. Ejecutar este ejemplo genera solicitudes que conllevan un coste.

```sh
npm install @agent-inside/core @ai-sdk/openai zod
```

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent, tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four tonight?')
if (result.status === 'completed') console.log(result.output)
```

La respuesta debe incluir las 19:00 y las 20:00.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `model` | [Modelo de chat](models.md) | Sí | — | Genera una respuesta o propone llamadas. |
| `tools` | Mapa de herramientas por nombre | No | Vacío | Registra solo las operaciones necesarias para este agente. |
| `reviewer` | [Revisor](models.md#choose-a-separate-reviewer) | No | Revisor del modelo o el modelo | Revisa las llamadas propuestas. |
| `version` | string | Con acciones | Ninguno | Identifica el contrato guardado. |
| `logger` | [Registrador](../guides/context.md#observing-calls) | No | Ninguno | Registra diagnósticos. |

<a id="async-run"></a>

## async agent.run()

Pasa una pregunta y, si hace falta, un objeto de opciones. Consulta [contexto e historial](../guides/context.md) para saber qué ve el modelo.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `question` | string | Al preguntar | — | Mensaje del usuario. |
| `context` | Definido por la aplicación | Si las herramientas lo necesitan | Ninguno | Proporciona permisos y servicios actuales. |
| `storage` | [Almacenamiento de hilos](approval.md#thread-storage) | Acciones o hilos guardados | Ninguno | Guarda los turnos para el solicitante actual. |
| `threadId` | Cadena UUID | Al continuar | Hilo nuevo si hay almacenamiento | Continúa una conversación guardada. |
| `prior` | Pares de cadenas | No | Vacío | Aporta preguntas y respuestas para el primer turno. |
| `instructions` | string | No | Ninguno | Directrices de confianza de la aplicación para este turno. |
| `ephemeral` | Objeto JSON | No | Ninguno | Datos visibles para el modelo en este turno. |
| `files` | [Adjuntos](inputs.md#files) | No | Vacío | Envía los archivos en orden. |
| `output` | Esquema de objeto | No | Texto | Solicita una [respuesta tipada](inputs.md#output). |
| `onProgress` | Función de retorno | No | Ninguno | Recibe `generate`, `review` o `read`. |
| `tokenBudget` | Entero | No | Sin presupuesto personalizado | Limita los tokens de generación y revisión. |
| `preview` | Boolean | No | `true` | Exige aprobación humana. Solo el anfitrión puede cambiarlo. |
| `approvalTimeoutMs` | Entero | No | 900000 | Vigencia de cada oferta en milisegundos, siempre positiva. |
| `signal` | AbortSignal | No | Ninguno | Solicita la cancelación. |

### Decisiones

Omite la pregunta. Pasa solo estos campos junto con el mismo `storage` delimitado, un `context` actualizado y, opcionalmente, `signal`. Consulta [aprobación y recuperación](#approval-and-recovery).

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `actionId` | string | Sí | — | Usa el ID de la oferta mostrada. |
| `action` | string | Sí | — | Envía `approve` o `reject` tras la elección. |

### Resultado

Consulta `result.status` para decidir el siguiente paso de la aplicación.

| Estado | Qué hacer |
| --- | --- |
| `completed` | Lee `result.output` para obtener la respuesta de texto o con tipo. |
| `pending` | Muestra la oferta y pide una decisión, también si cambian las condiciones. |
| `executed` | Muestra la confirmación pública de `output` y recarga el registro. |
| `rejected` | La persona rechazó la oferta. Deja el registro intacto. |
| `not_executed` | El servicio confirmó que no hubo escritura. Actualiza los datos antes de proponer un cambio. |
| `outcome_unknown` | [Verifica el comprobante original](../guides/recovery.md#verify-the-receipt) antes de reintentar. |

| Propiedad | Tipo | Cuándo está disponible |
| --- | --- | --- |
| `status` | string | Siempre. Consulta los seis estados anteriores. |
| `threadId` | string | Cuando se devuelve un ID de hilo para el almacenamiento. |
| `output` | Texto o respuesta tipada | `completed` proporciona la respuesta. `executed`, `rejected` y `not_executed` proporcionan el texto del comprobante. |
| `actionId` | string | Oferta pendiente o comprobante. |
| `toolId` | string | Solo en ofertas pendientes. Identifica la definición de la acción. |
| `summary` | string | Solo en ofertas pendientes. |
| `changes` | Objeto | Solo en ofertas pendientes. |
| `warnings` | Lista de cadenas | Opcional en ofertas pendientes. |
| `expiresAt` | Entero | Solo en ofertas pendientes. Tiempo Unix en milisegundos. |

Captura `AgentError` de `@agent-inside/core` y revisa `reason` y `limitReason`. Las excepciones de la aplicación se propagan por separado. [Elige cómo recuperar la operación](../guides/recovery.md#stopped-turns) antes de reintentar una escritura.

<a id="thread"></a>

## Preguntas de seguimiento

Pasa `storage` para guardar la conversación, incluidos los turnos de solo lectura. Omite `threadId` al iniciar una conversación. Para continuarla, pasa el UUID devuelto en `threadId`. En cada llamada, limita el almacenamiento al usuario autenticado y al recurso. Compartir un agente solo es seguro si sus herramientas y su contexto respetan ese mismo ámbito.

```ts
const first = await agent.run('Which times are available for four tonight?', { storage })
if (first.threadId) {
  const next = await agent.run('What about six?', { threadId: first.threadId, storage })
  console.log(next.output)
}
```

Para un único turno de solo lectura, omite `storage`. Si tu aplicación ya gestiona el historial, pasa pares de preguntas y respuestas como `prior`. Solo sirven de contexto para el primer turno. Con almacenamiento, el SDK guarda la nueva pregunta y su respuesta sin copiar esos pares al hilo. Una pregunta de seguimiento con `threadId` lee su propio historial y no admite `prior`.

## Aprobación y recuperación

Si compones herramientas en tiempo de ejecución y el registro puede incluir acciones, establece `version` y pasa almacenamiento delimitado. El mismo agente puede aceptar decisiones y recuperar ofertas. Un proceso sin acciones rechaza ambas operaciones antes de abrir el almacenamiento.

Usa el [agente configurado con la acción de reserva](approval.md#request-approval-from-chat). Tu aplicación proporciona el `context` del cliente autenticado y el `storage` delimitado.

```ts
const initial = await agent.run('Change my booking to four.', { context, storage })
```

Si `initial.status` es `pending`, la aplicación necesita una decisión. Muestra el objeto del cambio, los cambios, las advertencias y la caducidad, y guarda los ID de hilo y acción para la recuperación. Espera a que el cliente elija **Aprobar** o **Rechazar**. Cerrar el diálogo deja la oferta pendiente.

Tras la elección del cliente, [envía la decisión](approval.md#confirm-or-decline) con acceso actualizado a la misma reserva. Usa `agent.run({ actionId, action, context, storage })`. Si cambian las condiciones, muestra la nueva oferta y espera otra decisión. Solo `executed` confirma la escritura.

Usa `agent.run(question, { threadId, context, storage })` para continuar la conversación y `agent.restore(threadId, { context, storage })` para recuperarla.

La recuperación solo usa el ID del hilo, `context` y `storage`. Devuelve la oferta actual, el comprobante, un resultado desconocido o `null` si no hay operación.

Si el resultado es incierto, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

Usa un único [endpoint HTTP](../guides/http.md) para el chat, la aprobación y la recuperación. Las decisiones y la recuperación no llaman al modelo.

`return agent.handle(request, { context, storage })` recibe una `request` de Fetch y devuelve una `Promise<Response>`.

Las opciones del anfitrión son `context`, `storage`, `instructions`, `ephemeral`, `tokenBudget`, `preview` y `approvalTimeoutMs`, con los [mismos valores predeterminados que para una pregunta](#async-run).

[Referencia de TypeScript](../reference/@agent-inside.core.md#createagent) · [Contexto e historial](../guides/context.md) · [Archivos y respuestas tipadas](inputs.md)
