---
title: "Modelos y salida estructurada"
sourceRevision: 389830caf3dd45e5fc608fc88312c5e487d3ea7bdad7d540a96313fd289e5a53
---

Por defecto el modelo también revisa las llamadas propuestas. Para usar herramientas elige un modelo que admita llamadas a funciones. Este ejemplo usa `OPENAI_API_KEY` en el servidor. Llamar a `run` genera costes de uso del modelo.

`python -m pip install agent-inside==0.3.0 openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        model = openai("gpt-4.1")
        agent = Agent(model)
        reply = await agent.run('Translate "dinner" into Japanese.')
        if reply.finish_reason == "completed":
            print(reply.text)

asyncio.run(main())
```

Las ejecuciones de [agentes](agent.md) e hilos admiten las mismas opciones. Usa un controlador asíncrono con el cliente abierto.

## Enviar una imagen

Proporciona bytes JPEG de tu aplicación. Elige un modelo que admita imágenes.

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## Solicitar una respuesta tipada

Usa `output` para la respuesta final del modelo. El esquema de resultado de la herramienta describe datos del servicio. Para una compatibilidad amplia usa un objeto con campos obligatorios y sin propiedades adicionales.

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

Puedes combinar `files` y `output` en una llamada. Comprueba si hay interrupciones antes de usar la salida. Los comprobantes proceden del servicio y nunca inician otra generación. Una respuesta tipada inválida admite un reintento solo de respuesta dentro del presupuesto restante. Las respuestas inválidas nunca se guardan. Un JSON válido puede contener datos incorrectos.

## Enviar varios archivos

Pasa imágenes, audio y documentos juntos y en orden. Usa pares de tipo MIME y bytes.

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

Controla cantidad, tamaño y contenido permitido de los archivos en la aplicación antes de llamar al SDK. Verifica que modelo y revisor admitan cada formato. El adaptador de Chat Completions envía imágenes, WAV, MP3 y PDF. El de Google envía bytes en línea. Siguen vigentes los límites del proveedor.

La generación y la revisión reciben los archivos en cada inferencia de este turno. El hilo guarda el diálogo y puede contener detalles deducidos de los archivos. Nunca guarda los adjuntos. Vuelve a proporcionarlos si hace falta. El endpoint JSON del chat solo acepta texto.

## Cambiar de conexión

Mantén abierto el cliente del proveedor durante toda la vida del agente.

| Proveedor | Conexión |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | [Endpoint de compatibilidad](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | Crea el proveedor con `create_google(client)` y llama a `google(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Usa un cliente configurado de Chat Completions |
| Workers AI | [Endpoint de cuenta de Workers AI](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` usa Chat Completions. Para endpoints compatibles configura primero la URL base y la clave de API del cliente. Para una función independiente como `acompletion` de LiteLLM importa `chat` de `agent_inside.providers`.

Las funciones disponibles dependen del modelo y del endpoint. Las [pruebas de transporte](../../test/providers.py) usan los SDK oficiales con respuestas locales.

## Proporcionar datos de la aplicación para un turno

Mantén los servicios privados y permisos en `context`. Para que el modelo vea la selección actual pasa solo los campos públicos necesarios.

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

| Objetivo | Qué proporcionar |
| --- | --- |
| Dar reglas fiables al modelo | `instructions`, por ejemplo `"Quote in JPY"` |
| Compartir datos de esta solicitud | `ephemeral`, como el restaurante actual |
| Aportar una conversación propia a `agent.run()` | `prior`, pares ordenados como `[["Dinner?", "How many guests?"]]` |

Las indicaciones serializadas, incluido `instructions`, no deben superar los 64 KiB. Los datos de pantalla y la conversación previa tienen un límite conjunto de 16 KiB. La solicitud completa al modelo, incluidas las definiciones de herramientas, tampoco puede superar los 64 KiB antes de añadir adjuntos. Tanto la generación como la revisión pueden ver estos datos. El almacén no copia los campos al historial, pero las respuestas y propuestas pueden repetirlos. Los hilos y HTTP usan su propio historial. Define `instructions` y `ephemeral` en la llamada del servidor a `handle`. El cuerpo enviado por el cliente no puede definirlos.

## Elegir un revisor independiente

Con tus `model` y `tools` actuales pasa un segundo modelo como `reviewer`. Ambos comparten el presupuesto del turno. El revisor puede ver descripciones de argumentos y, en consultas con varias herramientas, nombres y campos de otras lecturas autorizadas. Los cambios siguen requiriendo aprobación humana. Para Google instala `google-genai`.

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

Para revisar texto puedes usar un modelo de decisión dedicado. El agente proporciona las preguntas y comprueba las respuestas. Mantén abierto el contexto del cliente mientras se ejecuta el agente.

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

Usa `openai.decision_model(id)` para endpoints de Decisions compatibles con OpenAI, incluido Vercel AI Gateway. Usa un cliente asíncrono para admitir cancelaciones. Una revisión incompleta o rechazada detiene el turno sin cambiar de modelo.

Los servicios de preguntas de opción múltiple no revisan adjuntos. Si hay alguna herramienta visible y el servicio solo acepta texto, el SDK rechaza archivos antes de generar. Las preguntas con archivos sin herramientas siguen funcionando. Elige un revisor compatible con todos los formatos enviados. Para conexiones propias implementa `generate` y `review`. Consulta las [pruebas de modelos](../../test/model.py).
