---
title: "Agente · TypeScript"
sourceRevision: ce339656d442783dde84ace43efa13cc62dac92999500fae147570ae92fd47bc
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

Guarda el ejemplo como `chat.mjs` y ejecuta `node chat.mjs` en Node.js 24. La respuesta debería incluir las 19:00 y las 20:00.

| Opción | Cuándo usarla |
| --- | --- |
| `model` | Obligatorio para el chat. Los formularios llaman a la acción directamente. |
| `tools` | Un objeto con herramientas identificadas por nombre. Proporciona solo las operaciones que necesita este agente. |
| `reviewer` | El modelo de chat revisa las llamadas por defecto. [Elegir otro modelo](models.md#choose-a-separate-reviewer). |
| `version` | Identificar el contrato guardado. Obligatorio para acciones. |

<a id="async-run"></a>

## async agent.run()

Consulta `result.status` para decidir el siguiente paso de la aplicación.

| Estado | Qué hacer |
| --- | --- |
| `completed` | Lee `result.output` para obtener la respuesta de texto o con tipo. |
| `pending` | Muestra la oferta y pide una decisión, también si cambian las condiciones. |
| `executed` | Muestra la confirmación pública de `output` y recarga el registro. |
| `rejected` | La persona rechazó la oferta. Deja el registro intacto. |
| `not_executed` | El servicio confirmó que no hubo escritura. Actualiza los datos antes de proponer un cambio. |
| `outcome_unknown` | [Verifica el comprobante original](../guides/recovery.md#verify-the-receipt) antes de reintentar. |

Usa `try/catch` en las llamadas que puedan fallar. Un conflicto de hilo, el agotamiento del presupuesto, alcanzar el límite de pasos o una respuesta final no válida generan una excepción estándar `Error`. Consulta el [registro del turno](../guides/context.md#observing-calls) para ver los detalles. Las excepciones de la aplicación se propagan. Si se pierde una respuesta, restaura el hilo antes de intentar otra escritura.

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

Para las [acciones](approval.md#define-an-action), pasa contexto autorizado y almacenamiento en cada solicitud. Muestra la vista previa completa y envía la decisión explícita con el ID que vio la persona. Si se pierde una respuesta, lee el último estado guardado con `agent.restore`.

```ts
const result = await agent.run(message, { context, storage })
if (result.status === 'pending') {
  const approved = await confirmInApp(result)
  const decision = approved ? { approve: result.actionId } : { reject: result.actionId }
  return agent.run({ ...decision, context, storage })
}
```

Usa `agent.run(question, { threadId, context, storage })` para continuar la conversación y `agent.restore(threadId, { context, storage })` para recuperarla.

Si el resultado es incierto, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context, storage })` atiende una solicitud Fetch. Usa un único [endpoint HTTP](../guides/http.md) para el chat, la aprobación y la recuperación. Las decisiones y la recuperación no llaman al modelo.

[Referencia de TypeScript](../reference/@agent-inside.core.md#createagent) · [Contexto e historial](../guides/context.md) · [Archivos y respuestas tipadas](inputs.md)
