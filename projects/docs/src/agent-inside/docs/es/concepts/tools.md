---
title: "Una herramienta, tres usos"
sourceRevision: fa49ad9f95592f6c56e08a1eb93ddc5b2f8b0b158e8c3cc65e2278d27b01d168
---

Supón que tu servicio de reservas ya sabe cuándo hay mesa disponible. Tiene en cuenta los horarios de apertura, el número de comensales y las reservas existentes.

```ts
await venue.findTables(4)
```

¿Qué necesita saber el modelo de ese código? La operación, los argumentos que puede proporcionar y el resultado esperado. Las reglas para acomodar a cuatro personas corresponden a `venue.findTables`.

## Dar nombre a la operación

Esta es la herramienta para una consulta pública en TypeScript. El servicio sigue respondiendo a la pregunta.

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
})

await tables({ guests: 4 })
```

En Python, el nombre de la función, la cadena de documentación y las anotaciones describen la misma operación.

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return venue.find_tables(guests)

tables(4)
```

## ¿Quién aporta los argumentos?

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Reservation service"]
```

| Solicitante | ¿Quién proporciona `guests`? | ¿Cuándo se ejecuta la consulta? |
| --- | --- | --- |
| Aplicación | Tu código pasa el número de comensales de un formulario. | Cuando tu código llama a `tables`. |
| Chat integrado | El modelo deduce `4` de «¿Una mesa para cuatro?». | Cuando el [Agent Harness](agent-loop.md) acepta la llamada propuesta. |
| MCP | El cliente envía `{"guests": 4}`. | Cuando el servidor recibe una llamada autorizada a la herramienta. |

## ¿Qué permanece en tu aplicación?

Modifica una sola vez en el servicio las reglas para asignar mesas. Los tres solicitantes reciben la disponibilidad actualizada.

Para una reserva privada, tu aplicación identifica al solicitante y proporciona un servicio limitado a esa reserva. La herramienta controla qué campos devuelve. Tu aplicación sigue montando y [protegiendo el endpoint MCP](../guides/authorization.md).

[API de herramientas para TypeScript](../typescript/README.md) · [API de herramientas para Python](../python/README.md)
