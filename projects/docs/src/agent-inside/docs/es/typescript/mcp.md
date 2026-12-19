---
title: "Compartir consultas entre el chat y MCP"
sourceRevision: d17ac86ca279df19277c6a9fbe8b11b769548d1f6ef84a1adb90bded8630d802
---

Permite que un asistente externo consulte la disponibilidad con la misma herramienta que el chat de la aplicación. El asistente aporta el modelo. Usa el [paquete MCP](../../sdk/typescript/mcp/README.md) para ofrecer Streamable HTTP.

## Compartir una regla de permisos

Mantenga el [Herramientas utilizadas en la primera conversación](README.md) dentro del alcance del proyecto. Agregue el paquete MCP con la misma versión que Core.

```sh
npm install @agent-inside/mcp
```

```ts
import { createMcpServer } from '@agent-inside/mcp';

const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
app.all('/mcp', requireMcpAuth, (c) => {
  return mcp.handle(c.req.raw, { context: c.get('principal') });
});
```

La primera consulta usa `enabled: true` para un solo restaurante público. Para mesas privadas define `enabled: (user: VenueUser) => user.canViewTables` en la herramienta compartida y pasa el usuario autenticado al chat y MCP. Vincula la consulta al [restaurante del solicitante](../../sdk/typescript/mcp/README.md#supply-a-service-per-request).

Usa el mismo predicado `enabled` en chat y MCP. Pasa contexto fiable del middleware y comprueba la titularidad del restaurante en el servicio. Para tokens de portador [aplica los ámbitos OAuth efectivos](../../sdk/typescript/auth/README.md#define-your-policy) al crear el contexto del solicitante.

## Comprobar qué puede ver quien llama

Una herramienta deshabilitada queda oculta y no admite llamadas directas. Devuelve solo campos públicos. Para presupuestos concede [acceso a la vista previa](tools.md#ask-what-would-change) aparte de la ejecución. Para escrituras protegidas por MCP [el host debe obtener y consumir la aprobación](../../sdk/typescript/mcp/README.md#host-approval).
