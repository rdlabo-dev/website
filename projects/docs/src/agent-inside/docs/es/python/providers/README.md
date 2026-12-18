---
title: "Elegir una conexión"
sourceRevision: 6e371b72852323fad231f2ff12265f79737136a76af6401cf9fd7b505db4bb49
---

Conserva las [mismas herramientas](../tools.md) al cambiar de modelo. Usa el adaptador de Chat Completions si el endpoint es compatible o implementa `generate` y `review` para tu propio transporte.

## Conectar un modelo de Chat Completions

Seleccione [Instalar el extra de `chat`](../README.md) y establezca `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` en el servidor. Transfiera la conexión a `Agent(model=model, tools=[tables])`, tal como se indica en [consulta de mesas](../README.md). Las solicitudes en vivo pueden generar costos adicionales.

```python
import os
from agent_inside.providers import openai_compatible

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
```

El modelo debe admitir llamadas a funciones, la selección obligatoria de una función y `parallel_tool_calls=False`. Cada revisión usa una solicitud independiente con los criterios del entorno de ejecución. Configura `reviewer="another-model-id"` para revisar con otro modelo en el mismo punto de conexión. Usa una URL raíz HTTPS de confianza para API e incluye la versión. El adaptador añade `/chat/completions`.

Consulte [Campos de resultados y su uso](../api.md#result) para conocer el número de tokens y el costo relacionado con ellos.

## Progreso y revisión independiente

Para puntos finales separados, se deben pasar dos proveedores a `Agent(model=primary, reviewer=judge)`. Solo se deben enviar la conversación y las pruebas a un revisor autorizado. Para reutilizar las conexiones HTTP, se debe pasar `client=` junto con un `httpx.AsyncClient` propio de la aplicación a `openai_compatible`. Se debe cerrar ese cliente en la aplicación después de que todas las operaciones hayan terminado. Sin un cliente, el adaptador crea y cierra uno por solicitud.

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    agent = Agent(model=model, reviewer=reviewer)
    async for event in agent.stream(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

Solo el último evento del flujo contiene el resultado definitivo. Los eventos anteriores exponen metadatos de progreso. Usa `contextlib.aclosing` si puedes interrumpir la iteración antes de tiempo. La cancelación de una tarea de Python sigue lanzando `CancelledError`. Para correlacionar una ejecución recuperada, vuelve a pasar el mismo valor opaco y de confianza para `run_id`. Mantén separada la identidad de la operación. Busca `interrupted` en `status` si se necesita confirmación o consulta `error` si falla el proveedor. El detalle de `finish_reason` sigue disponible. Consulta `error_code` y `retry_after_ms` para obtener más información.

## Implementar el proveedor

Ambos métodos pueden ser sincrónicos o asincrónicos. Tu adaptador llama al modelo y convierte su respuesta en valores del tipo Python.

- `generate(question, *, tools, history, tier, system)` recibe los herramientas ofrecidas, ordenadas por nombre. Asigna la mapa `tier` a tu modelo y pasa las instrucciones, la conversación y las herramientas a él. Devuelve una propuesta como `{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` o `{"text": "12 red bottles"}`. El tiempo de ejecución ejecuta las llamadas aceptadas y proporciona sus resultados en `history` en la próxima generación.
- `review(question, proposal, *, tools, history, rubric)` recibe una llamada de **Uno** (con número `{"name": "stock", "args": {"sku": "red"}}`) o una respuesta de `{"text": "..."}`. Verifique esto con las preguntas, las reglas y las pruebas disponibles. Devuelva `"accept"` o proporcione una corrección, como `"retry"`. Reserve `"arguments"` para las llamadas futuras. El [ejemplo de SQLite](../examples.md) siempre acepta sus propuestas fijas. Un adaptador en funcionamiento necesita una revisión independiente. El mapa `tools` solo contiene las herramientas disponibles en este paso. Las lecturas anotadas incluyen `outputSchema`.

Para limitar el número de tokens, se debe envolver cada generación en `Metered(value, tokens)` desde `agent_inside`. Sin un conteo completo, el número total de tokens es desconocido. Consulte el [Referencia vinculante](../../../runtime/README.md#use-the-installed-python-wheel) para obtener información sobre los tipos de datos de entrada, los veredictos, los precios, los fallos del proveedor y las rondas anteriores.
