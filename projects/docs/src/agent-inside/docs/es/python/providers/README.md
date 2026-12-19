---
title: "Elegir una conexión"
sourceRevision: 193f856a665f2368d66f614e8f72348116dc377df8d9a03315f42b7d3e446b7b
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

Con endpoints separados, vincula generación y revisión a sus respectivos proveedores. Envía la conversación y las pruebas solo a un revisor autorizado. Para reutilizar conexiones HTTP, pasa `client=` con un `httpx.AsyncClient` de tu aplicación a `openai_compatible`. Cierra ese cliente en la aplicación al finalizar todas las ejecuciones. Sin cliente, el adaptador crea y cierra uno por solicitud.

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    class Provider:
        generate = model.generate
        review = reviewer.review

    agent = Agent(Provider())
    async for event in agent.run_streamed(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

Solo el último evento del flujo contiene el resultado definitivo. Los eventos anteriores exponen metadatos de progreso. Usa `contextlib.aclosing` si puedes interrumpir la iteración antes de tiempo. La cancelación de una tarea de Python sigue lanzando `CancelledError`. Para correlacionar una ejecución recuperada, vuelve a pasar el mismo valor opaco y de confianza para `run_id`. Mantén separada la identidad de la operación. Busca `interrupted` en `status` si se necesita confirmación o consulta `error` si falla el proveedor. El detalle de `finish_reason` sigue disponible. Consulta `error_code` y `retry_after_ms` para obtener más información.

## Implementar el proveedor

Ambos métodos pueden ser síncronos o asíncronos. Tu adaptador llama al modelo y convierte la respuesta en valores de Python. Las instrucciones del host para cada turno se incluyen en `system` y `rubric["instructions"]`. Sepáralas de los mensajes del usuario.

- `generate(question, *, tools, history, tier, system)` recibe las herramientas ofrecidas por nombre. Declara el parámetro opcional `max_parallel_reads` solo por nombre para recibir el límite del entorno. Con límite uno, el adaptador integrado de Chat Completions solicita llamadas en serie. Asocia `tier` con tu modelo y pásale instrucciones, conversación y herramientas. Devuelve una propuesta como `{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` o `{"text": "12 red bottles"}`. El entorno ejecuta las llamadas aceptadas y aporta sus resultados en `history` en la siguiente generación.
- `review(question, proposal, *, tools, history, rubric)` recibe **una** llamada ( `{"name": "stock", "args": {"sku": "red"}}`) o una respuesta de `{"text": "..."}`. Verifique esto con las preguntas, las reglas y las pruebas disponibles. Devuelva `"accept"` o proporcione una corrección, como `"retry"`. Reserve `"arguments"` para las llamadas. Un adaptador en funcionamiento necesita una revisión independiente. El mapa `tools` solo contiene las herramientas disponibles en este paso. Las lecturas anotadas incluyen `outputSchema`.

Para elegir nivel el proveedor puede implementar `classify(question)`. El entorno omite la clasificación durante la recuperación y al agotarse el presupuesto del turno. Define precios fijos por nivel en `provider.rates`.

Para limitar tokens, envuelve cada clasificación, generación y revisión en `Metered(value, tokens)` de `agent_inside`. Sin recuentos completos se desconoce el total. Consulta la [referencia del SDK](../../../runtime/README.md#use-the-installed-python-wheel) para tipos de entrada, dictámenes, precios, fallos del proveedor y turnos anteriores.
