---
title: "Agente · Python"
sourceRevision: 93bdf91b27ccb26de1c9a982ee2ce567be98533655d0ed3e4e749a208cd89459
---

Un agente permite al modelo invocar tus herramientas. Aquí el modelo obtiene el número de comensales de la pregunta y `tables` aporta los horarios disponibles.

## Agent()

Define `OPENAI_API_KEY` en el servidor. Ejecutar este ejemplo genera solicitudes que conllevan un coste.

```sh
python -m pip install agent-inside openai
```

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside.providers import create_openai
from agent_inside import Agent, tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        result = await agent.run("Which times are available for four tonight?")
        if result.status == "completed":
            print(result.output)

asyncio.run(main())
```

Guarda el código como `chat.py` y ejecuta `python chat.py` con Python 3.12 o superior. La respuesta debería incluir las 19:00 y las 20:00.

| Opción | Cuándo usarla |
| --- | --- |
| `model` | Obligatorio para el chat. Los formularios llaman a la acción directamente. |
| `tools` | Lista de funciones decoradas. Proporciona solo las operaciones que necesita este agente. |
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

Usa `try/except` en las llamadas que puedan fallar. Un conflicto de hilo, el agotamiento del presupuesto, alcanzar el límite de pasos o una respuesta final no válida generan una excepción estándar `RuntimeError`. Consulta el [registro del turno](../guides/context.md#observing-calls) para ver los detalles. Las excepciones de la aplicación se propagan. Si se pierde una respuesta, restaura el hilo antes de intentar otra escritura.

<a id="thread"></a>

## Preguntas de seguimiento

Pasa `storage` para guardar la conversación, incluidos los turnos de solo lectura. Omite `thread_id` al iniciar una conversación. Para continuarla, pasa el UUID devuelto en `thread_id`. En cada llamada, limita el almacenamiento al usuario autenticado y al recurso. Compartir un agente solo es seguro si sus herramientas y su contexto respetan ese mismo ámbito.

```python
first = await agent.run("Which times are available for four tonight?", storage=storage)
if first.thread_id:
    next_turn = await agent.run("What about six?", thread_id=first.thread_id, storage=storage)
    print(next_turn.output)
```

Para un único turno de solo lectura, omite `storage`. Si tu aplicación ya gestiona el historial, pasa pares de preguntas y respuestas como `prior`. Solo sirven de contexto para el primer turno. Con almacenamiento, el SDK guarda la nueva pregunta y su respuesta sin copiar esos pares al hilo. Una pregunta de seguimiento con `thread_id` lee su propio historial y no admite `prior`.

## Aprobación y recuperación

Para las [acciones](approval.md#define-an-action), pasa contexto autorizado y almacenamiento en cada solicitud. Muestra la vista previa completa y envía la decisión explícita con el ID que vio la persona. Si se pierde una respuesta, lee el último estado guardado con `agent.restore`.

```python
result = await agent.run(message, context=context, storage=storage)
if result.status == "pending":
    approved = await confirm_in_app(result)
    return await agent.run(**{"approve" if approved else "reject": result.action_id}, context=context, storage=storage)
```

Usa `agent.run(question, thread_id=thread_id, context=context, storage=storage)` para continuar la conversación y `await agent.restore(thread_id, context=context, storage=storage)` para recuperarla.

Si el resultado es incierto, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context, storage=storage)` atiende una solicitud ASGI. Usa un único [endpoint HTTP](../guides/http.md) para el chat, la aprobación y la recuperación. Las decisiones y la recuperación no llaman al modelo.

[Referencia de Python](../reference/python.md#agent) · [Contexto e historial](../guides/context.md) · [Archivos y respuestas tipadas](inputs.md)
