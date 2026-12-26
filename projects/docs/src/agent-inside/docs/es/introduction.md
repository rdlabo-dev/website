---
title: "Introducción"
sourceRevision: "e75d2e9ab002356126e174d5663328f111078e20485d15743902861ce3f6fc1b"
---

**Tu aplicación ya tiene todo lo que necesita un agente de IA.**

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)

Agent Inside convierte tus funciones en herramientas para agentes de IA. Añade un chat con IA y un servidor MCP a tu aplicación con la lógica de negocio y los permisos que ya utilizas.

> Este repositorio nació en 2018 como [Serverless NestJS](examples/typescript/serverless-nestjs/). Desde 2026 alberga Agent Inside.

## Define una vez y usa de tres maneras

La misma función `tables` sirve en tu **aplicación**, en el **chat** y mediante **MCP**. Solo el ejemplo del chat necesita un `model` configurado.

> En la versión 0.6.1, omite `storage` en la consulta directa. Consérvalo para el chat.

### TypeScript

**1. Llama a `tables` directamente en tu aplicación**

<!-- quickstart js -->

```js
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Find tables tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const times = await tables({ guests: 4 }, { storage })
console.log(times.join(', ')) // 19:00, 20:00
```

**2. Deja que el agente de chat llame a `tables`**

```js
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const reply = await agent.run('A table for four tonight?', { storage })
```

**3. Expón `tables` mediante tu servidor MCP**

```js
import { createMcpServer } from '@agent-inside/mcp'

const mcp = createMcpServer({ name: 'restaurant', version: '1', tools: { tables } })
```

[Inicio rápido de TypeScript](docs/typescript/README.md)

### Python

**1. Llama a `tables` directamente en tu aplicación**

<!-- quickstart python -->

```python
from agent_inside import memory_storage, tool

storage = memory_storage()

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

print(", ".join(tables(4, storage=storage)))  # 19:00, 20:00
```

**2. Deja que el agente de chat llame a `tables`**

```python
from agent_inside import Agent

# Inside your app's async request handler
agent = Agent(model, tools=[tables])
reply = await agent.run("A table for four tonight?", storage=storage)
```

**3. Expón `tables` mediante tu servidor MCP**

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables], allowed_hosts=["booking.example.com"],
)
```

[Inicio rápido de Python](docs/python/README.md)

Para hacer cambios, [define una acción](docs/typescript/approval.md). Si las condiciones cambian antes de aprobar, Agent Inside vuelve a solicitar aprobación. [Prueba la nueva aprobación en el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval) sin clave de API.

## ¿Por qué Agent Inside?

| | [AI SDK 7.1](https://vercel.com/blog/ai-sdk-7-1) | [MCP TypeScript SDK 2.5](https://github.com/modelcontextprotocol/typescript-sdk/releases/tag/v2.5.0) | [Mastra](https://mastra.ai/docs/agents/human-in-the-loop) | **Agent Inside** |
| --- | :---: | :---: | :---: | :---: |
| Bucle del agente | ✅ | — | ✅ | ✅ |
| Transmisión de texto en tiempo real | ✅ | — | ✅ | ✅ |
| Compatibilidad con MCP | Cliente | Cliente y servidor | Cliente y servidor | Servidor |
| Autorización de herramientas en chat y MCP | — | — | [FGA](https://mastra.ai/docs/auth/fga) (EE) | ✅ |
| Revisión de la intención por el modelo antes de llamar a herramientas en el chat | — | — | — | ✅ |
| Aprobación de herramientas integrada | [Chat](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling#tool-execution-approval) | — | Chat | Formulario, chat y MCP |
| Nueva aprobación si cambia la vista previa | — | — | — | ✅ |
| Licencia | [Apache 2.0](https://github.com/vercel/ai/blob/main/LICENSE) | [Apache 2.0 / MIT](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/LICENSE) | [Apache 2.0 + EE](https://mastra.ai/docs/license#distributing-mastra-in-your-product) | [MIT](LICENSE) |

> **Nota:** Algunas contribuciones al MCP SDK siguen bajo la licencia MIT. En producción, la autorización detallada de Mastra (FGA) requiere una licencia Enterprise Edition (EE).

## Cómo funciona un turno

En el chat, el modelo propone un paso a la vez. El [entorno de ejecución compartido de Rust](runtime/BOUNDARIES.md) decide cuándo revisar, reintentar o hacer una pausa hasta recibir la aprobación. Tu SDK comprueba los permisos y ejecuta las herramientas. Los clientes MCP ejecutan su propio bucle.

```mermaid
flowchart TD
    Start[User request and authorized tools] --> Model[Generate next step]
    Model -->|Reply| Reply[Validate and reply]
    Model -->|Tool call| Review[Validate arguments and review]
    Review -->|Rejected| Model
    Review -->|Read| Read[Run tool and add evidence] --> Model
    Review -->|Change| Offer[Show a new preview for approval]
    Offer -->|Approved| Check{Terms unchanged?}
    Check -->|No| Offer
    Check -->|Yes| Commit[Commit and save receipt]
```

Consulta cómo [Agent Harness revisa un turno](docs/concepts/agent-loop.md), cómo [obtener la aprobación](docs/typescript/approval.md) y cómo [recuperar una respuesta perdida](docs/reference/errors.md#when-the-outcome-is-unknown).
