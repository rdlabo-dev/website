---
title: "Implementar la aprobación · Python"
sourceRevision: 9c649b7b10a19c6bd7d512fb58450538c4fc9fa0d5f643a979cdd1d4fba000be
---

Una acción puede empezar en el chat o en un formulario. En ambos casos se genera una oferta que el usuario puede revisar antes de que la aplicación guarde nada.

## Definir una acción

Aquí `context` es tu servicio de reservas con autenticación. `quote(4)` calcula el cambio sin guardarlo. Mantén `revision` en privado y muestra al cliente el resumen y los cambios.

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
from typing import Literal, TypedDict
from agent_inside import tool

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: int, *, context):
    return context.quote(guests)

def lookup(*, context, action_id):
    return context.receipt(action_id)

@tool(enabled=lambda booking: booking.can_change, preview_in_chat=preview, reconcile=lookup)
def update(guests: int, *, context, revision, action_id) -> Receipt:
    """Change the number of guests on my booking"""
    return context.change(guests, revision, action_id)

booking_tools = [update]
```

Al confirmar la escritura, `change` debe comprobar el acceso y la revisión aprobada y guardar como máximo una vez por ID de acción, todo de forma atómica. Durante la recuperación, `receipt` devuelve el comprobante correspondiente, `not_executed` si la escritura ya no puede llegar a confirmarse o `unknown` si el resultado es incierto.

## De una pregunta a un cambio confirmado

El modelo puede pedir un presupuesto mediante `preview_in_chat`. Usa `preview` si solo debe ver la oferta quien confirma el cambio. Usa almacenamiento persistente con un bloqueo exclusivo por hilo. Proporciona un gestor de contexto asíncrono que entregue una fila con `load` y `save`. Confirma cada escritura antes de devolver el control.

Muestra el presupuesto. Pasa el siguiente mensaje del cliente como `guest_message` y muestra la oferta resultante, si la hay, en la interfaz de confirmación. Guarda el ID del hilo en la sesión autorizada y obtén un contexto actualizado al volver a abrirlo.

```python
from agent_inside import Agent

agent = Agent(model, tools=booking_tools, storage=storage, version="booking-v1")
thread = agent.thread()
quote = await thread.run("What if I changed my booking to four?", context=context)
# Only on the guest’s next message, after displaying the quote
offer = await thread.run(guest_message, context=context)

reopened = agent.thread(id=thread.id)
result = await reopened.restore(context=context)

if result.interrupt:
    approved = await confirm_in_app(result.interrupt)
    result = await reopened.resume(action_id=result.action_id, approved=approved, context=context)
if result.action_status == "completed":
    context.receipt(result.action_id)
```

Vincula la decisión al ID de acción que aparece en pantalla. Si cambian las condiciones, muestra la nueva vista previa y espera otra decisión. Si se pierde la respuesta, restaura el hilo original antes de ofrecer un nuevo intento.

En acciones de Python, `action_id` es un argumento del host que solo se pasa por nombre, junto con `context` y `revision`. Da al campo de negocio independiente un nombre distinto en la herramienta y asígnalo a la función existente.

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

## Más información

[Almacenamiento y garantías de escritura](../concepts/approval.md#what-the-host-guarantees) · [Recuperación](../concepts/recovery.md)

[Cálculo de precios](../../test/booking.py) · [Almacenamiento en SQLite](../../test/worker.py) · [Aprobación por formulario](../../test/direct.py) · [Pruebas de reinicio](../../test/journey.py)
