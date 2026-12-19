---
title: "Pausar y reanudar una acción"
sourceRevision: 258ef6cea1c365c7d3cf7424432fe51fe5445113d8d43e8a61575013ca38ac68
---

Un cliente quiere ampliar una reserva de dos a tres personas. Antes de guardarla, muestra cómo cambia el total de 11 500 ¥ a 15 500 ¥. Si el precio cambia durante la aprobación, vuelve a pedir confirmación. El servicio de reservas debe verificar los permisos del solicitante y la versión de la reserva en la misma transacción.

## Definir la acción

Marca las escrituras con `@tool(kind=ToolKind.ACTION)` y regístralas en `tools`. Tu aplicación garantiza persistencia e idempotencia. Para [acciones sin versión](api.md#agent), solo el literal `True` devuelto por `approve(name, args)` permite la ejecución.

Define `contract_version` para vincular cada acción del agente a la vista previa aprobada por el usuario. Así, `approve(pending)` recibe la vista previa completa. El diario debe conservarla con su revisión. Sin ellas, reanudar un registro pendiente o reclamado devuelve `thread_conflict`. Cada acción recibe `expected_version` del entorno solo por nombre. El modelo aporta únicamente argumentos de negocio.

Vincula `reservations` y `journal` al solicitante autenticado. En el controlador asíncrono usa el mismo `operation_id` para la escritura y el diario.

```python
from agent_inside import Agent, ToolKind, tool

async def change_booking(model, question, reservations, operation_id, journal, approve):
    @tool(kind=ToolKind.ACTION)
    async def update_reservation(reservation_id: str, guests: int, *, expected_version: str):
        return await reservations.update_if_current(
            reservation_id, guests, expected_version, operation_id
        )

    agent = Agent(model, tools=[update_reservation], contract_version="1", approve=approve)
    return await agent.run(question, operation=operation_id, journal=journal)
```

## Reanudar la operación

Para una conversación guardada usa [thread.resume](conversations.md#resume-an-action). Con un `agent.run` independiente repite la misma pregunta, ID y diario. Si proporcionas un presupuesto, asigna una cadena `scope` estable y no vacía que identifique la cuenta y la política de facturación. Cambiar, quitar o añadir un ámbito impide aprobar y conciliar una operación existente.

- Si la acción declara una [vista previa](tools.md#preview-a-change), ambas vías usan esa función. En caso contrario, `journal.preview(name, args)` lee la versión actual, el resumen y los cambios realizados.
- `approve(pending)` verifica el consentimiento para esa registro en particular. Retorna `False` para posponer la acción. En caso de aprobación, devuelve el registro bajo `approved`, con los datos actuales de `authorized`, `valid` y `revision`. Si se modifica la vista previa, se requiere un nuevo consentimiento.
- `journal.pending(record)` guarda una solicitud aplazada o verifica que ya existe un registro pendiente idéntico. Devuelve el valor literal `True` si tiene éxito. Cualquier otro valor, incluido `None`, detiene la ejecución con `thread_conflict`. No sobrescribas una solicitud ya reclamada. Si cambia la vista previa, comprueba que el registro pendiente de la misma operación aún coincida con el que leíste y sustituye solo ese registro de forma atómica.
- `journal.claim(record)` vuelve a comprobar el permiso y la caducidad, reclama la operación de forma atómica y devuelve el registro adquirido en `claimed` con los mismos datos. Devuelve `False` si falla la adquisición.
- Reverifique la autorización antes de realizar la confirmación. Guarde el recibo junto con la actualización. Devuelva una cadena de texto si la operación tiene éxito; de lo contrario, devuelva `{"status": "version_conflict"}` si la actualización condicional falló. Inicie una nueva operación para resolver el conflicto. Si la respuesta se pierde, `journal.load()` debe devolver la información guardada, de modo que `journal.reconcile(call)` pueda buscar el recibo sin necesidad de realizar otra escritura.

El [ejemplo de recuperación](examples.md#inspect-a-recovery) muestra cómo conciliar una respuesta perdida. Consulta las [pruebas de reservas con SQLite](../../sdk/python/tests/test_agent.py) para las escrituras versionadas. El [diario sin versión](../../runtime/README.md#resume-a-pending-approval) usa otra función `claim` que devuelve `True` si tiene éxito.

## Cancelar antes de ejecutar

En una ruta autenticada de la aplicación, usa `await thread.discard(run_id, context=shop, operation=key, journal=journal)` para solicitudes con punto de control. El propietario de la conversación puede retirar esa solicitud pendiente concreta aunque pierda el permiso de ejecución o cambie el contrato de la acción. También puede hacerlo si se guardó el primer registro pero se perdió la confirmación. El hilo guarda una clave de comparación antes de escribir en el diario. Esta clave no autoriza la ejecución.

En una operación independiente de chat o MCP, el host controla la cancelación. Con presupuesto, pasa también el `budget` original a `discard`. Tanto `discard` como un `resume` negativo exigen que `journal.cancel(expected, replacement)` compare atómicamente todo el registro pendiente y guarde el reemplazo cancelado solo si coincide. Devuelve el literal `True` si se completa correctamente. Vuelve a comprobar la titularidad en esa transacción.

Si el hilo se detiene antes de crear una entrada en el diario, `discard` llama a `journal.cancel(None, replacement)`. En la misma transacción, verifica el propietario e inserta la cancelación solo si el identificador de operación sigue sin usarse. Cualquier registro pendiente o ya reclamado debe tener prioridad.

Si el diario guarda la cancelación pero falla el almacenamiento del hilo, vuelve a llamar a `discard` con los mismos identificadores. Si la cancelación coincide, el hilo puede terminar de borrar el punto de control sin volver a escribir en el diario.

Conserva el registro cancelado con el identificador original para que los reintentos devuelvan `cancelled`. No puedes cancelar así una decisión obsoleta ni una operación ya reclamada. Concilia estas operaciones antes de iniciar otra. Cerrar un flujo o rechazar una nueva comprobación de aprobación de MCP no cancela una operación de negocio existente.
