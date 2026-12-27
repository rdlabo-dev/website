---
title: "Referencia de la API de aprobación (Python)"
sourceRevision: 3cfd00bde427cc46fb7b35dcc25794f49de44140d6e5eaa18e324d30bb47b412
---

## Campos de la vista previa

Devuelve estos campos en la vista previa. La propuesta serializada no debe superar los 16 KiB.

| Campo | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `revision` | string | Sí | — | Versión privada no vacía que cubre todas las condiciones importantes. Vuelve a verificarla al confirmar la escritura. |
| `summary` | string | Sí | — | Descripción del cambio propuesto que no esté en blanco. |
| `changes` | Objeto | Sí | — | Campos públicos no vacíos que muestran los efectos. |
| `warnings` | Lista de cadenas | No | Ninguno | Muestra cada advertencia antes de pedir una decisión. |

### Mostrar los cambios al usuario

`context.quote(4)` calcula el cambio sin guardarlo. Mantén `revision` en privado. Muestra al comensal el resumen, los cambios y las advertencias. Aquí `total` se expresa en dólares. Consulta [todos los campos de la vista previa](#preview-fields).

```json
{
  "revision": "B42:2:100:4:200",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

### Verificar las condiciones aprobadas al confirmar la escritura

Al definir `update_booking`, el SDK añade `update_booking.restore()` para leer una propuesta o un comprobante guardados. Mantén fijo el ID de herramienta `booking.update` y conserva los nombres de registro al reabrir hilos guardados. Cada propuesta de un hilo tiene un `action_id` único e incluye la `revision` aprobada.

Si `revision` o `action_id` carece de valor predeterminado, `preview=False` genera `TypeError` antes de la ejecución.
Para las acciones de agentes y MCP, declara tanto `revision` como `action_id` u omite los dos. Si usas estos parámetros o `context`, decláralos de modo que solo se puedan pasar por nombre. Asigna cualquier campo de negocio llamado `action_id` a un argumento de herramienta con otro nombre.

Al confirmar, `context.change` debe verificar el acceso, el número de comensales y la revisión aprobada y guardar como máximo una vez por ID de acción, todo en una operación atómica. Si la revisión cambia al confirmar y el servicio garantiza que no escribió nada, el manejador puede lanzar `VersionConflictError`. El SDK comunica `not_executed` al solicitante.

Usa la misma versión del contrato para la solicitud inicial, la decisión y la restauración. En llamadas directas se usa por defecto el ID de la herramienta.

## Opciones de decisión y recuperación

Pasa valores JSON sin procesar con los nombres de parámetros de Python. Para modelos Pydantic anidados, pasa el diccionario original para que cada vista previa valide la misma entrada una sola vez. Usa cadenas únicas como alias de validación. El envoltorio reserva `action`, `action_id`, `storage`, `version`, `preview` y `approval_timeout_ms` para el anfitrión. Usa un alias de campo si hay un conflicto con un nombre de transmisión.

Para funciones y formularios, usa las [opciones de llamada directa](python-tools.md#direct-call-options). Para chat, consulta los [argumentos de decisión](python-agent.md#approve-or-reject-a-proposal) y los [campos del resultado](python-agent.md#result). Para MCP, consulta la [aprobación del anfitrión](../examples/python-mcp.md#approve-changes-in-the-host).

## Configurar el plazo de aprobación

Las propuestas caducan a los 15 minutos por defecto. Para un plazo de cinco minutos, pasa `approval_timeout_ms=5 * 60 * 1000` junto con `context` a `update_booking`, `agent.run` o las opciones de `handle` del anfitrión. Indica un entero positivo en milisegundos.
Fija la duración al crear la propuesta. No puede cambiar al tomar la decisión.
El plazo comienza cuando el SDK emite la propuesta. Restaurarla conserva el vencimiento original. Si cambian las condiciones, la nueva propuesta recibe otro plazo de igual duración y requiere otra decisión. Las solicitudes nuevas usan la duración predeterminada salvo que vuelvas a especificarla.

## Editar un formulario

Empieza con el [manejador del formulario](../python/approval.md#request-approval-in-a-form).

[Sustituir una propuesta pendiente](../python/approval.md#let-users-edit-a-proposal)

### Crear una propuesta a partir de un formulario existente

Aquí `form` es el formulario de reserva de tu aplicación. El usuario puede editar un valor sugerido antes de solicitar una vista previa. Un modelo sin herramientas rellena el formulario, que llama directamente a la función con los valores editados.

Reutiliza el esquema de entrada solo si la validación no modifica los valores editables. En caso contrario, usa un esquema de formulario sencillo y transforma los valores una sola vez al crear la propuesta.

```python
from agent_inside import Agent
from booking import update_booking

async def fill_draft(model, form, storage):
    draft = await Agent(model).run(
        "Add two more guests", storage=storage, ephemeral={"guests": 2}, output=update_booking.inputs
    )
    if isinstance(draft.output, update_booking.inputs):
        form.fill(draft.output.model_dump())

await fill_draft(model, form, storage)
```

## Recursos relacionados

- [Garantías de almacenamiento y confirmación](../python/approval.md#save-changes-in-a-booking-service)
- [Recuperación](../python/approval.md#recover-when-no-response-arrives-after-approval)

- [Cálculo de precios](../../test/booking.py)
- [Almacenamiento SQLite](../../examples/storage/sqlite_store.py)
- [Aprobación de formularios](../../test/direct.py)
- [Pruebas de reinicio](../../test/journey.py)
