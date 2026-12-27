---
title: "Proveedores de modelos (Python)"
sourceRevision: f20a184f75abce16866ee782ff5ded39b24022b5a1af711e48190d146e96c2e4
---

En `Agent`, pasa el modelo que devuelve el proveedor como `model`. Puedes pasar un objeto de revisión independiente como `reviewer`. Consulta los [requisitos del modelo y orden de selección del revisor](python-models.md) en la referencia de Core.

## Crear un proveedor

Las funciones auxiliares para proveedores están en `agent_inside.providers`.

| Llamada | Entrada obligatoria | Valor devuelto |
| --- | --- | --- |
| `create_openai(client)` | Cliente asíncrono de OpenAI | Proveedor con chat y `decision_model(model)`. |
| `create_google(client)` | Cliente asíncrono de Google | Proveedor con chat y `decision_model(model)`. |
| `chat(create, model=...)` | Invocable de Chat Completions e ID de modelo | Adaptador de chat. |
| `decision(resource, model=...)` | Recurso de Decisions e ID de modelo | Revisor de opciones. |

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

Verifica las llamadas a funciones y las respuestas de revisión en tu endpoint. Las respuestas tipadas también requieren compatibilidad con JSON Schema. Comprueba los formatos de archivo, los informes de uso y la cancelación en cada endpoint. La compatibilidad con chat no garantiza que haya un endpoint de Decisions.

Las [pruebas de transporte](../../test/providers.py) usan SDK oficiales con respuestas locales.

## Compatibilidad con endpoints de decisión

Usa `create_openai(client).decision_model(id)` con endpoints de Decisions compatibles con OpenAI, incluido Vercel AI Gateway. Usa un cliente asíncrono para admitir la cancelación.

## Proveedores personalizados

### Probar un proveedor sin clave de API

Este ejemplo sin conexión funciona sin cuenta del proveedor. Responde a una pregunta fija y rechaza todas las propuestas al revisarlas.

```python
from agent_inside import Agent, memory_storage

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

storage = memory_storage()
answer = await Agent(Hours()).run("When do you close?", storage=storage)
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### Implementar `generate` y `review`

| Argumento | Quién lo usa | Significado |
| --- | --- | --- |
| `question` | Ambos | Mensaje actual del usuario. |
| `system` | Ambos | Instrucciones para esta llamada. |
| `history` | Ambos | Conversación y resultados de herramientas en orden. |
| `files` | Ambos, opcional | [Adjuntos](../python/agent.md#attach-images-and-pdfs), vacío por defecto. |
| `tools` | `generate` | Cada herramienta disponible tiene `description` e `inputSchema`. Solo las de lectura incluyen `outputSchema`. |
| `output` | `generate`, opcional | Esquema de respuesta solicitado. Se omite para texto normal. |
| `proposal` | `review` | Propuesta que se va a evaluar. |
| `description` | `review` | Descripción proporcionada para la revisión. |
| `brief`, `verdict_request` | Revisión ampliada | Contexto adicional e instrucciones para el veredicto, si se admiten. |

Las entradas del diálogo pueden incluir `previousReads`, una lista de pares `call` y `result` de consultas anteriores. Consérvalos junto con la pregunta original, separados de los datos que respaldan la respuesta actual.

Al conectar un proveedor real, reenvía las instrucciones del sistema, la pregunta, el historial y los [archivos](../python/agent.md#attach-images-and-pdfs) en cada llamada pertinente. Excluye los datos privados de la aplicación de las solicitudes al modelo.

| Método | Valor devuelto |
| --- | --- |
| `generate` | `{"text": "..."}` o `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`. Presenta solo las herramientas proporcionadas. Si se incluye `output`, coloca en `text` el JSON que se ajuste a ese esquema. |
| `review` | El veredicto que solicita `system` para la propuesta y su descripción. Devuelve `None` si falla la revisión. Aunque la propuesta se acepte, sigue siendo necesaria la aprobación humana que corresponda. |

Devuelve cada valor junto con el total de tokens de esa llamada. Usa `None` si se desconoce el consumo. Los adaptadores integrados siguen devolviendo un entero o `None`. Consulta `result.usage` en el resultado del agente para obtener el desglose disponible. Si el turno tiene un presupuesto y falta un dato de consumo necesario, se detiene. Deja que la cancelación de tareas se propague a través del cliente asíncrono. Consulta los [casos de prueba con un proveedor simulado](../../test/model.py).
