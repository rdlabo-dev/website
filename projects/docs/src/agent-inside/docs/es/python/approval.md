---
title: "Python Vista previa y aprobación"
sourceRevision: 10596c57388832de13da9a68587839f12a11d7195b30064df6e743594c96e103
---

Usa un hilo para que el SDK espere la aprobación y vuelva a comprobar la oferta. Un formulario puede llamar a la misma acción que registras para el chat y MCP.

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview=False` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata.

[Ejecuta el ejemplo completo de reserva](../../examples/python/booking.py) con `python booking.py` después de la [configuración inicial](README.md). Escribe `Approve` o `Reject` para ver el número de escrituras. El ejemplo conserva en memoria la reserva de un cliente durante una sola sesión secuencial.

## Definir una acción

Devuelve estos campos desde la vista previa. La oferta serializada no debe superar los 16 KiB.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `revision` | string | Sí | — | Versión privada no vacía que cubre todas las condiciones importantes. Vuelve a verificarla al confirmar la escritura. |
| `summary` | string | Sí | — | Descripción del cambio propuesto que no esté en blanco. |
| `changes` | Objeto | Sí | — | Campos públicos no vacíos que muestran los efectos. |
| `warnings` | Lista de cadenas | No | Ninguno | Muestra cada advertencia antes de pedir una decisión. |

En `booking.py`, aplica el decorador `@tool` del SDK a tu función. Esta reserva admite de uno a cuatro comensales. Aquí `context` es el servicio de reservas autenticado. `context.quote(4)` calcula el cambio sin guardarlo. Mantén `revision` en privado y muestra al cliente el resumen y los cambios.

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```python
from typing import Annotated, Literal, TypedDict
from pydantic import Field
from agent_inside import tool

type Guests = Annotated[int, Field(ge=1, le=4)]

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: Guests, *, context):
    return context.quote(guests)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=preview)
def update_booking(guests: Guests, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)
```

En este ejemplo defines `update_booking`. El SDK añade `update_booking.restore()` para leer una oferta o un comprobante guardado. El ID de herramienta `booking.update` permanece fijo. Conserva los nombres de registro al reabrir hilos guardados. Cada oferta del hilo recibe su propio `action_id` y lleva la `revision` aprobada.

Si `revision` o `action_id` carece de valor predeterminado, `preview=False` genera `TypeError` antes de la ejecución.
Para las acciones de agentes y MCP, declara `context`, `revision` y `action_id` como parámetros que solo se pasan por nombre. Asigna cualquier campo de negocio llamado `action_id` a un argumento de herramienta con otro nombre.

Al confirmar la escritura, `context.change` debe comprobar el acceso, el número de comensales y la revisión aprobada, y guardar como máximo una vez por ID de acción, todo en una operación atómica.

## Almacenamiento de hilos

| Llamada | Retorno | Responsabilidad |
| --- | --- | --- |
| `storage(thread_id)` | Gestor de contexto asíncrono | Entrega una fila bajo un bloqueo exclusivo del hilo compartido entre los procesos de trabajo. |
| `await row.load()` | Diccionario o `None` | Lee la instantánea decodificada o indica que el hilo es nuevo. |
| `await row.save(snapshot)` | `None` | Confirma la instantánea antes de devolver el control. |

Usa almacenamiento persistente para la aprobación. Aquí `db` es el adaptador de base de datos de tu aplicación, ya limitado al propietario autenticado y a la reserva. Estos métodos de ejemplo guardan instantáneas como texto JSON.

```python
import json
from contextlib import asynccontextmanager
from database import db

@asynccontextmanager
async def storage(thread_id):
    class Row:
        async def load(self):
            data = await db.read_snapshot(thread_id)
            return None if data is None else json.loads(data)

        async def save(self, snapshot):
            await db.commit_snapshot(thread_id, json.dumps(snapshot))

    async with db.thread_lock(thread_id):
        yield Row()
