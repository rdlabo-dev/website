---
title: "Herramientas (TypeScript)"
sourceRevision: 7bbd5df837ea5ed750ed86028c2808c46f3db1f8c9bdb5e679b0bcb23546a5f3
---

Una herramienta es una función de la aplicación con una descripción y esquemas de entrada y salida. Tomemos `tables`, que consulta la disponibilidad de mesas.

```ts id=tools-define-tables
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
```

<!-- text=tools-overview -->
Esta guía explica las propiedades que pasas a `tool()` y cómo ampliar y probar la herramienta resultante.

## Estructura de una herramienta

<!-- text=tools-schema -->
TypeScript infiere los tipos de los argumentos y el retorno de `tables` a partir de los esquemas que pasas a `tool()`. Aquí `guests` es un `number` y la función devuelve un `Promise<string[]>`.

<!-- text=tools-definition -->
| Propiedad | Finalidad | Ejemplo en `tables` |
| --- | --- | --- |
| `description` | Explicar la herramienta a los modelos de chat y los clientes MCP | «Consultar las mesas disponibles esta noche» |
| `enabled` | Definir la disponibilidad con un booleano o función | `true` permite consultar a cualquiera |
| `inputSchema` | Validar argumentos antes de ejecutar | Exigir un entero positivo para `guests` |
| `outputSchema` | Validar el valor devuelto | Esperar un array de horarios en texto. Un array vacío `[]` es válido si no hay mesas |
| `execute` | Ejecutar con argumentos validados | Devolver `19:00` y `20:00` para cuatro o solo `20:00` para seis |

## Ampliar una herramienta

### 1. Reutilizar una función existente

Supón que la pantalla de búsqueda ya usa `findTables`. Si duplicas las reglas en la herramienta, tendrás que modificar ambos sitios cada vez que cambie el horario o el máximo de comensales.

```ts id=tools-find-tables
function findTables(guests: number) {
  if (guests > 6) {
    return []
  }
  return guests <= 4 ? ['19:00', '20:00'] : ['20:00']
}
```

Sustituye la lógica de disponibilidad de `tables` por una llamada a `findTables`.

```diff id=tools-reuse-function
- execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
+ execute: ({ guests }) => findTables(guests),
```

### 2. Pasar datos de la aplicación mediante `context`

«¿Hay mesa para cuatro esta noche?» indica el tamaño del grupo. La aplicación decide si el usuario puede consultar la disponibilidad. Pasa la cantidad a `tables` y los datos del usuario autenticado aparte mediante `context`.

Define un tipo `Context` para el ID y los permisos del usuario autenticado. Anota `context` explícitamente para detectar si falta el ID o se ha escrito mal un permiso al comprobar los tipos.

```ts id=tools-context
type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = {
  userId: 'U1',
  permission: 'readonly',
}
```

### 3. Controlar el acceso con `enabled`

Si `enabled` vale `true`, incluso los usuarios con permiso `none` pueden consultar la disponibilidad. Proporciona una función que compruebe el acceso de lectura de cada usuario.

El SDK pasa el `context` de tu aplicación a la función que proporcionas como `enabled`.

```diff id=tools-restrict-access
  const tables = tool({
    description: 'Check table availability tonight',
-   enabled: true,
+   enabled: (context: Context) =>
+     context.permission === 'readonly' || context.permission === 'readwrite',
    inputSchema: z.object({ guests: z.int().positive() }),
    outputSchema: z.array(z.string()),
    execute: ({ guests }) => findTables(guests),
  })
```

U1 tiene acceso `readonly`, así que la comprobación devuelve `true`. La herramienta llama a `findTables` y devuelve los horarios disponibles para cuatro.

```ts id=tools-call-with-context
const times = await tables({ guests: 4 }, { context, storage })
console.log(times) // ['19:00', '20:00']
```

Con permiso `none`, la comprobación devuelve `false`. Una llamada directa a `tables` genera `Error: Access denied` antes de ejecutar `findTables`. Un resultado vacío `[]` indica que se completó la consulta, pero no había mesas disponibles.

## Probar una herramienta

### 1. Probar sin modelo

Llama a `tables` directamente para probar cada cantidad de personas sin modelo ni clave de API.

```ts id=tools-test-availability
import assert from 'node:assert/strict'

assert.deepEqual(await tables({ guests: 4 }, { context, storage }), ['19:00', '20:00'])
assert.deepEqual(await tables({ guests: 6 }, { context, storage }), ['20:00'])
assert.deepEqual(await tables({ guests: 7 }, { context, storage }), [])
await assert.rejects(tables({ guests: 0 }, { context, storage }))
```

Para siete, el resultado está vacío porque no hay mesas lo bastante grandes. Cero no es una cantidad válida, así que la prueba espera una excepción.

### 2. Probar el control de acceso

La prueba anterior usaba el permiso `readonly`. Prueba la misma consulta para cuatro con acceso completo (`readwrite`) y sin acceso (`none`).

```ts id=tools-test-permissions
const editor: Context = { ...context, permission: 'readwrite' }
const denied: Context = { ...context, permission: 'none' }

assert.deepEqual(await tables({ guests: 4 }, { context: editor, storage }), ['19:00', '20:00'])
await assert.rejects(tables({ guests: 4 }, { context: denied, storage }), {
  name: 'Error',
  message: 'Access denied',
})
```

## Usar varias herramientas

Permite consultar las reservas propias además de la disponibilidad. La herramienta de consulta de reservas `getBooking` usa el mismo tipo `Context` que `tables`.

<!-- text=tools-ownership -->
Comprueba el permiso de lectura en `enabled` y la titularidad en `execute`. Asigna al segundo parámetro el tipo `ToolContext<Context>` para acceder al ID de usuario proporcionado por la aplicación mediante `context.userId`.

```ts id=tools-get-booking
import type { ToolContext } from '@agent-inside/core'

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

Agrupa ambas funciones en `tools`. El chat y MCP las exponen como `tables` y `getBooking`.

```ts id=tools-collect-tools
const tools = { tables, getBooking }
```

<!-- text=tools-register -->
Pasa `tools` a `createAgent()` o `createMcpServer()` para registrar ambas herramientas.

```ts id=tools-register-tools
const agent = createAgent({ model: openai('gpt-4.1'), tools })
const server = createMcpServer({ name: 'restaurant', version: '1', tools })
```

Como las herramientas comparten el tipo `Context`, basta con pasar los datos del usuario autenticado una vez por solicitud.

<!-- text=tools-context -->
- Para el chat, pasa `{ context, storage }` como segundo argumento de `agent.run()`.
- Para MCP, pasa `{ context }` como segundo argumento de `server.handle()`.

Con permiso `readonly`, U1 ve `tables` y `getBooking` en la respuesta MCP de `tools/list`. Con `none` no aparece ninguna herramienta y el modelo de chat tampoco recibe ninguna.

## Resumen

Has reutilizado `findTables`, añadido validación de entrada y salida y comprobado el acceso de cada usuario. Has probado las tres cosas sin modelo ni clave de API.

Cada herramienta nueva puede definir su comportamiento y reglas de acceso. Una misma implementación y las mismas pruebas cubren las llamadas directas, el chat y MCP.
