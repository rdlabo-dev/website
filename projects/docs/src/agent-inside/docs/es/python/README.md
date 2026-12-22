---
title: "Primeros pasos con Python"
sourceRevision: cfef100b9ba2f6a62659285da1efa0a668f967b68b19b8660581a4a90ba9cf37
---

Calcula el precio de una cena para cuatro. Después reutiliza `total` en el chat o por MCP.

## Integrar tu propia función

Los paquetes wheel admiten CPython estándar 3.12+ en Linux con glibc 2.17+ (x86-64 y arm64), macOS arm64 y Windows x86-64. Usa un entorno virtual. Guarda el código como `lookup.py` y ejecuta `python lookup.py`.

```sh
python -m pip install agent-inside==0.3.0
```

```python
from agent_inside import tool

@tool()
def total(guests: int) -> int:
    """Dinner price in yen"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return guests * 5000

print(total(4))
```

Imprime **20000**. Tu aplicación puede invocar esta [herramienta de lectura](../concepts/tools.md) sin modelo.

## Preguntar en el chat

[Prueba el chat en el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) con el modelo simulado. No necesitas clave de API.

Para usar un modelo de pago con tu consulta, define `OPENAI_API_KEY` en el servidor y añade este ejemplo al final del archivo de consulta.

`python -m pip install openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        agent = Agent(openai("gpt-4.1"), tools=[total])
        reply = await agent.run("What would dinner for four cost in yen?")
        if reply.finish_reason != "completed":
            raise RuntimeError(reply.finish_reason)
        print(reply.text)

asyncio.run(main())
```

Vuelve a ejecutar el archivo. La respuesta debería indicar 20.000 ¥. El modelo elige la redacción. Para preguntas posteriores empieza con `thread = agent.thread()` y usa `await thread.run(question)` en cada turno. Consulta [cómo funciona el bucle del agente](../concepts/agent-loop.md). Mantén estas llamadas dentro del bloque del cliente. [Usa almacenamiento compartido](../concepts/agent-loop.md#choose-a-conversation-lifetime) para volver a abrir un hilo entre solicitudes.

## Exponer la misma consulta por MCP

Empieza con la [consulta original](#wrap-your-own-function) y omite el bloque de chat para que cargar el servidor nunca inicie llamadas de pago al modelo. Para este precio público cambia `@tool()` por `@tool(enabled=True)`. Las herramientas privadas requieren verificar permisos del solicitante autenticado. Añade la configuración del servidor al final del archivo de consulta.

`python -m pip install "agent-inside[mcp]==0.3.0"`

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("dinner", version="1", tools=[total], allowed_hosts=["example.org"])
```

Sustituye `example.org` por tu host y monta `app` como aplicación ASGI. [Autentica las solicitudes](mcp.md) antes de ofrecer el endpoint. Un cliente MCP puede llamar a `total` con `{"guests": 4}` para obtener 20.000 ¥.

## Aprobar y recuperar un cambio

Empieza con las [herramientas de reservas](../../test/booking.py). [Muestra la vista previa del cambio, solicita aprobación y recupera una respuesta perdida](drafts.md#from-a-question-to-a-confirmed-change). Confirma las escrituras con el comprobante del servicio.

## Usar tu servidor actual

Monta `agent.handle` como controlador ASGI de solicitudes HTTP. Para herramientas privadas pasa el contexto del usuario autenticado en cada solicitud. Consulta el [ejemplo ASGI](../../test/app_http.py) de respuestas JSON y en flujo.

Envía JSON por POST. Solicita `text/event-stream` para eventos de progreso. El controlador usa las ponderaciones de `Accept`, elige JSON por defecto y devuelve 406 antes de ejecutar el agente si ningún formato es aceptable.

## Reutilizar tipos de Python

Declara el resultado público en la anotación de retorno. El [ejemplo de reserva](../../test/booking.py) usa un `TypedDict` para el comprobante. Mantén `context` del host como parámetro que solo se pasa por nombre para excluirlo de los argumentos del modelo.

## Próximos pasos

- [Preparar, editar y aprobar un cambio en un formulario existente](drafts.md)
- [Conexiones de modelos, archivos y respuestas tipadas](models.md)
- [Proteger MCP y aprobar cambios](mcp.md)
- [Paginar resultados y entender los límites de conversación](../../BUILD.md#paging-and-conversation-limits)
- [Ofrecer chat por HTTP](../../BUILD.md#app-http-endpoint)
- [Diferencias con el SDK anterior](migration.md)
