---
title: "Modelos · Python"
sourceRevision: 28241c43a8ec656128675b38002f87a0d2e23c8e30a6df17b2e81715dcf32d81
---

Para usar herramientas, elige un modelo que admita llamadas a funciones. Por defecto, el mismo modelo revisa las llamadas propuestas.

## Conectar un modelo

Configura `OPENAI_API_KEY` en el servidor. Instala `openai` junto con `agent-inside`. Usa un manejador asíncrono y mantén el cliente abierto mientras usas el agente. El ejemplo usa tu herramienta `tables` existente. Llamar a `ask` genera solicitudes que conllevan un coste.

```python
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def ask(question):
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        return await agent.run(question)
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[Archivos y respuestas tipadas](inputs.md) · [Contexto de la solicitud](../guides/context.md)

## Cambiar de conexión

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

## Elegir un revisor independiente

Pasa un segundo modelo como `reviewer` para revisar las llamadas propuestas. Comparte el presupuesto del turno y puede ver las descripciones de los argumentos. En consultas con varias herramientas también puede ver los nombres y campos de otras lecturas autorizadas. Los cambios siguen requiriendo [aprobación humana](../concepts/approval.md). Para Google, instala `google-genai`.

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

### Modelos de decisión

Un modelo de decisión especializado puede revisar texto. El agente plantea las preguntas y comprueba las respuestas. Mantén abierto el contexto del cliente mientras se ejecuta el agente.

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

Usa `openai.decision_model(id)` para endpoints de Decisions compatibles con OpenAI, incluido Vercel AI Gateway. Usa un cliente asíncrono para admitir cancelaciones. Una revisión incompleta o rechazada detiene el turno sin cambiar de modelo.

Un servicio de decisión que solo procesa texto no puede revisar adjuntos. Si hay herramientas visibles, el SDK rechaza los archivos antes de la generación. Elige un revisor compatible con los formatos o haz una pregunta sin herramientas. Para conexiones propias, implementa `generate` y `review`. Consulta las [pruebas de modelos](../../test/model.py).
