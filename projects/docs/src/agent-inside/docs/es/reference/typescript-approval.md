---
title: "Referencia de la API de aprobación (TypeScript)"
sourceRevision: 132cf4d03102274956bd09901ac85bfdaac96381a95c1ed235c95ebf24572adc
---

## Campos de la vista previa

Devuelve estos campos en la vista previa. La propuesta serializada no debe superar los 16 KiB.

| Campo | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `revision` | string | Sí | — | Versión privada no vacía que cubre todas las condiciones importantes. Vuelve a verificarla al confirmar la escritura. |
| `summary` | string | Sí | — | Descripción del cambio propuesto que no esté en blanco. |
| `changes` | Objeto | Sí | — | Campos públicos no vacíos que muestran los efectos. |
| `warnings` | Lista de cadenas | No | Ninguno | Muestra cada advertencia antes de pedir una decisión. |

El resultado público pendiente omite `revision`. Consulta el [ejemplo de resultado de vista previa](../typescript/approval.md#preview-the-change).

### Verificar las condiciones aprobadas al confirmar la escritura

Tras la aprobación, el SDK pasa `actionId` y `revision` a la función de devolución de llamada `execute`. Usa la misma versión del contrato para la solicitud inicial, la decisión y la restauración. En llamadas directas se usa por defecto el ID de la herramienta.

| Condición | Estado |
| --- | --- |
| Al recalcular la vista previa al aprobar, cambian las condiciones | `pending` con un nuevo `actionId` |
| El servicio detecta un conflicto justo antes de confirmar y lanza `VersionConflictError` sin escribir | `not_executed` |
| El servicio confirma el cambio aprobado | `executed` |
| El usuario rechaza la propuesta | `rejected` |
| No se puede verificar el resultado de la escritura | `outcome_unknown` |

## Propiedades de decisión y recuperación

Para funciones y formularios, usa las [opciones de llamada directa](typescript-tools.md#properties-for-direct-calls). Para chat, consulta los [argumentos de decisión](typescript-agent.md#approve-or-reject-a-proposal) y los [campos del resultado](typescript-agent.md#result). Para MCP, consulta la [aprobación del anfitrión](../examples/typescript-mcp.md#approve-changes-in-the-host).

Para el [diagnóstico](logging.md), pasa `logger` en cada llamada directa, incluidas la aprobación, el rechazo y `restore`. El SDK no lo guarda con la propuesta.

## Configurar el plazo de aprobación

Define `approvalTimeoutMs` en el segundo argumento cuando llames directamente a una herramienta como `updateBooking` o uses `agent.run()` o `agent.handle()`.

| Ajuste | Comportamiento |
| --- | --- |
| Tipo | Entero positivo |
| Unidad | Milisegundos |
| Valor predeterminado | `900000` (15 minutos) |
| Cuándo establecerlo | Al crear la propuesta. No se puede cambiar al decidir. |
| Inicio | Cuando el SDK emite la propuesta |
| Restauración | Conserva el vencimiento original |
| Nueva aprobación | Abre otro plazo de igual duración cuando el SDK emite una nueva propuesta |
| Nueva solicitud | Usa el valor predeterminado salvo que vuelvas a indicar la duración |

## Sugerir valores para formularios con un modelo

Para ayudar a rellenar un formulario de reserva, usa el esquema de entrada de `updateBooking` como tipo de respuesta sin registrar herramientas. En una reserva para dos, «Añade dos comensales más» genera `{ guests: 4 }`. Rellena el formulario con este valor. La reserva no cambia.

Usa tu modelo de chat y almacenamiento para `model` y `storage`, y el formulario de reserva de la aplicación para `form`. Si la validación transforma valores, define un esquema de formulario aparte y transforma la entrada una sola vez al crear la propuesta.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two more guests', {
  storage, ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') {
  form.fill(draft.output)
}
```

Una vez que el usuario revise y edite los campos, [crea una propuesta a partir de los valores del formulario](../typescript/approval.md#request-approval-in-a-form).

## Recursos relacionados

- [Garantías de almacenamiento y confirmación](../typescript/approval.md#save-changes-in-a-booking-service)
- [Recuperación](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [Cálculo de precios](../../test/booking.ts)
- [Almacenamiento SQLite](../../examples/storage/sqlite.ts)
- [Aprobación de formularios](../../test/direct.mjs)
- [Flujos de la aplicación](../../test/app-journeys.mjs)
