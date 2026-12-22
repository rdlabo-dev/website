---
title: "Introducción"
sourceRevision: 0161449c64e289e5d39fdd665e15407a673ddf6173f1661a1deaaa91ce222149
---

**Un agente de IA dentro de tu aplicación.**

Los usuarios pueden manejar la aplicación que ya conocen con sus propias palabras. Pueden ver qué va a cambiar y decidir si quieren continuar.

Agent Inside es una biblioteca de agentes de IA para TypeScript y Python. Define tus funciones existentes como herramientas una sola vez y comparte su lógica de negocio y sus permisos entre el chat de la aplicación y los servidores MCP.

[Probar el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

> Este repositorio nació en 2018 como [Serverless NestJS](examples/typescript/serverless-nestjs/). Desde 2026 alberga Agent Inside.

## ¿Por qué Agent Inside?

| Función de TypeScript | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | **Agent Inside** |
| --- | :---: | :---: | :---: |
| Bucle del agente | ✅ | — | ✅ |
| Servidor MCP | — | ✅ | ✅ |
| Aprobación humana en el chat | ✅ | — | ✅ |
| Revisión del modelo antes de las llamadas a herramientas locales en el chat | — | — | ✅ |
| Permisos compartidos entre el chat y MCP | — | — | ✅ |
| Herramientas de solo lectura a partir de vistas previas de acciones | — | — | ✅ |
| Nueva aprobación si cambia la vista previa | — | — | ✅ |
| Cliente MCP | ✅ | ✅ | — |
| Transmisión de texto en tiempo real | ✅ | — | — |

✅ SDK o paquete oficial · — Aplicación o biblioteca de terceros

AI SDK y MCP SDK te ayudan a crear agentes de IA y servidores MCP. Agent Inside está diseñado para integrar un agente de IA en tu aplicación existente.

**«¿Cuánto costaría para cuatro personas?»**\
**«Cambia mi reserva a cuatro personas».**

Ambas solicitudes producen `{ guests: 4 }`. Solo una pide modificar la reserva.

En el chat, Agent Inside contrasta las llamadas a herramientas con la conversación antes de ejecutarlas. Si se pide un presupuesto, la reserva sigue siendo para dos. Si se pide un cambio, muestra el precio para cuatro y espera la aprobación. Si el precio cambia antes de la confirmación, vuelve a pedir la aprobación.

Así puedes centrarte en lo que hacen tus herramientas.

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
