---
title: "Servidor MCP · TypeScript"
sourceRevision: ecebbfd26db7382e271c401ce9043bec97ab116b307cd6457d68d4a1725478f1
---

Ejecuta un servidor local con una consulta pública. El cliente MCP ejecuta su propio bucle, así que no necesitas modelo ni clave de API.

```sh
npm install @agent-inside/core @agent-inside/mcp zod @hono/node-server
```

## createMcpServer

Guarda el código como `server.mjs` (Node.js 24). MCP exige configurar `enabled` de forma explícita.

```js
import { tool } from '@agent-inside/core'
import { createMcpServer } from '@agent-inside/mcp'
import { serve } from '@hono/node-server'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
serve({
  hostname: '127.0.0.1', port: 8000,
  fetch: request => new URL(request.url).pathname === '/mcp'
    ? server.handle(request) : new Response(null, { status: 404 }),
})
```

```sh
node server.mjs
```

### Qué ve el cliente

En otra terminal, llama a `tables` para seis comensales. Solo debería devolver `20:00`.

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

En un cliente de Streamable HTTP, conéctate a `http://127.0.0.1:8000/mcp` y enumera las herramientas. MCP 2026-07-28 devuelve `["20:00"]` como contenido estructurado para esta llamada. Los clientes antiguos y la solicitud anterior reciben `{"result":["20:00"]}`.

### async server.handle()

En una aplicación Hono existente, sustituye `serve(...)` por `app.all('/mcp', c => server.handle(c.req.raw))`.

## Compartir permisos entre solicitantes

En tu aplicación TypeScript, reutiliza `tool`, `z` y `createMcpServer` del ejemplo anterior. La llamada al chat usa el modelo configurado y puede generar costes. El cliente del ejemplo puede consultar la reserva de las 19:00. En tu aplicación, identifica al cliente a partir de la [solicitud autenticada](../guides/authorization.md) y vuelve a comprobar el acceso en el servicio.

```ts
import { createAgent } from '@agent-inside/core'

type Guest = { canView: boolean; time: string }
const booking = tool({
  enabled: (guest: Guest) => guest.canView,
  description: 'Read my booking time',
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

const tools = { booking }
const guest = { canView: true, time: '19:00' }
const time = await booking({}, { context: guest })

const agent = createAgent({ model, tools })
const reply = await agent.run('When is my booking?', { context: guest })

const privateServer = createMcpServer({ name: 'venue', version: '1', tools })
function handle(request: Request, guest: Guest) {
  return privateServer.handle(request, { context: guest })
}
```

Pasa el cliente actual a `handle` en cada solicitud MCP.

Si se deniega el permiso, la llamada directa falla y la herramienta se oculta tanto en el chat como en MCP.

## Añadir herramientas a un servidor existente

Registra las herramientas antes de conectar el transporte. El host gestiona la autenticación, los límites de solicitudes, las comprobaciones de origen, los recursos y los prompts.

```ts
server.register(existingMcpServer)
```

Para herramientas privadas, pasa `{ context }` como segundo argumento y usa un registro por ámbito autorizado. El registro selecciona las herramientas visibles y cada llamada vuelve a comprobar el acceso. Vuelve a registrar las herramientas si cambia el ámbito. Elige nombres distintos de las herramientas nativas del anfitrión. Para las acciones, la fábrica de almacenamiento recibe ese mismo contexto de confianza.

## Aprobar un cambio en el host

Usa las mismas [herramientas de reserva](approval.md#define-an-action), el mismo almacenamiento delimitado y la misma versión para MCP y la recuperación. Antes de esperar la decisión del usuario autenticado, la interfaz de confirmación debe guardar el ID de herramienta, la versión, el ID del hilo y el ID de acción mostrado. `storageFor(context)` es el adaptador de la aplicación limitado al propietario autenticado y al recurso.

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, version,
  storage: storageFor,
  async approve({ context, ...offer }) {
    return await confirmInApp(context, offer.threadId, offer.actionId, offer)
  },
})
```

Si todos los cambios expuestos por un servidor pueden ejecutarse de inmediato, establece `preview: false` al registrarlos y omite `approve`. Conserva la fábrica de almacenamiento delimitada para hacer un seguimiento de las escrituras. Los clientes no pueden establecer esta opción mediante argumentos de las herramientas.

Si las condiciones cambian durante la aprobación, MCP pide al usuario que revise las nuevas condiciones en la aplicación.
La decisión original no autoriza la nueva oferta. El SDK llama a la función de aprobación solo una vez por solicitud.
Vuelve a abrir el hilo guardado como se indica a continuación, muestra la última oferta y [pide otra decisión](approval.md)
con el nuevo ID de acción. No repitas `tools/call`.

### Recuperar una respuesta perdida

Limita el almacenamiento del servidor MCP al propietario autenticado y al recurso. Usa el mismo ámbito para la recuperación. Tras una desconexión, no repitas `tools/call`. Vuelve a abrir el hilo guardado con la misma configuración y el contexto actualizado del propietario.

```ts
const access = { context, storage: storageFor(context), version }
const result = await tools.update.restore(threadId, access)
```

Si la oferta está pendiente, vuelve a mostrarla. Cuando recibas la aprobación explícita, usa `await tools.update({ approve: result.actionId, ...access })`. Si el resultado es incierto, [verifica la operación original](../guides/recovery.md#restore-the-operation).

[Referencia de TypeScript](../reference/@agent-inside.mcp.md#createmcpserver) · [Pruebas de registro](../../test/mcp-read.mjs)
