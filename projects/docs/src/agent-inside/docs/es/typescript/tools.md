---
title: "Herramienta · TypeScript"
sourceRevision: d07152508b35ef7f9a7de5da089355b3d9b57dff02d2deba056571c28873f1d6
---

## tool()

La clave en `tools: { tables }` da nombre a la herramienta para el chat y MCP.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `id` | string | Acciones | Ninguno | Identificador estable y único dentro del registro. |
| `enabled` | Booleano o predicado | MCP | [Según el solicitante](#context-and-permissions) | Comprueba el contexto del solicitante actual. |
| `preview` | Función | Acciones | Solo lectura | Calcula la [oferta](approval.md#define-an-action) sin escribir. |
| `description` | string | Sí | — | Explica cuándo llamar a la herramienta. |
| `inputSchema` | Esquema de objeto | Sí | — | Valida los argumentos. |
| `outputSchema` | Esquema | Sí | — | Valida el resultado público. |
| `execute` | Función | Sí | — | Ejecuta la operación con argumentos validados. |

Ambos manejadores reciben la entrada validada y `{ context, signal }` y pueden devolver una promesa. Las escrituras aprobadas también reciben `actionId` y `revision`. La función invocable expone `id`, `description`, `enabled`, `inputSchema` y `outputSchema`.

## Esquemas

Las lecturas directas admiten [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema), incluidos los validadores asíncronos. Para el chat, las salidas estructuradas y MCP, elige un esquema que también implemente Standard JSON Schema V1. `agent.handle` usa los mismos esquemas de herramientas que `agent.run`.

- Las entradas del modelo usan draft-07. Los resultados de las herramientas y MCP usan draft-2020-12.
- Los objetos de Zod mantienen la comprobación estricta de claves. Configura los demás validadores para rechazar campos adicionales cuando sea necesario.
- Usa transformaciones deterministas cuya salida pueda representarse con un esquema. Al aprobar se vuelve a validar la entrada original.

## Contexto y permisos

| `enabled` | Lectura directa | Chat | MCP |
| --- | --- | --- | --- |
| Omitido | Permitida | Disponible | Falla el registro |
| `true` | Permitida | Disponible | Disponible |
| `false` | Denegada | Oculta | Oculta |
| Predicado | Permitida si es verdadero | Visible si es verdadero | Visible si es verdadero |

Usa `true` para datos públicos. Para reservas privadas deriva [`context`](../guides/context.md) del cliente autenticado y vuelve a verificar el acceso en el servicio.

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

Una llamada directa solo necesita el contexto de esa herramienta. Al registrar varias herramientas, `createAgent` y [`createMcpServer`](mcp.md#share-permissions-across-callers) infieren un contexto que satisface los requisitos de todas. Por ejemplo, si `booking` necesita `allowed` y `time` y otra herramienta necesita `venueId`, proporciona los tres campos para el cliente autenticado. TypeScript comprueba si faltan campos. Usa [`ToolServices<typeof tools>`](../reference/@agent-inside.core.md#toolservices) si necesitas dar nombre al tipo combinado.

## Llamadas directas

Las lecturas aceptan `context`, `logger` y `signal`. Las demás opciones se aplican a las acciones.

Pasa primero la entrada y después las opciones. Las lecturas devuelven una promesa con la salida validada. Para una decisión, omite los argumentos originales. Para recuperar, pasa el ID del hilo al método `restore` de la acción. Las llamadas que solicitan aprobación devuelven un [Result](agent.md#result). La recuperación también puede devolver `null`.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `context` | Definido por la aplicación | Si hace falta | Ninguno | Permisos y servicios actuales. |
| `storage` | [Almacenamiento de hilos](approval.md#thread-storage) | Propuesta, decisión y recuperación | Ninguno | Limita el ámbito al solicitante y al recurso. |
| `version` | string | No | `id` de la herramienta | Versión del contrato para acciones guardadas. |
| `preview` | Boolean | No | `true` | Solicita aprobación para una propuesta nueva. |
| `approvalTimeoutMs` | Entero | No | 900000 | Vigencia de cada oferta en milisegundos, siempre positiva. |
| `actionId` | string | Decisión | — | Identifica la oferta pendiente. |
| `action` | string | Decisión | — | `approve` o `reject`. |
| `threadId` | string | Recuperación | — | Hilo que se debe volver a abrir. |
| `logger` | [Registrador](../guides/context.md#observing-calls) | No | Ninguno | Observa las llamadas directas. |
| `signal` | AbortSignal | No | Ninguno | Cancela la llamada antes de confirmar la escritura. Omítelo en la recuperación. |

## Acciones

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview: false` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata.

Para las estimaciones, registra una lectura que devuelva el precio. Cada agente o servidor MCP rechaza los ID duplicados, incluidos los de las lecturas. Consulta la [definición de la acción](approval.md#define-an-action) y la [referencia de TypeScript](../reference/@agent-inside.core.md#tool).

## Solicitar aprobación

[Envía un formulario sin modelo](approval.md#request-approval-from-a-form) o [usa el chat](approval.md#request-approval-from-chat). Ambos usan el mismo [flujo de confirmación y recuperación](approval.md#confirm-or-decline).

Envía argumentos JSON. Una transformación del esquema puede devolver un `Date` válido o valores JSON simples. El SDK guarda la entrada original y vuelve a validarla al aprobar. Usa transformaciones deterministas y vincula todas las condiciones importantes a la revisión.

Las lecturas y vistas previas reciben la señal del solicitante si está disponible. Una vez iniciada una escritura aprobada, el SDK termina de registrar el resultado aunque el solicitante se desconecte.

### Conflictos de versión

Si la revisión cambió y no se escribió nada, devuelve `{"status":"version_conflict"}`. Quien llama recibe `{"status":"not_executed"}`. Obtén una nueva vista previa y vuelve a pedir confirmación.

Las llamadas inmediatas devuelven la salida validada o `{"status":"not_executed"}`. Omite la versión y el tiempo de espera. No proporcionan revisión aprobada ni ID de acción. Para recuperar operaciones con almacenamiento persistente, usa la [aprobación en el hilo](approval.md).
