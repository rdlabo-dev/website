---
title: "Modelos · Python"
sourceRevision: c9a902ed3c5a2ec94c3d730b387ba5f00bf3e8d4fa0a08ed71fb2e8536463877
---

Para usar herramientas, elige un modelo que admita llamadas a funciones. Por defecto, el mismo modelo revisa las llamadas propuestas.

## Conectar un modelo

Configura `OPENAI_API_KEY` en el servidor. Instala `openai` junto con `agent-inside`. El ejemplo usa tu herramienta `tables` existente. Llamar a `ask` genera solicitudes que conllevan un coste.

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
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [Endpoint de compatibilidad](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Usa un cliente configurado de Chat Completions |
| Workers AI | [Endpoint de cuenta de Workers AI](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` usa Chat Completions. Para endpoints compatibles configura primero la URL base y la clave de API del cliente. Para una función independiente como `acompletion` de LiteLLM importa `chat` de `agent_inside.providers`.

Las funciones disponibles dependen del modelo y del endpoint. Las [pruebas de transporte](../../test/providers.py) usan los SDK oficiales con respuestas locales.

## Elegir un revisor independiente

Para revisar con Google las llamadas propuestas, instala `google-genai` y configura `GEMINI_API_KEY` junto con `OPENAI_API_KEY`. Este ejemplo usa tu herramienta `tables`. Llamar a `ask` genera solicitudes que conllevan un coste.

```python
from openai import AsyncOpenAI
from google import genai
from agent_inside import Agent
from agent_inside.providers import create_google, create_openai

async def ask(question):
    async with AsyncOpenAI() as client, genai.Client().aio as gemini:
        model = create_openai(client)("gpt-4.1")
        google = create_google(gemini)
        reviewer = google("gemini-2.5-flash")
        agent = Agent(model, reviewer=reviewer, tools=[tables])
        return await agent.run(question)
```

La revisión comparte el presupuesto del turno. El revisor ve las descripciones de los argumentos y, en consultas con varias herramientas, los nombres y campos de otras lecturas autorizadas. Por defecto, los cambios siguen requiriendo [aprobación humana](../guides/approval.md).

### Modelos de decisión

Para revisar texto, sustituye la asignación anterior de `reviewer` por `reviewer = google.decision_model("gemini-decision-2")`. El agente plantea las preguntas y comprueba las respuestas.

Usa `create_openai(client).decision_model(id)` para endpoints de Decisions compatibles con OpenAI, incluido Vercel AI Gateway. Usa un cliente asíncrono para admitir cancelaciones. Una revisión incompleta o rechazada detiene el turno sin cambiar de modelo.

Un servicio de decisión que solo procesa texto no puede revisar adjuntos. Si hay herramientas visibles, el SDK rechaza los archivos antes de la generación. Elige un revisor compatible con los formatos o haz una pregunta sin herramientas. Para conexiones propias, implementa `generate` y `review`. Consulta las [pruebas de modelos](../../test/model.py).
