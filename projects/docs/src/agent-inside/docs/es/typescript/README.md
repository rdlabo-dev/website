---
title: "TypeScript · Inicio rápido"
sourceRevision: 8766da47b79e2deb65986acfd7d67f1518c33e31e390700dd95ee0b4f965882e
---

Define una herramienta una vez y llámala directamente, desde un agente de chat o a través de un servidor MCP. Las tres vías comparten la comprobación de permisos y las reglas de aprobación.

## 1. Crear una herramienta

`tool()` convierte una operación de la aplicación en una función invocable. El SDK valida los argumentos con `inputSchema`, llama a `execute` y comprueba el resultado con `outputSchema`.

En este ejemplo, un restaurante cobra `$50` por comensal. Sin modelo ni clave de API, modificaremos una reserva en memoria de dos a cuatro personas.

```sh
npm install @agent-inside/core zod
```

<!-- quickstart ts -->

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const booking = { guests: 2 }
const total = (guests: number) => guests * 50

const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.string(),
  execute({ guests }) {
    booking.guests = guests
    return '$' + total(guests)
  },
})

const result = await updateBooking({ guests: 4 })
console.log(result) // $200
```

Llamar a `updateBooking` actualiza la reserva de inmediato y devuelve `$200`. En los dos pasos siguientes añadiremos una comprobación de permisos y la posibilidad de revisar el precio.

## 2. Controlar el acceso con `enabled`

Usa `enabled` para controlar quién puede ejecutar una herramienta. Al llamarla, la aplicación puede pasar el ID o los permisos del usuario autenticado en `context`. El SDK llama a `enabled` con ese contexto.

```diff
  const updateBooking = tool({
    id: 'booking.update',
+   enabled: (guest: { canChange: boolean }) => guest.canChange,
    description: 'Change the number of guests on my booking',
```

Devuelve `true` para permitir la llamada o `false` para denegarla. Aquí la aplicación ya comprobó el permiso del cliente y lo guardó en `context.canChange`.

```diff
- const result = await updateBooking({ guests: 4 })
+ const result = await updateBooking({ guests: 4 }, { context })
```

Si `canChange` es `false`, la llamada directa genera `Error: Access denied` antes de modificar la reserva.

## 3. Previsualizar el cambio

Aunque el cliente tenga permiso para modificar una reserva, quizá quiera comprobar el precio. Añade `preview` para esperar su aprobación antes de actualizarla.

```diff
    enabled: (guest: { canChange: boolean }) => guest.canChange,
+   preview: ({ guests }) => ({
+     revision: String(booking.guests),
+     summary: 'Change my booking?',
+     changes: { guests, total: total(guests) },
+   }),
    description: 'Change the number of guests on my booking',
```

Devuelve un `summary` breve y los `changes` propuestos para que el cliente los revise. El SDK usa la `revision` privada para detectar cambios en la reserva. Aquí solo puede cambiar el número de comensales. Cada ejemplo parte de la reserva original para dos.

| | Actual | Propuesta |
| --- | ---: | ---: |
| Comensales | 2 | 4 |
| Total | $100 | $200 |

Para una reserva real, incluye en la revisión todas las condiciones que afecten a la oferta. [Vuelve a comprobarla al guardar](approval.md#define-an-action) y escribe como máximo una vez por ID de acción.

## 4. Llamar directamente a la herramienta

Un formulario puede pasar el número de comensales directamente a `updateBooking`. Con `preview` activado, el SDK usa [`storage` limitado a este cliente](approval.md#thread-storage) para conservar la oferta hasta que decida.

```ts
const result = await updateBooking({ guests: 4 }, { context, storage })
```

Si `result.status` es `pending`, la reserva sigue siendo para dos. Muestra `result.summary`, `result.changes`, las advertencias que haya y la caducidad. Si el cliente elige Aprobar, devuelve el `actionId` de la oferta mostrada a la misma función.

```ts
if (result.status === 'pending') {
  const next = await updateBooking({
    actionId: result.actionId, action: 'approve', context, storage,
  })
}
```

Usa `reject` si el cliente rechaza la oferta. Si `next.status` vuelve a ser `pending`, muestra la oferta nueva y espera otra decisión con su nuevo `actionId`. Solo `executed` confirma la actualización.

## 5. Usar la herramienta en el chat

Registra `updateBooking` en `tools` para que el [modelo de chat](agent.md) proponga el número de comensales a partir de un mensaje. Tu aplicación sigue proporcionando `context` y `storage`. Usa la misma `version` al volver a abrir ofertas guardadas.

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const result = await agent.run('Change my booking to four.', { context, storage })
```

[Pruébalo en el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval). Elige Aprobar en la oferta de `$200`. La demostración sube el precio a `$220` justo antes de que el SDK vuelva a comprobar la oferta.

La herramienta y sus argumentos no cambian. El nuevo precio requiere otra aprobación porque el cliente aceptó `$200`. El contador de escrituras se mantiene en 0 hasta que el cliente elige Aprobar $220.

## 6. Exponer la herramienta mediante MCP

Registra la misma herramienta en un [servidor MCP](mcp.md#approve-a-change-in-the-host) para que un cliente pueda solicitar un cambio de reserva. El cliente MCP proporciona el número de comensales. Tu aplicación sigue controlando la aprobación.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({
  name: 'restaurant', version: 'booking-v1',
  tools: { updateBooking },
  storage: storageFor,
  async approve({ context, ...offer }) {
    return confirmBookingChange(offer, context)
  },
})
```

Pasa el `context` del solicitante a `server.handle`. En tu aplicación, `storageFor` selecciona el almacenamiento de ese solicitante y `confirmBookingChange` pide al cliente que apruebe o rechace la oferta.

[Opciones de la herramienta](tools.md) · [Aprobación y almacenamiento](approval.md) · [Entornos de ejecución compatibles](../README.md#runtime-support)
