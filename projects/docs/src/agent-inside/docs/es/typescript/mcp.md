---
title: "Servidor MCP · TypeScript"
sourceRevision: b3bdce93d60e4f4d3948469318507466cef02033f326d8d561681f699a8636d3
---

Un cliente MCP puede descubrir e invocar la [herramienta `tables`](README.md#read) sin pasar por tu agente de chat. El cliente ejecuta su propio bucle. El servidor no necesita modelo.

```sh
npm install @agent-inside/mcp@0.3.0
```

## createMcpServer

Pasa las herramientas que quieras exponer. La consulta pública `tables` establece `enabled: true`. Si omites `enabled`, el registro falla.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

### async server.handle()

En una aplicación Hono existente, dirige la consulta pública al manejador de Fetch.

```ts
app.all('/mcp', c => server.handle(c.req.raw))
```

Para herramientas privadas, pasa `server.handle(c.req.raw, { context })` con los permisos del solicitante autenticado. Para verificar al solicitante, consulta [Autorización de MCP](../guides/authorization.md).

### Qué ve el cliente

Al enumerar las herramientas, el cliente ve `tables` con un argumento entero `guests`. En la consulta de ejemplo, una llamada con `{"guests": 6}` devuelve una sola hora, `20:00`. Un cliente que negocia MCP 2026-07-28 recibe `["20:00"]` como contenido estructurado. Los clientes antiguos reciben `{"result":["20:00"]}`.

## Añadir herramientas a un servidor existente

Registra las herramientas antes de conectar el transporte. El host gestiona la autenticación, los límites de solicitudes, las comprobaciones de origen, los recursos y los prompts.

```ts
server.register(existingMcpServer, { context })
```

Usa un servidor del SDK por ámbito autorizado. El registro selecciona las herramientas visibles y cada llamada vuelve a comprobar el acceso. Vuelve a crear el servidor si cambia el ámbito. Elige nombres distintos de los de las herramientas nativas del host.

## Aprobar un cambio en el host

Usa las mismas [herramientas de reserva](drafts.md#define-an-action), el mismo almacenamiento y la misma versión para MCP y la recuperación. Haz que la interfaz de confirmación guarde el ID del hilo antes de esperar al usuario autenticado.

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  async approve({ threadId, actionId, context, ...interrupt }) {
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

Si la oferta sigue pendiente, vuelve a mostrarla. Si el resultado es incierto, [comprueba la operación original](../concepts/recovery.md#restore-the-operation).

[Referencia de TypeScript](../api/@agent-inside.mcp.md#createmcpserver) · [Pruebas de registro](../../test/mcp-read.mjs)
