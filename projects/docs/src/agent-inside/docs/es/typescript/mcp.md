---
title: "Servidor MCP · TypeScript"
sourceRevision: 5ec25a7eb88813edd5d00c3db0ed2ff90c6844216eb37503e9bfb2fa37d776cc
---

Expón las [herramientas habilitadas](README.md#context-and-permissions) a un cliente MCP. El cliente ejecuta su propio bucle. El servidor no necesita modelo.

`npm install @agent-inside/mcp@0.3.0`

## createMcpServer

Para una herramienta pública `tables` de tu aplicación, monta `server.handle` como controlador Fetch.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[Autentica las solicitudes](../guides/authorization.md) y proporciona contexto actualizado con `server.handle(request, { context })` para las herramientas privadas.

## Añadir herramientas a un servidor existente

Registra las herramientas antes de conectar un transporte. El host gestiona autenticación, límites de frecuencia, verificación de origen y cualquier recurso o prompt.

Llama a `server.register(existingMcpServer, { context })` en el adaptador devuelto por `createMcpServer`. Usa un servidor SDK por ámbito autorizado. Las herramientas visibles se eligen al registrarlas y el acceso vuelve a comprobarse al usarlas. Recrea el servidor si cambia el ámbito. Evita conflictos de nombres con las herramientas nativas.

Consulta las [pruebas de registro](../../test/mcp-read.mjs).

## Aprobar un cambio en el host

Registra el ID del hilo antes de preguntar al usuario. Comparte las [herramientas de reservas](drafts.md#from-a-question-to-a-confirmed-change), el almacenamiento y la versión con el agente que recupera los cambios.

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

Tras una desconexión evita una segunda llamada a la herramienta. Para recuperar la operación llama a `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })` con el mismo propietario autorizado.

[Aprobación y recuperación en el host](../concepts/approval.md#mcp) · [Referencia de TypeScript](../api/@agent-inside.mcp.md#createmcpserver)
