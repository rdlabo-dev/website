---
title: "Proveedores de modelos (Python)"
sourceRevision: c866c48428e067a8c7acc70739c7c1467422f4bdf8a4db932ae3e98c2177dbc4
---

Pasa a `Agent` el modelo que devuelve tu proveedor. Puedes usar las mismas fábricas de proveedores para crear un [enrutador y tres modelos](python-models.md#route-questions-by-difficulty).

## Crear un proveedor

Las funciones auxiliares para proveedores están en `agent_inside.providers`.

| Llamada | Entrada obligatoria | Valor devuelto |
| --- | --- | --- |
| `create_openai(client)` | Cliente asíncrono de OpenAI | Una fábrica que recibe el ID del modelo y devuelve un adaptador de chat. |
| `create_google(client)` | Cliente asíncrono de Google | Una fábrica que recibe el ID del modelo y devuelve un adaptador de chat. |
| `chat(create, model=...)` | Invocable de Chat Completions e ID de modelo | Adaptador de chat. |

## Cambiar de proveedor

Sustituye `id` por el ID de modelo que usa tu proveedor.

| Proveedor | Cómo conectar |
| --- | --- |
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [Endpoint compatible](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Cliente de Chat Completions configurado |
| Workers AI | [Endpoint de Workers AI de la cuenta](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

La función `create_openai(client)` usa Chat Completions. Para endpoints compatibles, configura antes la URL base y la clave de API del cliente.

Para conectar el mismo adaptador a otro servicio de Chat Completions, pasa la URL raíz de la API al crear el cliente.

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

Cierra el cliente cuando termines de usarlo.

### Comprobar las capacidades del endpoint

Verifica las llamadas a funciones, los formatos de archivo, los informes de consumo y la cancelación en cada endpoint. Las respuestas tipadas también requieren compatibilidad con JSON Schema. Un enrutador dedicado solo necesita generar texto para devolver el nivel y la confianza en JSON.

Las [pruebas de transporte](../../test/providers.py) usan SDK oficiales con respuestas locales.

## Proveedores personalizados

### Probar un proveedor sin clave de API

Este ejemplo responde localmente a una pregunta fija.

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### Implementar `generate`

Tanto `Agent.run()` como `Agent.stream()` llaman a `generate` si usas un proveedor personalizado. Con `stream()` puedes seguir el progreso y esperar la respuesta final. El agente ignora el método `generate_stream` de los proveedores personalizados. Para transmitir borradores de texto, usa un adaptador integrado con un endpoint de transmisión.

| Argumento | Significado |
| --- | --- |
| `question` | Mensaje actual del usuario o texto que se debe procesar en una solicitud interna. |
| `system` | Instrucciones para esta llamada. |
| `history` | Conversación y resultados de herramientas en orden. |
| `files` | [Adjuntos](../python/agent.md#attach-images-and-pdfs) opcionales. |
| `tools` | Cada herramienta disponible tiene `description` e `inputSchema`. Solo las de lectura incluyen `outputSchema`. |
| `output` | Esquema de respuesta opcional. |

Las entradas del diálogo pueden incluir `previousReads`, una lista de pares `call` y `result` de consultas anteriores. Consérvalos junto con la pregunta original, separados de los datos que respaldan la respuesta actual.

Reenvía las instrucciones, la pregunta, el historial y los archivos recibidos. Ofrece solo las herramientas proporcionadas. Excluye los datos privados de la aplicación de las solicitudes al modelo.

Devuelve un par con la respuesta y el total de tokens consumidos en la llamada. Usa `None` si se desconoce el consumo.

| Respuesta | Ejemplo |
| --- | --- |
| Texto | `{"text": "We close at 8 PM."}` |
| Propuesta de herramienta | `{"calls": [{"name": "tables", "args": {"guests": 4}}]}` |
| Clasificación | `{"text": '{"tier":"routine","confidence":0.9}'}` |

Para una respuesta tipada, coloca en `text` el JSON que cumpla el esquema de `output`. Para la clasificación, sigue las instrucciones de `system` y devuelve en `text` el nivel y la confianza.

Consulta `result.usage` para obtener el desglose de tokens disponible. Si se desconoce el consumo, un turno con presupuesto no puede volver a llamar al modelo. Deja que la cancelación de tareas se propague a través del cliente asíncrono. Consulta los [casos de prueba con un proveedor simulado](../../test/model.py).
