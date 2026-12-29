---
title: "Referencia de la API de herramientas (TypeScript)"
sourceRevision: e9d8b3f95bc52c52957f3a9a4c796d5a5f6634695d58340c40b4914907afb128
---

## Propiedades de `tool()`

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Finalidad |
| --- | --- | --- | --- | --- |
| `id` | string | Al definir `preview` | Ninguno | Identificador estable, único en el registro. |
| `description` | string | Sí | — | Explica cuándo llamar a la herramienta. |
| `enabled` | Booleano o función | MCP | [Depende del solicitante](#access-control-and-visibility) | Controla el acceso. La función recibe `context`. |
| `inputSchema` | Esquema de objeto | Sí | — | Valida los argumentos. |
| `outputSchema` | Esquema | Sí | — | Validar el resultado. |
| `preview` | Función | Para la aprobación | Sin aprobación | Calcula una [propuesta](../typescript/approval.md#ask-for-approval-before-running-a-tool) sin escribir. |
| `execute` | Función | Sí | — | Ejecuta la operación con argumentos validados. |

La función devuelta expone `id`, `description`, `enabled`, `inputSchema` y `outputSchema`. Consulta las [firmas de TypeScript](@agent-inside.core.md#tool).

## Control de acceso y visibilidad

| `enabled` | Lectura directa | Chat | MCP |
| --- | --- | --- | --- |
| Omitido | Permitida | Disponible | Falla el registro |
| `true` | Permitida | Disponible | Disponible |
| `false` | Denegada | Oculta | Oculta |
| Función | Permitida si devuelve true | Visible si devuelve true | Visible si devuelve true |

Una llamada directa denegada lanza `Error: Access denied` antes de que se ejecute `execute`. [Comprueba los permisos en la herramienta](../typescript/tools.md#3-control-access-with-enabled) incluso si la aplicación oculta el botón correspondiente.

Al [registrar varias herramientas](../typescript/tools.md#use-multiple-tools), el agente y el servidor MCP infieren un tipo que combina los requisitos de todas ellas. Si una consulta de reserva necesita `userId` y `permission` y una búsqueda de locales requiere `venueId`, pasa las tres propiedades juntas. Puedes anotar `context` con [`ToolServices<typeof tools>`](@agent-inside.core.md#toolservices).

En una lectura, la descripción de la herramienta incluye el esquema de salida. El SDK omite los esquemas genéricos como `z.json()` que no aportan restricciones ni descripciones. Incluye solo los campos que el solicitante tenga permiso para ver, como el número de personas y el precio de su reserva.

En una acción, el modelo ve la descripción y el esquema de entrada. El SDK excluye `outputSchema` de la solicitud al modelo y lo usa para validar el resultado después de ejecutar `execute`.

## Nombre de registro, `id` y `actionId`

| Identificador | Ejemplo | Finalidad |
| --- | --- | --- |
| Nombre de registro | `updateBooking` en `tools: { updateBooking }` | Nombre que invoca un modelo o cliente MCP. |
| `id` | `'booking.update'` | Identifica la herramienta entre solicitudes. Obligatorio al definir `preview`. |
| `actionId` | `result.actionId` | Identifica una operación. Para las decisiones, usa el ID que revisó el usuario. |

Conserva el nombre de registro y el ID de herramienta al reanudar una conversación guardada. Los agentes y servidores MCP rechazan los ID duplicados, incluidos los de consultas.

## Argumentos de `preview` y `execute`

Ambos manejadores reciben la entrada validada como primer argumento y un objeto con las siguientes propiedades como segundo. Ambos pueden devolver una promesa.

| Propiedad | Tipo | Disponibilidad |
| --- | --- | --- |
| `context` | Definido por la aplicación | Valor que proporciona la aplicación para esta llamada. |
| `signal` | AbortSignal | Cuando esté disponible para consultas, vistas previas y escrituras inmediatas. |
| `revision` | string | Solo para escrituras aprobadas. Identifica las condiciones revisadas. |
| `actionId` | string | Escrituras aprobadas y escrituras inmediatas mediante agentes o MCP. Úsalo para buscar el comprobante. El ID por sí solo no demuestra que haya aprobación. |

Cuando se inicia una escritura aprobada, el SDK continúa hasta registrar el resultado aunque el solicitante se desconecte.

## Propiedades para llamadas directas

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Finalidad |
| --- | --- | --- | --- | --- |
| `context` | Definido por la aplicación | Si hace falta | Ninguno | Permisos y servicios actuales. |
| `storage` | [ThreadStorage](../typescript/storage.md) | Propuesta, decisión y restauración | Ninguno | Conserva propuestas y comprobantes para el solicitante autorizado. |
| `version` | string | No | `id` de la herramienta | Usa la misma versión del contrato para la propuesta, la decisión y la restauración. |
| `preview` | Boolean | No | `true` | Solicita aprobación para un cambio nuevo. |
| `approvalTimeoutMs` | Entero | No | 900000 | Duración positiva en milisegundos por propuesta. |
| `actionId` | string | Decisión | — | Identifica la propuesta mostrada. |
| `action` | string | Decisión | — | Pasa `approve` o `reject`. |
| `logger` | [Registrador](logging.md) | No | Ninguno | Observa la llamada actual. |
| `signal` | AbortSignal | No | Ninguno | Solicita la cancelación antes de confirmar. Omítela al restaurar. |

## Argumentos y valores de retorno de llamadas directas

Cada llamada devuelve una promesa. En los ejemplos siguientes, la aplicación proporciona el `context` actual y, para acciones guardadas, el mismo `storage` con su ámbito.

### Consultar una reserva

`getBooking({ bookingId: 'B42' }, { context, storage })` devuelve la salida validada. Puedes pasar `logger`, `signal` y `storage`. Una lectura directa nunca accede al almacén.

### Solicitar aprobación

`updateBooking({ guests: 4 }, { context, storage })` devuelve un [Result](typescript-agent.md#result). Si su estado es `pending`, muestra la propuesta. Envía argumentos JSON. El SDK guarda la entrada original y la vuelve a validar al aprobar.

Usa números finitos en los cambios de la vista previa. El SDK rechaza `NaN` y los importes infinitos antes de guardar una propuesta.

En las propuestas directas, TypeScript infiere los campos JSON a partir de `preview`. Por ejemplo, si devuelves `changes: { seats }` y `seats` es un número, puedes usar `result.changes.seats.toFixed()` tras comprobar que `result.status === 'pending'`. Si una aprobación directa requiere otra decisión, se vuelve a ejecutar la vista previa actual, por lo que el tipo es el mismo. Comprueba la estructura de los cambios recuperados al restaurar un hilo o recibidos por chat antes de usarlos.

### Aprobar o rechazar

`updateBooking({ actionId, action: 'approve', context, storage })` devuelve un [Result](typescript-agent.md#result). Pasa un solo objeto y omite los argumentos originales. Usa `'reject'` si el comensal rechaza la propuesta. Un nuevo resultado `pending` requiere otra decisión. Solo `executed` confirma una escritura.

### Restaurar

`updateBooking.restore(threadId, { context, storage })` recibe el ID del hilo (una cadena) como primer argumento. Devuelve el resultado guardado o `null` si el hilo no tiene una operación actual.

### Ejecutar de inmediato

La función `preview` de la definición de una herramienta calcula una propuesta. Pasar `preview: false` al llamar a la herramienta omite ese paso. Solo el código de confianza del anfitrión puede configurar esta opción cuando la aplicación autoriza la ejecución inmediata. En las llamadas directas de ejecución inmediata, el SDK no proporciona un ID de acción. Usa el ID de solicitud de la aplicación para evitar escrituras duplicadas.

Por ejemplo, `updateBooking({ guests: 4 }, { context, storage, preview: false })` requiere un manejador que acepte escrituras sin revisión ni ID de acción. El [ejemplo de aprobación](../typescript/approval.md#ask-for-approval-before-running-a-tool) rechaza estas llamadas deliberadamente. Omite `version` y `approvalTimeoutMs`. La llamada devuelve la salida validada. Si el manejador lanza `VersionConflictError`, captúrala en la aplicación. Usa la [aprobación con almacenamiento](../typescript/approval.md) cuando necesites una recuperación persistente.

## Esquemas

Las lecturas directas admiten [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema), incluidos los validadores asíncronos. Para el chat, las salidas estructuradas y MCP, elige un esquema que también implemente Standard JSON Schema V1. `agent.handle` usa los mismos esquemas de herramientas que `agent.run`.

- El SDK usa draft-07 para entradas del modelo y draft-2020-12 para resultados de herramientas y MCP.
- Los objetos de entrada de Zod 4 Classic rechazan por defecto las claves desconocidas, incluso en los datos anidados de una reserva y en los objetos de los arrays. Para admitir campos adicionales en los datos anidados, declara un esquema catchall para las claves desconocidas o usa `z.looseObject`. Si pasas un objeto de Zod directamente como `inputSchema`, la lista de argumentos de primer nivel sigue siendo estricta.
- El SDK conserva el esquema dentro de `.catch()` porque introducir ahí un error de validación podría sustituir un número de personas válido por el valor alternativo. Evita los valores alternativos en los campos que requieren una decisión de una persona.
- Si usas intersecciones, Zod Mini u otros validadores, define en tu esquema la política para las claves desconocidas. Si aceptas cualquier entrada antes de aplicar una canalización, comprueba explícitamente el resultado, por ejemplo con `z.unknown().pipe(z.strictObject({ guests: z.int() }))`.
- Usa transformaciones deterministas cuya salida pueda representarse mediante un esquema. Las entradas de una actualización de reserva pueden transformarse en objetos `Date` válidos o valores JSON simples.
