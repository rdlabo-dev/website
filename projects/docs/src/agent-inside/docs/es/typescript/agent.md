---
title: "Agente · TypeScript"
sourceRevision: a038f392327cee1c906ab9d78a65e2ce5d35f3a4a686b0c8873745621d9d7401
---

Un agente permite al modelo invocar tus herramientas. Aquí el modelo obtiene el número de comensales de la pregunta y `tables` aporta los horarios disponibles.

## createAgent()

Define `OPENAI_API_KEY` en el servidor. Ejecutar este ejemplo genera solicitudes que conllevan un coste.

```sh
npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4 zod@^4.5.4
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
if (result.finishReason === 'completed') console.log(result.text)
```

Guarda el ejemplo como `chat.mjs` y ejecuta `node chat.mjs` en Node.js 24. La respuesta debería incluir las 19:00 y las 20:00.

| Opción | Cuándo usarla |
| --- | --- |
| `model` | Usa un modelo que invoque herramientas. Omítelo para propuestas de formulario y recuperación. |
| `tools` | Un objeto con herramientas identificadas por nombre. Proporciona solo las operaciones que necesita este agente. |
| `reviewer` | El modelo de chat revisa las llamadas por defecto. [Elegir otro modelo](models.md#choose-a-separate-reviewer). |
| `storage` | Reabrir conversaciones entre solicitudes. Las acciones requieren almacenamiento persistente. |
| `version` | Identificar el contrato guardado. Obligatorio para acciones. |

<a id="async-run"></a>

## async agent.run()

Ejecuta un turno. Comprueba `result.finishReason` antes de usar la respuesta.

| Valor | Qué hacer |
| --- | --- |
| `completed` | Lee `text` o el valor tipado `output`. Para escrituras comprueba `result.actionStatus`. |
| `interrupted` | Muestra la vista previa y espera la decisión. |
| `outcome_unknown` o `thread_conflict` | Comprueba el estado guardado antes de reintentar. |
| `limit`, `max_steps` o `error` | Gestiona la interrupción sin suponer que la tarea se completó. |

Una acción rechazada también puede finalizar un turno correctamente. Solo si `actionStatus` es igual a `completed` se confirma una escritura completada.

<a id="thread"></a>

## agent.thread()

`agent.thread()` inicia una conversación. Un agente sin modelo solo puede reabrir una conversación guardada.

### async thread.run()

Usa el mismo hilo para las preguntas de seguimiento.

```ts
const thread = agent.thread()
await thread.run('Which times are available for four tonight?')
const followUp = await thread.run('What about six?')
```

La primera respuesta debería incluir las 19:00 y las 20:00. Para seis solo sirven las 20:00.

### ¿Cuándo se guarda un hilo?

| Llamada | Duración |
| --- | --- |
| `agent.run` solo con lecturas | No hay hilo, ni siquiera con almacenamiento. Pasa pares de preguntas y respuestas como `prior` para el historial de la aplicación. Pasar `prior` a `thread.run` devuelve `thread_conflict`. |
| `thread.run` | En memoria por defecto. Configura almacenamiento para reabrir la conversación más tarde. |
| `agent.run` con acciones disponibles | Se crea un hilo por llamada, incluso para una pregunta. |

Vuelve a abrir el hilo con `agent.thread({ id })`. Limita el almacenamiento al titular autenticado y al recurso. Reconstruye las herramientas autorizadas y el contexto en cada solicitud. No se puede reanudar una llamada al modelo en el punto de interrupción.

## Aprobación y recuperación

Solo los hilos con [acciones](approval.md#define-an-action) admiten estos métodos. Aquí `context` identifica la reserva autorizada.

### async thread.resume()

Envía la decisión del usuario con el ID de acción de la oferta que vio.

```ts
const result = await thread.resume({ actionId, approved }, { context })
```

### async thread.restore()

Si se pierde la respuesta, revisa el último estado guardado antes de volver a intentar el cambio.

```ts
const result = await thread.restore({ context })
```

Si el resultado es incierto, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context })` atiende una solicitud Fetch. Usa un único [endpoint HTTP](../guides/http.md) para el chat, la aprobación y la recuperación. Sin modelo, el endpoint puede reanudar o restaurar acciones guardadas. Las preguntas devuelven `thread_conflict` (HTTP 409 para JSON).

[Referencia de TypeScript](../reference/@agent-inside.core.md#createagent) · [Contexto e historial](../guides/context.md) · [Archivos y respuestas tipadas](inputs.md)
