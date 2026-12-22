---
title: "Aprobación y recuperación"
sourceRevision: 141c66126dc550d712b9e6d04d1ea0dd2951fe37e6a3bb4217d5f371b9d5fd55
---

Tanto un [formulario editable](#draft-a-change-in-an-existing-form) como una [solicitud de chat](#from-a-question-to-a-confirmed-change) requieren [almacenamiento de ámbito limitado y un servicio que registre comprobantes](../concepts/approval.md#what-the-host-guarantees). Los siguientes ejemplos son fragmentos de controladores asíncronos. Tu aplicación proporciona el formulario, el contexto autenticado y el almacenamiento.

## Preparar un cambio en un formulario existente

Un agente de borradores rellena un formulario editable sin acceso a herramientas. Otro agente sin modelo propone los valores editados por el cliente para su aprobación. Reutiliza el esquema de entrada de la acción solo si la validación conserva esos valores. En caso contrario usa un esquema de formulario sencillo y aplica las transformaciones una vez al proponer el cambio.

```python
from agent_inside import Agent
from booking import booking_tools, update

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

Incluye `test` en la ruta de módulos. Llama a `await fill_draft(model, form)` para rellenar el formulario y a `offer = await review(form, context)` al pulsar **Revisar**. Vuelve a abrir el hilo devuelto para reanudar o restaurar la oferta. Muestra la vista previa completa y espera una decisión explícita.

[Ejecuta el ejemplo de formulario](../../test/direct.py) con `npm test`. Recupera la oferta editada y verifica que la aprobación guarde el cambio exactamente una vez.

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

## De una pregunta a un cambio confirmado

Usa `preview` solo para confirmar. Elige `preview_in_chat` cuando el modelo pueda ver una estimación de solo lectura. Ambas opciones devuelven un `revision` privado que el servicio comprueba al confirmar la transacción.

Muestra el presupuesto y pasa la respuesta real del cliente como `guest_message`. Guarda el ID del hilo en la sesión autorizada y reconstruye `context` al volver a abrirlo. La aplicación proporciona `model`, `storage` y la interfaz de confirmación.

Usa un gestor de contexto asíncrono que entregue una fila con `load` y `save`. Cada guardado debe confirmar la transacción antes de volver.

[Herramientas de reservas](../../test/booking.py) · [Host SQLite](../../test/worker.py). Ejecuta con `test` en la ruta de módulos de Python.

```python
from agent_inside import Agent
from booking import booking, booking_tools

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

Si se pierde la respuesta, [recupera el hilo original](../concepts/recovery.md) antes de reintentar. Si cambian las condiciones presenta la oferta nueva y espera otra decisión. Usa siempre el ID de acción mostrado con la oferta.

En acciones de Python, `action_id` es un argumento del host que solo se pasa por nombre, junto con `context` y `revision`. Da al campo de negocio independiente un nombre distinto en la herramienta y asígnalo a la función existente.

## Separar el aviso de operación del chat

Usa `finish_reason` para el turno y `action_status` para la escritura. [Comprueba el resultado](../concepts/recovery.md) antes de mostrar el éxito. Si falla la actualización del registro repite solo la lectura.

```python
if result.action_status == "completed":
    show_notice("Reservation updated.")
    render_booking(booking(context=context))
```

Consulta las [pruebas de reinicio](../../test/journey.py) para recuperar una respuesta perdida.
