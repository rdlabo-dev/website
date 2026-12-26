---
title: "Inicio rápido (Python)"
sourceRevision: d597c1013a908119ada6bbb2f8af78af5f259febd5a04d1fc330a47f6e322b03
---

Define `tables` una vez para responder a «¿Hay mesa para cuatro esta noche?» y úsala en tu aplicación, el chat y MCP.

## Instalación

Instala Agent Inside.

```sh id=quickstart-install-core
python -m pip install agent-inside
```

## Definir una herramienta

Usa `@tool` para definir `tables`, una función que devuelve los horarios disponibles esta noche para un grupo de un tamaño dado.

```python id=quickstart-define-tables
from agent_inside import memory_storage, tool
from pydantic import PositiveInt

storage = memory_storage()

@tool(enabled=True)
def tables(guests: PositiveInt) -> list[str]:
    """Check table availability tonight"""
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

## Usar la herramienta
### 1. Llamar directamente a la herramienta

Llama a `tables` para saber a qué hora hay mesa para cuatro.

```python id=quickstart-call-tables
times = tables(4, storage=storage)
print(", ".join(times))  # 19:00, 20:00
```

### 2. Usar la herramienta en el chat

Pasa un modelo de OpenAI y `tables` a `Agent` para hacer la misma pregunta en el chat. Tu proveedor puede cobrar por las llamadas al modelo.

```sh id=quickstart-install-openai
python -m pip install openai
```

[Crea una clave de API de OpenAI](https://platform.openai.com/api-keys) y configura la variable de entorno `OPENAI_API_KEY`.

```sh
export OPENAI_API_KEY='your-api-key'
```

El cliente `AsyncOpenAI` lee la clave automáticamente de esta variable.

```python id=quickstart-chat
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        reply = await agent.run("Can you seat four tonight?", storage=storage)
        if reply.status == "completed":
            print(reply.output)

if __name__ == "__main__":
    asyncio.run(main())
```

Ejemplo de respuesta

> Tenemos mesas a las 19:00 y a las 20:00.

### 3. Exponer la herramienta mediante MCP

Pasa `tables` a `create_mcp_server()` para que aplicaciones externas de IA compatibles con MCP consulten la disponibilidad. El servidor no necesita modelo ni clave de API.

```sh id=quickstart-install-mcp
python -m pip install "agent-inside[mcp]" uvicorn
```

```python id=quickstart-mcp-server
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

Guarda `tables` y `app` en `restaurant.py` y ejecuta `python -m uvicorn restaurant:app`. [Llama a la herramienta desde un cliente MCP](../examples/python-mcp.md#call-the-tool) en `http://127.0.0.1:8000/mcp` y comprueba que para cuatro personas obtienes `19:00` y `20:00`.

## Resumen

La aplicación, el agente de chat y el servidor MCP llaman a la misma función `tables`. Si cambian las reglas de disponibilidad, solo tienes que actualizarlas en un sitio.

### Más información

| Objetivo | Guía |
| --- | --- |
| Reutilizar funciones y controlar el acceso por usuario | [Herramientas](tools.md) |
| Añadir un chat con IA a la aplicación | [Agentes](agent.md) |
| Guardar el historial y el estado de ejecución en una base de datos | [Almacenamiento](storage.md) |
| Pedir aprobación antes de ejecutar una herramienta | [Aprobación](approval.md) |
| Controlar el acceso al servidor MCP | [Autenticación y autorización de MCP](authorization.md) |