```

Confirma la reserva de ejecución antes de ejecutar la acción. Una sola transacción durante todo el bloqueo retrasaría esa confirmación.

Establece `version` para identificar el contrato almacenado. Cambia su valor cuando cambie el significado de las operaciones guardadas.

## Llamar a una acción como función

Pasa los valores JSON sin procesar con los nombres de parámetros de Python. Para un modelo Pydantic anidado, pasa el diccionario original para que cada vista previa valide la misma entrada una sola vez. Usa cadenas únicas como alias de validación. El envoltorio reserva `action`, `action_id`, `storage`, `version`, `preview` y `approval_timeout_ms` para las opciones del anfitrión. También rechaza los parámetros antiguos `approve`, `reject`, `hash` y `expected_version`. Si un nombre coincide en el protocolo, usa un alias de campo. Devuelve la decisión a la misma función con contexto autenticado actualizado y almacenamiento limitado al mismo cliente.

```python
from booking import update_booking

result = await update_booking(4, context=context, storage=storage)
```

El siguiente paso corresponde a tu aplicación. El módulo local `booking_ui` muestra la oferta y espera la decisión del cliente. Devuelve `True` para **Aprobar**, `False` para **Rechazar** o `None` si el cliente cierra el diálogo. Conserva los [ID de hilo y acción](../guides/recovery.md) en la sesión autorizada. Este ejemplo usa una sola sesión. Entre solicitudes, reconstruye `context` y `storage` para cada decisión.

```python
from booking_ui import confirm_booking_change

while result.status == "pending":
    approved = await confirm_booking_change(result)
    if not isinstance(approved, bool):
        break
    result = await update_booking(
        action_id=result.action_id, action="approve" if approved else "reject",
        context=context, storage=storage,
    )
```

Si cambia el precio, muestra las condiciones nuevas y pide otra decisión. La función usa su ID de herramienta como versión predeterminada del contrato. Si estableces `version`, pasa el mismo valor al revisar, al decidir y al llamar a `update_booking.restore`.

## Solicitar aprobación desde un formulario

Usa la [acción de reserva](#define-an-action) con el número de comensales del formulario (`guests`). Al pulsar **Revisar**, pasa solo los campos de negocio editados. Crea las opciones de decisión en el anfitrión autenticado tras una elección explícita. Nunca reenvíes el cuerpo de la solicitud ni la salida del modelo como opciones. El ID de acción identifica una oferta y no concede permisos.

```python
offer = await update_booking(guests, context=context, storage=storage)
if not offer.thread_id:
    raise ValueError("Missing thread")
```

Guarda el ID del hilo y el ID de acción mostrado en la sesión autorizada. Para las decisiones, usa la [función anterior](#call-an-action-as-a-function). El manejador de chat integrado acepta solicitudes de chat. Un formulario puede usar su propia ruta sin modelo.

### Establecer el plazo de aprobación

Por defecto, las ofertas caducan a los **15 minutos**. Para un plazo de cinco minutos, pasa `approval_timeout_ms=5 * 60 * 1000`
junto con `context` en `update_booking`, `agent.run` o las opciones de `handle` del anfitrión. Usa un número entero positivo de milisegundos.
Fija el plazo en la propuesta. La decisión no puede modificarlo.
El plazo comienza al emitir la oferta. Recuperarla mantiene la fecha límite. Si cambian las condiciones, la nueva oferta tiene
la misma duración y requiere una nueva decisión. La siguiente ejecución usa el plazo predeterminado salvo que vuelvas a configurarlo.

### Editar una oferta

Cuando el cliente cambie la cantidad, lee `edited_guests` del formulario. Rechaza el ID de acción mostrado antes de proponer la nueva cantidad. Un mensaje de chat por sí solo deja la oferta pendiente. Usa contexto actualizado en cada operación. El SDK captura los argumentos editados al empezar el procesamiento. Espera a que termine la corrutina o programa su ejecución antes de hacer más cambios.

```python
if offer.status == "pending":
    discarded = await update_booking(action_id=offer.action_id, action="reject", context=context, storage=storage)
    if discarded.status != "rejected":
        raise RuntimeError("Restore the original thread")
    offer = await update_booking(edited_guests, context=context, storage=storage)
    if not offer.thread_id:
        raise ValueError("Missing thread")
