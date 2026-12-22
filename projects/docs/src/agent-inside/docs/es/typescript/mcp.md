---
title: "Servidor MCP · TypeScript"
sourceRevision: 43de725defdd666c35e16c0de35dc60d07917e53bfe6f035d147f1fc1fe923f7
---

Ejecuta un servidor local con una consulta pública. El cliente MCP ejecuta su propio bucle, así que no necesitas modelo ni clave de API.

```sh
npm install @agent-inside/core@0.3.0 @agent-inside/mcp@0.3.0 zod@^4.5.4 @hono/node-server@2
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

Para las herramientas privadas, pasa `{ context }` como segundo argumento y usa un servidor del SDK por ámbito autorizado. El registro selecciona las herramientas visibles y cada llamada vuelve a comprobar el acceso. Vuelve a crear el servidor si cambia el ámbito. Elige nombres distintos de los de las herramientas nativas del host.

## Aprobar un cambio en el host

Usa las mismas [herramientas de reserva](approval.md#define-an-action), el mismo almacenamiento y la misma versión para MCP y la recuperación. Haz que la interfaz de confirmación guarde el ID del hilo antes de esperar al usuario autenticado.

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  // Los campos de la vista previa y expiresAt también siguen disponibles en el nivel superior.
  async approve({ threadId, actionId, context, interrupt }) {
    return await confirmInApp(context, threadId, actionId, interrupt)
  },
})
```

### Recuperar una respuesta perdida

Tras una desconexión, no repitas `tools/call`. Vuelve a abrir el hilo guardado con la misma configuración y el contexto actualizado del titular.

```ts
import { createAgent } from '@agent-inside/core'

const actions = createAgent({ tools, storage, version })
const result = await actions.thread({ id: threadId }).restore({ context })
```

Si la oferta sigue pendiente, vuelve a mostrarla. Si el resultado es incierto, [comprueba la operación original](../guides/recovery.md#restore-the-operation).

[Referencia de TypeScript](../reference/@agent-inside.mcp.md#createmcpserver) · [Pruebas de registro](../../test/mcp-read.mjs)
