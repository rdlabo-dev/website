---
title: "Servidor y cliente MCP (TypeScript)"
sourceRevision: 9cd5444b3a44bd7cee95aa9d42ea764722ee65f1816d55f3f025e1aaffb5018c
---

## Iniciar un servidor local

Expón la función `tables` del [inicio rápido](../typescript/README.md#3-expose-the-tool-over-mcp) en un servidor MCP local y llámala directamente desde un cliente. No necesitas modelo ni clave de API.

Si ya creaste `server` en el inicio rápido, pasa a [aceptar solicitudes locales](#accept-local-requests). Para empezar en un archivo nuevo, usa estos paquetes y código.

```sh
npm install @agent-inside/core @agent-inside/mcp zod
```

```ts
import { createMcpServer } from '@agent-inside/mcp'
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const server = createMcpServer({
  name: 'restaurant',
  version: '1',
  tools: { tables },
})
```

### Aceptar solicitudes locales

Instala `@hono/node-server` para recibir solicitudes HTTP en Node.js.

```sh
npm install @hono/node-server
```

```ts
import { serve } from '@hono/node-server'

serve({ hostname: '127.0.0.1', port: 8000, fetch: request => server.handle(request) })
```

Guarda el archivo como `server.ts`. Usa una versión de Node.js que ejecute TypeScript directamente y ejecuta `node server.ts`. El servidor escucha en el puerto local 8000.

## Llamar a la herramienta

Conéctate a `http://127.0.0.1:8000/mcp` con un cliente MCP compatible con Streamable HTTP. Comprueba que `tools/list` incluya `tables` y prueba estas entradas con `tools/call`.

| Argumentos | Horarios disponibles |
| --- | --- |
| `{"guests": 4}` | `["19:00", "20:00"]` |
| `{"guests": 6}` | `["20:00"]` |
| `{"guests": 7}` | `[]` |

La tabla muestra el array de horarios disponibles. Si el cliente muestra una respuesta como `{ "result": [...] }`, consulta el campo `result`.

Para datos privados, [comprueba el acceso](../typescript/tools.md#3-control-access-with-enabled) en cada solicitud.

## Añadir herramientas a un servidor existente

Si ya tienes un servidor MCP en ejecución, llama a `server.register()` con la instancia de `McpServer` existente, aquí llamada `existingMcpServer`, antes de abrir la conexión. El anfitrión gestiona autenticación, límites de frecuencia, comprobaciones de origen, recursos y prompts.

```ts
server.register(existingMcpServer)
```

Registra las herramientas por separado para cada ámbito de autorización. El registro determina qué herramientas aparecen y cada llamada vuelve a verificar los permisos. Repite el registro si cambia el ámbito. Evita nombres que coincidan con herramientas integradas del anfitrión. La fábrica de almacenamiento de acciones recibe el mismo contexto de confianza.

## Autenticar solicitudes

En un servidor privado, [configura OAuth para verificar al solicitante](../typescript/authorization.md#protect-the-mcp-server-with-oauth) y haz que el servicio de reservas compruebe la titularidad.

## Aprobar cambios en el anfitrión

Para [una herramienta que requiere aprobación](../typescript/approval.md#request-approval-over-mcp), el anfitrión registra estos valores para el usuario y la reserva antes de abrir la pantalla de confirmación.

| Valor que guardar | Cómo usarlo si no llega la respuesta |
| --- | --- |
| `toolId` y `version` del servidor | Restaurar la operación con el contrato original de la herramienta |
| `threadId` | Recuperar la operación original del almacenamiento limitado al usuario y la reserva |
| `actionId` | Comprobar si el resultado coincide con la propuesta mostrada al usuario |

### Recuperar una respuesta perdida

Reenviar `tools/call` podría generar otra propuesta para la misma reserva. Vuelve a verificar la identidad y el acceso a la reserva y restaura la operación original con el ID de hilo guardado.

- Si falta la aprobación, [abre la última propuesta y pide una decisión](../typescript/approval.md#request-approval-again-when-the-terms-change).
- Si se ejecutó la operación, verifica el ID de la propuesta y muestra el comprobante correspondiente.
- Si se desconoce el resultado o los ID difieren, aplaza el reintento y consulta el servicio de reservas con el ID de propuesta original.

[Propiedades y reglas de acceso del servidor MCP](../reference/typescript-mcp.md)