```

Si falla el rechazo o no queda claro el resultado, detente y restaura el hilo original. Tras una propuesta nueva, sustituye el ID de hilo guardado en la sesión autorizada y muestra la oferta nueva. [Envía la nueva decisión a la misma función](#call-an-action-as-a-function).

<a id="from-a-question-to-a-confirmed-change"></a>

## Solicitar aprobación desde el chat

Para «¿Cuánto costaría para cuatro?», registra una [consulta de precio](../../test/booking.py) junto con la acción. El modelo puede solicitar el precio sin crear una oferta. Solo quien decide ve la vista previa para la aprobación.

Dentro de la función asíncrona, usa el cliente del modelo abierto y el contexto autorizado de la reserva.

```python
from agent_inside import Agent
from booking import update_booking

agent = Agent(model, tools=[update_booking], version="booking-v1")
initial = await agent.run("Change my booking to four.", context=context, storage=storage)
```

## Solicitar aprobación mediante MCP

[Recoge la decisión en el anfitrión autenticado](mcp.md#approve-a-change-in-the-host). Reutiliza las herramientas, el almacenamiento y la versión del contrato. Guarda los ID del hilo y de la acción antes de preguntar al cliente para que la aplicación pueda recuperar una oferta modificada o una respuesta perdida.

## Confirmar o rechazar

Continúa el [ejemplo de chat](#request-approval-from-chat) con su primer resultado, `initial`. Tu interfaz proporciona `confirm_booking_change`. Guarda el ID del hilo y el `action_id` mostrado para la [recuperación](../guides/recovery.md), muestra el objeto del cambio, los cambios, las advertencias y la caducidad y espera un sí o un no explícito. Devuelve `True` para aprobar o `False` para rechazar. Cualquier otro valor, incluido `None` cuando el cliente cierra el diálogo, deja la oferta pendiente.

Este ejemplo se ejecuta en una única sesión autenticada. Entre solicitudes, reconstruye el contexto del cliente y el almacenamiento delimitado para cada decisión.

```python
from booking_ui import confirm_booking_change

result = initial
while result.status == "pending":
    approved = await confirm_booking_change(result)
    if not isinstance(approved, bool):
        break
    result = await agent.run(
        action_id=result.action_id, action="approve" if approved else "reject",
        context=context, storage=storage,
    )
```

Si cambia el precio, la siguiente vista previa tendrá otro ID de acción. Nunca reutilices la decisión anterior. Solo `result.status == "executed"` confirma que se guardó el cambio.

## Recuperar una escritura de resultado incierto

Tras una desconexión, vuelve a verificar al cliente y la reserva y usa contexto actualizado. Usa `update_booking.restore` para formularios o `agent.restore` para el chat. Restaura el hilo guardado antes de plantearte un nuevo intento.

```python
pending = await agent.restore(saved_thread_id, context=context, storage=storage)
```

Si queda una vista previa pendiente, usa el mismo bucle de decisión con el resultado recuperado. Ante `outcome_unknown`, [verifica el comprobante original](../guides/recovery.md#verify-the-receipt) antes de ofrecer otro cambio.

## Separar el aviso de operación del chat

Si `result.status` es `executed`, muestra la confirmación en tu interfaz y vuelve a cargar la reserva desde tu servicio. Si falla la actualización, reintenta solo la lectura.

## Preparar un cambio en un formulario existente

Aquí `form` es el formulario de reserva de tu aplicación. El usuario puede editar un valor sugerido antes de solicitar una vista previa. Un modelo sin herramientas rellena el formulario, que llama directamente a la función con los valores editados.

Reutiliza el esquema de entrada solo si la validación conserva los valores editables. En caso contrario, usa un esquema de formulario sencillo y aplica la transformación una sola vez al proponer la acción.

```python
from agent_inside import Agent
from booking import update_booking

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update_booking.inputs
    )
    if isinstance(draft.output, update_booking.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form)
```

## Más información

[Almacenamiento y garantías de escritura](../guides/approval.md#what-the-host-guarantees) · [Recuperación](../guides/recovery.md)

[Cálculo de precios](../../test/booking.py) · [Almacenamiento en SQLite](../../test/worker.py) · [Aprobación por formulario](../../test/direct.py) · [Pruebas de reinicio](../../test/journey.py)
