---
title: "Agente · Python"
sourceRevision: 8b3241ffdd1375c2d44557e6702cf7989efd95f4ed4400b31d3792ceb6519778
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

La respuesta debe incluir las 19:00 y las 20:00.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `model` | [Modelo de chat](models.md) | Sí | — | Genera una respuesta o propone llamadas. |
| `tools` | Secuencia de funciones decoradas | No | Vacía | Registra solo las operaciones necesarias para este agente. |
| `reviewer` | [Revisor](models.md#choose-a-separate-reviewer) | No | Modelo de chat | Revisa las llamadas propuestas. |
| `version` | string | Con acciones | Ninguno | Identifica el contrato guardado. |
| `logger` | [Registrador](../guides/context.md#observing-calls) | No | Ninguno | Registra diagnósticos. |

<a id="async-run"></a>

## async agent.run()

Pasa una pregunta y especifica las opciones mediante argumentos con nombre. Consulta [contexto e historial](../guides/context.md) para saber qué ve el modelo.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `question` | string | Al preguntar | — | Mensaje del usuario. |
| `context` | Definido por la aplicación | Si las herramientas lo necesitan | Ninguno | Proporciona permisos y servicios actuales. |
| `storage` | [Almacenamiento de hilos](approval.md#thread-storage) | Acciones o hilos guardados | Ninguno | Guarda los turnos para el solicitante actual. |
| `thread_id` | Cadena UUID | Al continuar | Hilo nuevo si hay almacenamiento | Continúa una conversación guardada. |
| `prior` | Pares de cadenas | No | Vacío | Aporta preguntas y respuestas para el primer turno. |
| `instructions` | string | No | Ninguno | Directrices de confianza de la aplicación para este turno. |
| `ephemeral` | Objeto JSON | No | Ninguno | Datos visibles para el modelo en este turno. |
| `files` | [Adjuntos](inputs.md#files) | No | Vacío | Envía los archivos en orden. |
| `output` | Tipo de Python | No | Texto | Solicita una [respuesta tipada](inputs.md#output). |
| `on_progress` | Función de retorno | No | Ninguno | Recibe `generate`, `review` o `read`. |
| `token_budget` | Entero | No | Sin presupuesto personalizado | Limita los tokens de generación y revisión. |
| `preview` | Boolean | No | `True` | Exige aprobación humana. Solo el anfitrión puede cambiarlo. |
| `approval_timeout_ms` | Entero | No | 900000 | Vigencia de cada oferta en milisegundos, siempre positiva. |

### Decisiones

Omite la pregunta. Pasa solo estos campos junto con el mismo `storage` delimitado y un `context` actualizado. Consulta [aprobación y recuperación](#approval-and-recovery).

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `action_id` | string | Sí | — | Usa el ID de la oferta mostrada. |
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
| `thread_id` | string | Cuando se devuelve un ID de hilo para el almacenamiento. |
| `output` | Texto o respuesta tipada | `completed` proporciona la respuesta. `executed`, `rejected` y `not_executed` proporcionan el texto del comprobante. |
| `action_id` | string | Oferta pendiente o comprobante. |
| `tool_id` | string | Solo en ofertas pendientes. Identifica la definición de la acción. |
| `summary` | string | Solo en ofertas pendientes. |
| `changes` | Objeto | Solo en ofertas pendientes. |
| `warnings` | Lista de cadenas | Opcional en ofertas pendientes. |
| `expires_at` | Entero | Solo en ofertas pendientes. Tiempo Unix en milisegundos. |

Captura `AgentError` de `agent_inside` y revisa `reason` y `limit_reason`. Las excepciones de la aplicación se propagan por separado. [Elige cómo recuperar la operación](../guides/recovery.md#stopped-turns) antes de reintentar una escritura.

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

Usa el [agente configurado con la acción de reserva](approval.md#request-approval-from-chat). Tu aplicación proporciona el `context` del cliente autenticado y el `storage` delimitado.

```python
initial = await agent.run("Change my booking to four.", context=context, storage=storage)
```

Si `initial.status` es `pending`, la aplicación necesita una decisión. Muestra el objeto del cambio, los cambios, las advertencias y la caducidad, y guarda los ID de hilo y acción para la recuperación. Espera a que el cliente elija **Aprobar** o **Rechazar**. Cerrar el diálogo deja la oferta pendiente.

Tras la elección del cliente, [envía la decisión](approval.md#confirm-or-decline) con acceso actualizado a la misma reserva. Usa `agent.run(action_id=action_id, action=action, context=context, storage=storage)`. Si cambian las condiciones, muestra la nueva oferta y espera otra decisión. Solo `executed` confirma la escritura.

Usa `agent.run(question, thread_id=thread_id, context=context, storage=storage)` para continuar la conversación y `await agent.restore(thread_id, context=context, storage=storage)` para recuperarla.

La recuperación solo usa el ID del hilo, `context` y `storage`. Devuelve la oferta actual, el comprobante, un resultado desconocido o `None` si no hay operación.

Si el resultado es incierto, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

Usa un único [endpoint HTTP](../guides/http.md) para el chat, la aprobación y la recuperación. Las decisiones y la recuperación no llaman al modelo.

`await agent.handle(scope, receive, send, context=context, storage=storage)` envía la respuesta y devuelve `None`.

| Argumento ASGI obligatorio | Tipo | Finalidad |
| --- | --- | --- |
| `scope` | Diccionario | Metadatos de la solicitud HTTP. |
| `receive` | Invocable asíncrono | Lee eventos de solicitud. |
| `send` | Invocable asíncrono | Envía eventos de respuesta. |

Las opciones del anfitrión son `context`, `storage`, `instructions`, `ephemeral`, `token_budget`, `preview` y `approval_timeout_ms`, con los [mismos valores predeterminados que para una pregunta](#async-run).

[Referencia de Python](../reference/python.md#agent) · [Contexto e historial](../guides/context.md) · [Archivos y respuestas tipadas](inputs.md)
