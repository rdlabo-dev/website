---
title: "Agente · TypeScript"
sourceRevision: 1f3b7c528042069d7a0abe9ccad2c741f157e1506cdb8204f205faa31d1a7946
---

Un agente usa un modelo para responder preguntas e invocar herramientas. Este ejemplo usa un [modelo configurado](models.md) y la [función tables de tu aplicación](README.md#read).

## run

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four?')
if (result.finishReason === 'completed') console.log(result.text)
```

Con herramientas de solo lectura, `run` no crea ningún hilo aunque haya almacenamiento. Pasa pares autorizados de pregunta y respuesta como `prior` para reutilizar el historial de la aplicación.

Para un agente con acciones proporciona almacenamiento y versión de contrato. Cada llamada a `agent.run` inicia un hilo, incluso para una pregunta. Un turno terminado no basta para confirmar una escritura. Comprueba `result.actionStatus`.

## thread

```ts
const thread = agent.thread()
await thread.run('A table for four?')
await thread.run('How about six?')
```

Un hilo conserva el historial en memoria por defecto. Con almacenamiento puedes volver a abrirlo mediante `agent.thread({ id })`. Limita el almacenamiento al propietario autenticado y al recurso y reconstruye el contexto en cada solicitud. El [almacenamiento compartido](../../examples/typescript/serverless-nestjs/README.md#continue-on-another-instance) permite a otra instancia reanudar el trabajo desde un punto guardado. Las llamadas al modelo en curso no pueden reanudarse a mitad de ejecución.

## Aprobación y recuperación

Para una acción pasa la decisión sobre la oferta mostrada a `await thread.resume({ actionId, approved })`. Si se pierde la respuesta usa `await thread.restore()` antes de reintentar. Un [agente sin modelo](drafts.md#draft-a-change-in-an-existing-form) puede proponer una acción por nombre y volver a abrir su hilo por ID.

## handle

`return agent.handle(request, { context })` atiende una solicitud Fetch. [HTTP](../guides/http.md) usa una sola ruta POST autenticada para chat, aprobación y recuperación.

[Referencia de TypeScript](../api/@agent-inside.core.md#createagent) · [Límites de conversación](../../BUILD.md#paging-and-conversation-limits)
