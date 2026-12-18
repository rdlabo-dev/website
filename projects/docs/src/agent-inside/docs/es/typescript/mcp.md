---
title: "Compartir consultas entre el chat y MCP"
sourceRevision: 4d24655d449eaf8275cd3dedcd379f9e28e410b6b11d756c81815dae4b97322e
---

Permite que un asistente externo consulte la disponibilidad con la misma herramienta que el chat de la aplicación. El asistente aporta el modelo. Usa el [paquete MCP](../../sdk/typescript/mcp/README.md) para ofrecer Streamable HTTP.

## Probar sin conexión

Desde la raíz del repositorio, con Node.js 22.19+ y npm, ejecute la herramienta [consulta de mesas](../../examples/typescript/tables.mjs).

```sh
npm ci
node examples/typescript/tables.mjs
```

Tanto Chat como MCP imprimen `7 pm or 8 pm` para cuatro invitados. El ejemplo utiliza un modelo programado y un cliente en memoria. No se necesita ninguna clave de API.

## Compartir una regla de permisos

Mantenga el [Herramientas utilizadas en la primera conversación](README.md) dentro del alcance del proyecto. Agregue el paquete MCP con la misma versión que Core.

```sh
npm install @agent-inside/mcp
```

```ts
import { createMcpServer } from '@agent-inside/mcp';

const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
app.all('/mcp', requireMcpAuth, (c) => {
  const user = c.get('principal');
  return mcp.handle(c.req.raw, {
    context: {},
    allowedTools: user.canViewTables ? ['tables'] : [],
  });
});
```

El middleware proporciona el usuario autenticado. Vincula la consulta a [restaurante del solicitante](../../sdk/typescript/mcp/README.md#supply-a-service-per-request).

Para un [catálogo compartido](tools.md#share-a-catalog-across-requests), declare `tables.read` con `definePermissions`. Utilice su sesión existente y la búsqueda de permisos en Core’s `AgentAuth` para realizar chat. En el middleware de MCP, transmita el mismo resultado de la búsqueda a `mcp.handle(request, { context, permissions })`, en lugar de listar los nombres de las herramientas. Mantenga los controles de propiedad del lugar en el servicio. El [Paquete de autenticación](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp) opcional puede manejar tokens personales o OAuth.

## Comprobar qué puede ver quien llama

Un conjunto vacío de permisos oculta las herramientas en el descubrimiento e impide las llamadas directas. Devuelve solo campos públicos. Para cotizar, concede [acceso a la vista previa](tools.md#ask-what-would-change) por separado del permiso de ejecución. Para una escritura protegida por MCP, [El host debe recopilar y obtener la aprobación necesaria.](../../sdk/typescript/mcp/README.md#host-approval).
