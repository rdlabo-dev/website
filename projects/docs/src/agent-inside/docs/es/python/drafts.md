---
title: "Revisar, aprobar y recuperar cambios"
sourceRevision: 37cec7b7d1da604bf0c13593e5463ab33578e3c68cf1822a017158415aae8661
---

Empieza con un [formulario editable](#draft-a-change-in-an-existing-form) o una [solicitud de chat](#from-a-question-to-a-confirmed-change). Ambos requieren [almacenamiento de ámbito limitado y un servicio que guarde comprobantes](../concepts/approval.md#what-the-host-guarantees). Los ejemplos siguientes son fragmentos de controladores asíncronos. Tu aplicación aporta formulario, contexto autenticado y almacenamiento.

## Preparar un cambio en un formulario existente

Un cliente pide añadir dos plazas a una reserva para dos. Proporciona al modelo la cantidad visible y reutiliza el esquema de entrada de la acción para la respuesta. El agente de borradores no tiene herramientas. El controlador independiente del formulario no tiene modelo, así que guardar una edición no puede iniciar otra generación. Muestra el borrador validado para cuatro en el formulario. El cliente lo cambia a tres y elige **Revisar**.

Reutiliza un esquema de entrada solo si la validación conserva los valores editables. Si transforma la entrada, por ejemplo sumando el anfitrión a los invitados, usa un esquema de formulario simple aparte para el borrador. Aplica la transformación una sola vez al proponer la entrada editada.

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

Incluye `test` en la ruta de módulos. Llama a `await fill_draft(model, form)` para rellenar el formulario y a `offer = await review(form, context)` al pulsar **Revisar**. Ejecutar una acción por nombre inicia otro hilo. Ábrelo de nuevo con el ID devuelto para recuperar o reanudar la oferta. Muestra la vista previa para tres personas y el precio nuevo. Durante la aprobación no se ejecuta ningún modelo. Reanuda solo tras una decisión explícita sobre esa vista previa.

[Ejecuta el ejemplo de formulario](../../test/direct.py) con `./check.sh`. Recupera la oferta y verifica que la aprobación guarde tres comensales exactamente una vez.

## Editar una oferta y actualizar la pantalla

La aplicación puede mantener el formulario editable mientras carga el almacén. Una acción directa captura sus argumentos cuando el SDK empieza a procesar la llamada. Espera la llamada o programa la corrutina antes de continuar. Usa contexto autorizado actualizado en cada operación.

Si el usuario elige explícitamente descartar la oferta actual y editarla, recházala primero. Un nuevo mensaje de chat por sí solo es ambiguo. Mantén la oferta original pendiente hasta que el usuario decida.

En **Descartar y revisar cambios**, usa el ID de oferta original. Un hilo sin modelo admite `resume` y `restore`. Envía los valores editados mediante el agente solo tras rechazar la oferta correctamente.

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

Muestra primero el presupuesto. Pasa la respuesta real como `guest_message`. Nunca generes consentimiento en nombre del cliente. Guarda el ID del hilo en la sesión autorizada. Para volver a abrirlo tras reiniciar usa el ID guardado y un `context` actualizado. Tu aplicación aporta `model`, `storage` y la interfaz de confirmación.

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
