---
title: "Agente · Python"
sourceRevision: 9af3eee2abfb423cb61120a8ebd9b3f35ed5aadae1b85e2a3f7367e932eb2379
---

Un agente permite al modelo invocar tus herramientas. Aquí el modelo obtiene el número de comensales de la pregunta y `tables` aporta los horarios disponibles.

## Agent()

Define `OPENAI_API_KEY` en el servidor. Ejecutar este ejemplo genera solicitudes que conllevan un coste.

```sh
python -m pip install agent-inside==0.3.0 openai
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
        if result.finish_reason == "completed":
            print(result.text)

asyncio.run(main())
```

Guarda el código como `chat.py` y ejecuta `python chat.py` con Python 3.12 o superior. La respuesta debería incluir las 19:00 y las 20:00.

| Opción | Cuándo usarla |
| --- | --- |
| `model` | Usa un modelo que invoque herramientas. Omítelo para propuestas de formulario y recuperación. |
| `tools` | Lista de funciones decoradas. Proporciona solo las operaciones que necesita este agente. |
| `reviewer` | El modelo de chat revisa las llamadas por defecto. [Elegir otro modelo](models.md#choose-a-separate-reviewer). |
| `storage` | Reabrir conversaciones entre solicitudes. Las acciones requieren almacenamiento persistente. |
| `version` | Identificar el contrato guardado. Obligatorio para acciones. |

<a id="async-run"></a>

## async agent.run()

Ejecuta un turno. Comprueba `result.finish_reason` antes de usar la respuesta.

| Valor | Qué hacer |
| --- | --- |
| `completed` | Lee `text` o el valor tipado `output`. Para escrituras comprueba `result.action_status`. |
| `interrupted` | Muestra la vista previa y espera la decisión. |
| `outcome_unknown` o `thread_conflict` | Comprueba el estado guardado antes de reintentar. |
| `limit`, `max_steps` o `error` | Gestiona la interrupción sin suponer que la tarea se completó. |

Una acción rechazada también puede finalizar un turno correctamente. Solo si `action_status` es igual a `completed` se confirma una escritura completada.

<a id="thread"></a>

## agent.thread()

`agent.thread()` inicia una conversación. Un agente sin modelo solo puede reabrir una conversación guardada.

### async thread.run()

Usa el mismo hilo para preguntas posteriores. Ejecuta esto en el bloque `async with` mientras el cliente esté abierto.

```python
thread = agent.thread()
await thread.run("Which times are available for four tonight?")
follow_up = await thread.run("What about six?")
```

La primera respuesta debería incluir las 19:00 y las 20:00. Para seis solo sirven las 20:00.

### ¿Cuándo se guarda un hilo?

| Llamada | Duración |
| --- | --- |
| `agent.run` solo con lecturas | No hay hilo, ni siquiera con almacenamiento. Pasa pares de preguntas y respuestas como `prior` para el historial de la aplicación. Pasar `prior` a `thread.run` devuelve `thread_conflict`. |
| `thread.run` | En memoria por defecto. Configura almacenamiento para reabrir la conversación más tarde. |
| `agent.run` con acciones disponibles | Se crea un hilo por llamada, incluso para una pregunta. |

Vuelve a abrir el hilo con `agent.thread(id=id)`. Limita el almacenamiento al titular autenticado y al recurso. Reconstruye las herramientas autorizadas y el contexto en cada solicitud. No se puede reanudar una llamada al modelo en el punto de interrupción.

## Aprobación y recuperación

Solo los hilos con [acciones](approval.md#define-an-action) admiten estos métodos. Aquí `context` identifica la reserva autorizada.

### async thread.resume()

Envía la decisión del usuario con el ID de acción de la oferta que vio.

```python
result = await thread.resume(action_id=action_id, approved=approved, context=context)
```

### async thread.restore()

Si se pierde la respuesta, revisa el último estado guardado antes de volver a intentar el cambio.

```python
result = await thread.restore(context=context)
```

Si el resultado es incierto, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context)` atiende una solicitud ASGI. Usa un único [endpoint HTTP](../guides/http.md) para el chat, la aprobación y la recuperación. Sin modelo, el endpoint puede reanudar o restaurar acciones guardadas. Las preguntas devuelven `thread_conflict` (HTTP 409 para JSON).

[Referencia de Python](../reference/python.md#agent) · [Contexto e historial](../guides/context.md) · [Archivos y respuestas tipadas](inputs.md)
