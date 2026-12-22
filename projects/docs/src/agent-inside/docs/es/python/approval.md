---
title: "Python Vista previa y aprobación"
sourceRevision: cce93ab07bc0e7ed1edd01041dc59f7a5a1fbdd12f37beb3069526e74cfa7109
---

Usa un hilo para que el SDK espere la aprobación y vuelva a comprobar la oferta. El chat, MCP y los formularios que usan `agent.run(proposal)` admiten este flujo.

La llamada directa a una acción ejecuta el manejador de inmediato por defecto. Con [`preview=True`](#preview-and-save-on-one-endpoint), si el hash coincide, se ejecuta sin otro presupuesto. Tu aplicación gestiona la confirmación y la recuperación.

Para usar [los identificadores de acción y las vistas previas en llamadas directas](migration.md#changes-since-0.3.0), [compila el SDK desde el código fuente](../../CONTRIBUTING.md#build-and-check) con `npm run setup`.

## Definir una acción

Esta reserva admite de uno a cuatro comensales. Aquí `context` es tu servicio de reservas con autenticación. `quote(4)` calcula el cambio sin guardarlo. Mantén `revision` en privado y muestra al cliente el resumen y los cambios.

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

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: Guests, *, context, revision=None, action_id=None) -> Receipt:
    """Change the number of guests on my booking"""
    if revision is None and action_id is None:
        approval = context.approval
        revision, action_id = approval.revision, approval.action_id
    if not revision or not action_id:
        raise ValueError("Missing approval")
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

El ID de herramienta `booking.update` permanece fijo. Cada oferta del hilo recibe su propio `action_id` e incluye la `revision` aprobada. Para guardar directamente, carga ambos valores del registro de aprobación de tu aplicación para ese cliente, esa reserva y esa entrada.

Mantén `context`, `revision` y `action_id` como argumentos que solo se pasan por nombre. Asigna cualquier campo de negocio llamado `action_id` a un argumento de herramienta con otro nombre.

Al confirmar la escritura, `change` debe comprobar el acceso, el número de comensales y la revisión aprobada y guardar como máximo una vez por ID de acción, todo de forma atómica. Durante la recuperación, `receipt` devuelve el comprobante correspondiente, `not_executed` si la escritura ya no puede llegar a confirmarse o `unknown` si el resultado es incierto.

## Almacenamiento de hilos

Las acciones de los agentes y de MCP requieren almacenamiento persistente de hilos. Las [llamadas directas](#preview-and-save-on-one-endpoint) no lo necesitan. Aquí `db` es el adaptador de base de datos de tu aplicación, ya limitado al titular autenticado y a la reserva. Estos métodos de ejemplo guardan las instantáneas como texto JSON.

```python
import json
from contextlib import asynccontextmanager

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

El SDK pasa un objeto de instantánea a `save`. Devuelve desde `load` el objeto decodificado o `None` para un hilo nuevo. Mantén un bloqueo exclusivo por hilo que abarque todos los procesos de trabajo. Cada escritura debe confirmarse antes de devolver el control, incluido el registro del derecho a ejecutar la operación antes de que se inicie la acción. Una única transacción que abarcara todo el bloqueo retrasaría esa confirmación.

## De una pregunta a un cambio confirmado

Establece `version` para identificar el contrato almacenado. Cambia su valor cuando cambie el significado de las operaciones guardadas.

El modelo puede pedir un presupuesto mediante `preview_in_chat`. Usa `preview` si solo debe ver la oferta quien confirma el cambio.

Dentro de tu función asíncrona, usa el cliente del modelo abierto y el contexto autorizado de la reserva. Muestra el presupuesto y espera el siguiente mensaje. La reserva sigue siendo para dos.

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What would four guests cost?", context=context)
```

Solo cuando el cliente pida un cambio, pasa su mensaje al mismo hilo. `confirm_in_app` es tu interfaz. Muestra siempre la vista previa completa y espera un sí o un no explícito.

```python
result = await thread.run("Change my booking to four.", context=context)
while result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await thread.resume(action_id=result.action_id, approved=approved, context=context)
```

Si cambia el precio, la siguiente vista previa tendrá un ID de acción nuevo. Nunca reutilices la decisión anterior. Solo `result.action_status == "completed"` confirma que se ha guardado el cambio.

### Volver a abrir tras perder una respuesta

Guarda `thread.id` en la sesión autorizada antes de mostrar una oferta. Tras una desconexión, vuelve a verificar al cliente y la reserva y usa un contexto actualizado. Restaura el hilo guardado antes de plantearte un nuevo intento.

```python
reopened = agent.thread(id=saved_thread_id)
pending = await reopened.restore(context=context)
```

Si aún hay una vista previa pendiente, usa el mismo bucle de decisión con `reopened` y el resultado restaurado. En caso de `outcome_unknown`, [comprueba el comprobante original](../guides/recovery.md#verify-the-receipt) antes de ofrecer otro cambio.

## Preparar un cambio en un formulario existente

El usuario puede editar un valor sugerido antes de pedir una vista previa. Un modelo sin herramientas rellena el formulario. Otro agente sin modelo propone la acción editada.

Reutiliza el esquema de entrada solo si la validación conserva los valores editables. En caso contrario, usa un esquema de formulario sencillo y aplica la transformación una sola vez al proponer la acción.

```python
from agent_inside import Agent

async def fill_draft(model, form):
    draft = await Agent(model).run(
        "Add two guests", ephemeral={"guests": 2}, output=update.inputs
    )
    if draft.output is not None:
        form.fill(draft.output.model_dump())

# On Review, with the edited form values
actions = Agent(tools=booking_tools, storage=storage, version="booking-v1")

async def review(form, context):
    return await actions.run({"name": "update", "args": form.values()}, context=context)
```

Llama a `await fill_draft(model, form)` para rellenar el formulario y a `offer = await review(form, context)` al pulsar **Revisar**. Vuelve a abrir el hilo devuelto para reanudar o recuperar la oferta. Muestra la vista previa completa y espera una decisión explícita.

## Editar una oferta y actualizar la pantalla

Para descartar una oferta y revisar los cambios, rechaza primero el ID de acción mostrado. Un mensaje de chat por sí solo deja la oferta pendiente. Usa contexto actualizado en cada operación. El SDK captura los argumentos editados al empezar el procesamiento. Espera a que termine la corrutina o programa su ejecución antes de seguir editando.

```python
if offer.interrupt and offer.thread_id:
    thread = actions.thread(id=offer.thread_id)
    discarded = await thread.resume(action_id=offer.action_id, approved=False, context=context)
    if discarded.action_status == "declined":
        next_offer = await review(form, context)
        # Display the new preview and wait for a separate decision.
```

## Separar el aviso de operación del chat

Usa `finish_reason` para el turno y `action_status` para la escritura. Si falla la recarga del registro, repite solo la lectura.

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(context.current())
```

## Vista previa y guardado en un mismo endpoint

Este ejemplo define una herramienta independiente para las llamadas directas.

Para una reserva de uno a cuatro comensales, usa el mismo endpoint para mostrar el precio y guardar el cambio. Activa el modo de vista previa en el servidor. Acepta del cliente solo el número de comensales y el hash opcional. Tu aplicación proporciona la reserva autenticada.

```python
from typing import Annotated
from pydantic import Field
from agent_inside import tool

type Guests = Annotated[int, Field(ge=1, le=4)]

def quote(guests: Guests, *, context):
    return context.quote(guests)

@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=quote)
def update(guests: Guests, *, context) -> int:
    return context.save(guests)

async def submit(booking, guests, received_hash=None):
    return await update(guests, context=booking, preview=True, hash=received_hash)
```

### Vista previa

Devuelve desde `quote` un valor para `summary`, un valor privado para `revision` y un objeto `changes` no vacío. Las dos cadenas no pueden estar vacías ni contener solo espacios. El campo opcional `warnings` es un array de cadenas. La vista previa serializada debe caber en 16 KiB.

Llama a `await submit(booking, 4)`. Muestra el resumen, los cambios y las advertencias de `preview`. Conserva el valor de `hash` devuelto para la confirmación. La revisión se mantiene privada.

Para las vistas previas directas, usa valores compatibles con JSON tras la validación. Las acciones de agentes y MCP también admiten modelos tipados de Pydantic, que se reconstruyen a partir de la entrada guardada al reanudar la operación.

### Confirmación

Tras validar la entrada, el SDK calcula `hash` aplicando SHA-256 al array JSON `[toolId, normalizedInput]`. Usa el mismo SDK en ambas solicitudes.

| Decisión del cliente | Llamada al servidor | Resultado |
| --- | --- | --- |
| Confirmar cuatro comensales | `await submit(booking, 4, hash)` | Ejecutar `save` sin otro presupuesto y devolver el resultado validado. |
| Cambiar a tres comensales | `await submit(booking, 3, hash)` | Mostrar la nueva vista previa y volver a preguntar. |
| Cancelar | Sin llamada | La reserva no cambia. |

El modo de vista previa pasa JSON normalizado a ambos callbacks. Usa cadenas como claves y arrays explícitos cuando importe el orden. Distingue la salida de éxito de `{preview, hash}`.

### Conflictos de versión

Si la revisión cambió y no se escribió nada, devuelve `{"status":"version_conflict"}`. Quien llama recibe `{"status":"not_executed"}`. Obtén una nueva vista previa y vuelve a pedir confirmación.

Las llamadas directas no proporcionan una revisión ni un ID de acción gestionados por el SDK. Para poder recuperar la operación incluso tras un reinicio, usa la [aprobación en el hilo](#define-an-action).

## Más información

[Almacenamiento y garantías de escritura](../guides/approval.md#what-the-host-guarantees) · [Recuperación](../guides/recovery.md)

[Cálculo de precios](../../test/booking.py) · [Almacenamiento en SQLite](../../test/worker.py) · [Aprobación por formulario](../../test/direct.py) · [Pruebas de reinicio](../../test/journey.py)
