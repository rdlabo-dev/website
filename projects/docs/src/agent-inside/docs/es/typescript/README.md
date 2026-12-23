---
title: "Herramienta · TypeScript"
sourceRevision: 4db8e282918199c2c4a378eec2d61e690b34b36d3256ada46b07eb5ba02a0738
---

Una herramienta de lectura es una función que puedes invocar directamente. Pasa esa misma función a un [agente](agent.md) o [servidor MCP](mcp.md) para que otros puedan usarla.

```sh
npm install @agent-inside/core zod
```

El ejemplo se ejecuta en Node.js 24 y usa Zod, aunque puedes [reutilizar otro validador](#schemas).

## Lectura

Guarda el código como `lookup.mjs` y ejecuta `node lookup.mjs`. No necesitas modelo ni clave de API.

<!-- quickstart -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

La consulta devuelve dos horarios para cuatro personas. Para seis, `await tables({ guests: 6 })` solo devuelve `["20:00"]`.

## tool()

La clave en `tools: { tables }` da nombre a la herramienta para el chat y MCP.

| Opción | Finalidad |
| --- | --- |
| `description` | Indica al modelo cuándo usar la herramienta. |
| `inputSchema` | Valida los argumentos que proporciona el solicitante. |
| `outputSchema` | Valida el resultado público. |
| `execute` | Llama a tu servicio con los argumentos validados. |
| `enabled` | [Controlar el acceso](#context-and-permissions) de cada solicitante. |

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

## Acciones

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview: false` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata.

| Opción | Finalidad |
| --- | --- |
| `id` | Asignar a cada acción un ID estable, como `booking.update`. Las lecturas pueden omitirlo. |
| `preview` | Mostrar el cambio a quien decide. |

Para las estimaciones, registra una lectura que devuelva el precio. Cada agente o servidor MCP rechaza los ID duplicados, incluidos los de las lecturas. Consulta la [definición de la acción](approval.md#define-an-action) y la [referencia de TypeScript](../reference/@agent-inside.core.md#tool).

## Solicitar aprobación

[Envía un formulario sin modelo](approval.md#request-approval-from-a-form) o [usa el chat](approval.md#request-approval-from-chat). Ambos usan el mismo [flujo de confirmación y recuperación](approval.md#confirm-or-decline).

Devuelve en la vista previa un `summary` y una `revision` privada que no estén en blanco, y un objeto `changes` no vacío. El campo opcional `warnings` es un array de cadenas. La vista previa serializada no puede superar los 16 KiB.

Envía argumentos JSON. Una transformación del esquema puede devolver un `Date` válido o valores JSON simples. El SDK guarda la entrada original y vuelve a validarla al aprobar. Usa transformaciones deterministas y vincula todas las condiciones importantes a la revisión.

Las lecturas y acciones directas aceptan `{ context, logger, signal }`. Las lecturas y vistas previas reciben la señal del solicitante si está disponible. Una vez iniciada una escritura aprobada, el SDK termina de registrar el resultado aunque el solicitante se desconecte.

### Conflictos de versión

Si la revisión cambió y no se escribió nada, devuelve `{"status":"version_conflict"}`. Quien llama recibe `{"status":"not_executed"}`. Obtén una nueva vista previa y vuelve a pedir confirmación.

Las llamadas inmediatas no proporcionan revisión aprobada ni ID de acción. Para recuperar operaciones con almacenamiento persistente, usa la [aprobación en el hilo](approval.md).
