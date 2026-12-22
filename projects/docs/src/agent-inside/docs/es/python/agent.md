---
title: "Agente · Python"
sourceRevision: 684559322b49f93e3c027e3d58f2dcb04d7952176a24e920bf6f5743782fab6a
---

Un agente usa un modelo para responder preguntas e invocar herramientas. Este ejemplo usa un [modelo configurado](models.md) y la [función tables de tu aplicación](README.md#read) en un controlador asíncrono.

## run

```python
from agent_inside import Agent

agent = Agent(model, tools=[tables])
result = await agent.run("Which times are available for four?")
if result.finish_reason == "completed":
    print(result.text)
```

Con herramientas de solo lectura, `run` no crea ningún hilo aunque haya almacenamiento. Pasa pares autorizados de pregunta y respuesta como `prior` para reutilizar el historial de la aplicación.

Para un agente con acciones proporciona almacenamiento y versión de contrato. Cada llamada a `agent.run` inicia un hilo, incluso para una pregunta. Un turno terminado no basta para confirmar una escritura. Comprueba `result.action_status`.

## thread

```python
thread = agent.thread()
await thread.run("A table for four?")
await thread.run("How about six?")
```

Un hilo conserva el historial en memoria por defecto. Con almacenamiento puedes volver a abrirlo mediante `agent.thread(id=id)`. Limita el almacenamiento al propietario autenticado y al recurso y reconstruye el contexto en cada solicitud. El [almacenamiento compartido](../../test/worker.py) permite a otra instancia reanudar el trabajo desde un punto guardado. Las llamadas al modelo en curso no pueden reanudarse a mitad de ejecución.

## Aprobación y recuperación

Para una acción pasa la decisión sobre la oferta mostrada a `await thread.resume(action_id=action_id, approved=approved)`. Si se pierde la respuesta usa `await thread.restore()` antes de reintentar. Un [agente sin modelo](drafts.md#draft-a-change-in-an-existing-form) puede proponer una acción por nombre y volver a abrir su hilo por ID.

## handle

`await agent.handle(scope, receive, send, context=context)` atiende una solicitud ASGI. [HTTP](../guides/http.md) usa una sola ruta POST autenticada para chat, aprobación y recuperación.

[Referencia de Python](../api/python.md#agent) · [Límites de conversación](../../BUILD.md#paging-and-conversation-limits)
