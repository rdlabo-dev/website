---
title: Python
sourceRevision: ffea7902f10e04f38249cb741f74dd188359c26bec7e1e47153065fb17177e8e
---

Pregunta por una mesa para cuatro esta noche. El modelo llama a una función Python. Las anotaciones de tipo describen la entrada y el docstring indica cuándo llamarla.

## Consulta la disponibilidad

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

Si ejecutaste el ejemplo sin conexión, ya tienes las dependencias.

```sh
# Desde la raíz del repositorio con Rust instalado
python -m pip install './sdk/python[chat]'
```

Configura `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` en el servidor. Elige un modelo que permita exigir una función concreta y admita `parallel_tool_calls`. **La generación y la revisión tienen coste.**

Archivo: `first.py` → `python first.py`

```python
import asyncio
import os
from agent_inside import Agent
from agent_inside.providers import openai_compatible

def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    if guests > 6:
        return []
    return ["7 pm", "8 pm"] if guests <= 4 else ["8 pm"]

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
agent = Agent(model=model, tools=[tables])

async def main():
    prior = []
    for question in ("A table for four tonight?", "For six?"):
        result = await agent.run(question, prior=prior)
        if result.finish_reason != "completed":
            raise RuntimeError(result.finish_reason)
        print(result.text)
        prior.append((question, result.text))

asyncio.run(main())
```

Para cuatro hay mesa a las 19:00 o las 20:00 y para seis solo a las 20:00. La redacción puede variar. Cambia `guests <= 4` por `guests <= 6` para ofrecer los mismos horarios a ambos grupos.

La segunda pregunta usa el historial de `prior`.

Pregunta «¿Para seis mañana?». Comprueba que se explica que solo hay datos de esta noche y que no se afirma nada sobre mañana. [Revisión](../architecture.md#the-turn-loop)

## Integración en la aplicación

Usa una [consulta limitada a los permisos del usuario](tools.md). Mantén privadas las [conversaciones](conversations.md) y comparte la consulta por [MCP](mcp.md). Consultar no reserva mesa. Solicita [aprobación](confirmation.md) para los cambios.
