---
title: Python
sourceRevision: b5741c6bf44e1b8aa8365f7e140738169c326873f4f02be7e87d86297ceab98e
---

Pregunta por una mesa para cuatro esta noche. El modelo llama a una función Python. Las anotaciones de tipo describen la entrada y el docstring indica cuándo llamarla.

[Prueba el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) con **Python** y **Mock model**. Selecciona **5 personas** para ver que solo quedan mesas a las 20:00. No necesitas instalar nada ni usar una clave de API.

## Consulta la disponibilidad

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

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
    thread = agent.start_thread()
    for question in ("A table for four tonight?", "For six?"):
        result = await thread.run(question)
        if result.finish_reason != "completed":
            raise RuntimeError(result.finish_reason)
        print(result.text)

asyncio.run(main())
```

Para cuatro hay mesa a las 19:00 o las 20:00 y para seis solo a las 20:00. La redacción puede variar. Cambia `guests <= 4` por `guests <= 6` para ofrecer los mismos horarios a ambos grupos.

La segunda pregunta usa el primer intercambio del [hilo](conversations.md).

Pregunta «¿Para seis mañana?». Comprueba que se explica que solo hay datos de esta noche y que no se afirma nada sobre mañana. [Revisión](../architecture.md#the-turn-loop)

## Integración en la aplicación

Sustituye los horarios de ejemplo por [una consulta limitada a los permisos del usuario](tools.md). Mantén privada [la conversación de cada cliente](conversations.md). Para que un asistente externo pueda consultar los mismos horarios, [ofrece la consulta por MCP](mcp.md).

Para una pantalla, [ofrece un resultado tipado](api.md#agenthandle) mediante JSON o SSE.

Consultar no reserva mesa. Solicita [aprobación](confirmation.md) para los cambios.
