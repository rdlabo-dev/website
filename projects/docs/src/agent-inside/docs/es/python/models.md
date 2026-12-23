---
title: "Modelos · Python"
sourceRevision: a545e25fb84fa9c2145dbc66930fc9de9f48468ef11d701b65c32b1502de69ed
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

Para usar el mismo adaptador con un servicio Chat Completions, pasa la URL raíz de su API al crear el cliente.

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

Cierra el cliente tras usarlo. Verifica las llamadas a funciones y las respuestas de revisión con el endpoint de destino. Las respuestas tipadas también necesitan compatibilidad con esquemas JSON. Comprueba los formatos de archivo, las cifras de consumo y la cancelación en cada conexión. Una ruta de chat compatible por sí sola no proporciona un endpoint Decisions.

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

Un servicio de elección que solo admite texto no puede revisar adjuntos. Si hay herramientas visibles, el SDK rechaza los archivos antes de generar la respuesta. Elige un revisor compatible con los formatos o haz la pregunta sin herramientas.

Las funciones auxiliares para proveedores están en `agent_inside.providers`.

| Llamada | Entradas obligatorias | Retorno |
| --- | --- | --- |
| `create_openai(client)` | Cliente asíncrono de OpenAI | Proveedor con chat y `decision_model(model)`. |
| `create_google(client)` | Cliente asíncrono de Google | Proveedor con chat y `decision_model(model)`. |
| `chat(create, model=...)` | Invocable de Chat Completions e ID de modelo | Adaptador de chat. |
| `decision(resource, model=...)` | Recurso de Decisions e ID de modelo | Revisor de opciones. |

## Conexiones personalizadas

| Argumento | Quién lo usa | Significado |
| --- | --- | --- |
| `question` | Ambos | Mensaje actual del usuario. |
| `system` | Ambos | Instrucciones para esta llamada. |
| `history` | Ambos | Conversación y resultados de herramientas en orden. |
| `files` | Ambos, opcional | [Adjuntos](inputs.md#files), vacío por defecto. |
| `tools` | `generate` | Definiciones de las herramientas disponibles. |
| `output` | `generate`, opcional | Esquema de respuesta solicitado. Se omite para texto normal. |
| `proposal` | `review` | Propuesta que se va a evaluar. |
| `description` | `review` | Descripción proporcionada para la revisión. |
| `brief`, `verdict_request` | Revisión ampliada | Contexto adicional e instrucciones para el veredicto, si se admiten. |

Este ejemplo sin conexión permite probar el SDK sin una cuenta del proveedor. Responde a una sola pregunta fija y se niega a revisar cualquier propuesta.

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 pm."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 pm."
```

En una conexión real, reenvía las instrucciones del sistema, la pregunta, el historial y los [archivos](inputs.md#files) proporcionados en cada llamada pertinente. Excluye el contexto privado de la aplicación de las solicitudes al modelo.

| Método | Qué devolver |
| --- | --- |
| `generate` | `{"text": "..."}` o `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`. Presenta solo las herramientas proporcionadas. Si se incluye `output`, coloca en `text` el JSON que se ajuste a ese esquema. |
| `review` | El veredicto que solicita `system` para la propuesta y su descripción. Devuelve `None` si falla la revisión. Aunque la propuesta se acepte, sigue siendo necesaria la aprobación humana que corresponda. |

Devuelve cada valor junto con el total de tokens de esa llamada. Usa `None` si desconoces el consumo. Un turno con presupuesto se detiene si faltan datos de consumo necesarios. Deja que la cancelación de tareas se propague por tu cliente asíncrono. Consulta los [casos de proveedor con respuestas predefinidas](../../test/model.py).
