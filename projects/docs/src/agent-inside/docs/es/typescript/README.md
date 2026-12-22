---
title: "Herramienta · TypeScript"
sourceRevision: 5cf2e8f3a9d22cb9f94890747cb50f2c1faae50e062ec010cee6d117b068c846
---

Una herramienta de lectura es una función que puedes invocar directamente. Pasa esa misma función a un [agente](agent.md) o [servidor MCP](mcp.md) para que otros puedan usarla.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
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

Los agentes y MCP requieren aprobación para los cambios. Una llamada directa a una acción comprueba `enabled`, valida la entrada y, por defecto, ejecuta la acción de inmediato.

| Opción | Finalidad |
| --- | --- |
| `id` | Asignar a cada acción un ID estable, como `booking.update`. Las lecturas pueden omitirlo. |
| `preview` | Mostrar el cambio a quien decide. |
| `previewInChat` | Permitir también al modelo solicitar una estimación de solo lectura. |
| `reconcile` | Buscar el comprobante por ID de acción si se pierde la respuesta. |

Elige una opción de vista previa. Proporciona `reconcile` para agentes y MCP. Cada agente o servidor MCP rechaza los ID duplicados, incluidos los de las lecturas. Consulta la [definición de acciones](approval.md#define-an-action) y la [referencia de TypeScript](../reference/@agent-inside.core.md#tool).

[Vista previa y guardado en un mismo endpoint](approval.md#preview-and-save-on-one-endpoint)
