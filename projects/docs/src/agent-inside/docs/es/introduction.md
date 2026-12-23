---
title: "Introducción"
sourceRevision: b3f2d2ec75dc091371f0c62a5af2099e8552a832e6bf39102e58852682afbe29
---

**Un agente de IA dentro de tu aplicación.**

Los usuarios pueden manejar la aplicación que ya conocen con sus propias palabras. Pueden ver qué va a cambiar y decidir si quieren continuar.

Agent Inside es una biblioteca de agentes de IA para TypeScript y Python. Define tus funciones existentes como herramientas una sola vez y comparte su lógica de negocio y sus permisos entre el chat de la aplicación y los servidores MCP.

[Probar el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> Este repositorio nació en 2018 como [Serverless NestJS](examples/typescript/serverless-nestjs/). Desde 2026 alberga Agent Inside.

## ¿Por qué Agent Inside?

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| Bucle del agente | ✅ | — | ✅ | ✅ |
| Transmisión de texto en tiempo real | ✅ | — | ✅ | — |
| Compatibilidad con MCP | Cliente | Cliente y servidor | Cliente y servidor | Servidor |
| Autorización de herramientas en chat y MCP | — | — | [FGA](https://mastra.ai/docs/auth/fga) (EE) | ✅ |
| Revisión de la intención por el modelo antes de llamar a herramientas en el chat | — | — | — | ✅ |
| Aprobación de herramientas integrada | [Chat](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | Chat | Formulario, chat y MCP |
| Nueva aprobación si cambia la vista previa | — | — | — | ✅ |
| Licencia | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **Nota:** Algunas contribuciones al MCP SDK siguen bajo la licencia MIT. En producción, la autorización detallada de Mastra (FGA) requiere una licencia Enterprise Edition (EE).

Tu aplicación define la lógica de negocio. Agent Inside se encarga del agente.

Piensa en una aplicación de reservas de restaurantes.

«¿Cuánto costaría para cuatro?»\
«Cambia mi reserva a cuatro personas».

Ambas solicitudes pueden producir `{ guests: 4 }`. Registra una lectura para consultar precios y una acción para hacer cambios. Ambas usan la misma función de cálculo de precios. En el chat, Agent Inside contrasta la llamada propuesta a la herramienta con la conversación. Por defecto, la acción espera la aprobación antes de modificar la reserva.

Cuando el cliente aprueba un precio de 200 dólares, Agent Inside pide a la aplicación que vuelva a generar la vista previa del cambio. Si ahora el precio es de 220 dólares, Agent Inside deja la reserva intacta y pide [otra aprobación](docs/guides/approval.md).
[Prueba el cambio de reserva](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval) sin clave de API. Selecciona **Aprobar** para simular el cambio de precio. Solo **Aprobar $220** actualiza la reserva de demostración.

## Define una vez y usa de tres maneras

[Prueba el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) sin clave de API. En **Restaurant**, selecciona **5 personas** para ver cómo cambia la disponibilidad. Cambia a **MCP** para consultar las entradas y salidas de la misma herramienta.

### TypeScript

```js
import { tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});

export const tools = { tables };
```

**Invoca la herramienta directamente**

```js
await tools.tables({ guests: 4 });
```

**Deja que tu agente la invoque**

```js
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools });
await agent.run('A table for four tonight?');
```

**Expón la herramienta mediante MCP**

```js
import { createMcpServer } from '@agent-inside/mcp';

export const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
```

[Inicio rápido de TypeScript](docs/typescript/README.md)

### Python

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)

tools = [tables]
```

**Invoca la herramienta directamente**

```python
tables(4)
```

**Deja que tu agente la invoque**

```python
from agent_inside import Agent

agent = Agent(model, tools=tools)
await agent.run("A table for four tonight?")
```

**Expón la herramienta mediante MCP**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1.0.0", tools=tools, allowed_hosts=["booking.example.com"],
)
```

[Inicio rápido de Python](docs/python/README.md)
