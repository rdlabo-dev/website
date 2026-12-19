---
title: "Python Agent API"
sourceRevision: 0080293febec8005b16fd6ddc8f55d19016a97f1b9d6c958a3fd89857f33f663
---

Prueba el ejemplo ejecutable de [consulta de mesas](README.md#ask-about-a-table). El [índice generado de la API](reference.md) reúne todas las importaciones públicas.

## Agent

```python
from agent_inside import Agent

agent = Agent(model, tools=(),
              approve=None, contract_version=None)
```

Solo `model` admite paso por posición. Usa un [modelo de Chat Completions](providers/README.md) o un [proveedor personalizado](providers/README.md#implement-the-provider). Su método `review` revisa propuestas. `Agent(None)` puede reanudar un diario sin inferencia y lanza `TypeError` si hace falta generar contenido.

- `tools` registra [funciones de lectura](tools.md), escrituras y borradores juntos. Vincula cada uno a los servicios autorizados para el solicitante.
- Define `enabled` en `@tool`. El predicado síncrono o asíncrono recibe el contexto privado. Devuelve el literal `True` para mostrar la herramienta y permitir su ejecución. Comprueba el acceso al registro concreto en el controlador.
- Las funciones simples son lecturas. Marca las escrituras con `@tool(kind=ToolKind.ACTION)` y los [borradores](tools.md#draft-a-change) con `@tool(kind=ToolKind.PROPOSAL)`. Cada nombre debe ser único.
- `agent.threads(store)` devuelve un agente nuevo para [hilos persistentes](conversations.md#recover-after-a-restart) con bloqueo a cargo del host.
- `approve(name, args)` debe devolver `True` para que una escritura no versiónada pueda ejecutarse.
- Si `contract_version` es una cadena no vacía, cada acción acepta `expected_version` solo como argumento con nombre. Usa [`approve(pending)` y un diario de operaciones](confirmation.md) para verificar la vista previa exacta.

## Agent.run

```python
result = await agent.run(question, context=None, instructions=None, output=None,
                         max_steps=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

Por favor, envíe una pregunta en forma de texto. Todos los demás argumentos son solo palabras clave.

| Opción | Finalidad |
| --- | --- |
| `context` | Servicios del host para esta ejecución. El parámetro `context` de una herramienta, vista previa o función de aprobación recibe este valor si solo se pasa por nombre. |
| `instructions` | Texto de confianza para generar y revisar solo en este turno. Mantén los servicios privados en `context`. |
| `output` | [Tipo de resultado público](tools.md#validate-a-read-result) para la respuesta final del modelo. |
| `prior` | Proporciona los pares `(question, answer)` anteriores de esta conversación. |
| `max_steps`, `max_tokens`, `max_parallel_reads` | Limita pasos, consumo de tokens y lecturas simultáneas. El proveedor debe medir el consumo para contabilizar tokens. |
| `steering` | Aporta correcciones durante la ejecución. Consulta el [protocolo del SDK](../../runtime/README.md#use-the-installed-python-wheel). |
| `operation`, `journal` | Reutiliza el ID de operación y el diario para [recuperar una respuesta perdida](../../runtime/README.md#recover-a-lost-write-response). |
| `budget` | Reserva y liquida cargos en una [cuenta de la aplicación](../../runtime/README.md#reserve-and-settle-a-private-test-account). |
| `on_event`, `run_id` | Observa el progreso y relaciona eventos. Un ID de ejecución identifica una invocación. Usa `operation` para recuperar escrituras. |

Cada turno admite por defecto cinco intentos de generación, incluidos borradores, correcciones y reintentos de transporte. Define `max_steps=0` para omitir llamadas al modelo. Aún puedes reanudar una aprobación guardada. El máximo es `2**32 - 1`.

## Lecturas paralelas

Cada paso del modelo permite una lectura por defecto. Si dependías del valor anterior de dos, pasa `max_parallel_reads=2` a `agent.run()`. Elige un entero positivo de hasta `2**53 - 1` que tus servicios puedan asumir. Solo se ejecutan juntas lecturas independientes. El entorno valida todo el lote antes de enviarlo. Un lote excesivo consume un paso sin ejecutar nada.

## Respuestas estructuradas

```python
from typing import TypedDict

class StockCard(TypedDict):
    sku: str
    available: int

async def inventory_card(agent, shop):
    result = await agent.run("How many red bottles?", context=shop, output=StockCard)
    return result.output
```

El modelo recibe instrucciones en JSON. Si el JSON no es válido o no coincide con el esquema, se usan los pasos y tokens restantes para pedir una corrección antes de la revisión. Si se agotan, comprueba `finish_reason`. La respuesta no válida nunca se incorpora al historial. Si antes capturabas `ValueError` para reintentar una respuesta mal formada, elimina ese bucle. Una respuesta correcta conserva el JSON en `text` y el valor analizado en `output`. Las interrupciones de aprobación y los comprobantes de escritura de la aplicación no tienen una respuesta estructurada del modelo. Comprueba el motivo de finalización. Validar la estructura no basta para verificar un dato de negocio.

Usa [un hilo](conversations.md) para conservar las respuestas completas en turnos posteriores.

## Agent.run_streamed

Itera con `async for event in agent.run_streamed(question, **options)`. Usa las opciones de `run` salvo `on_event`. Solo `run.completed` contiene el `event["result"]` final. Cerrar el iterador cancela el trabajo pendiente. Consulta el [ejemplo de progreso](providers/README.md#progress-and-independent-review).

## Agent.handle

Con Starlette instalado, devuelve `await agent.handle(request, context=shop)` desde una ruta POST autenticada. Envía un objeto JSON que solo contenga una cadena `message`. El adaptador rechaza los cuerpos de más de 1 MiB y los campos adicionales. Elige SSE con `Accept: text/event-stream`. Solo el último evento contiene la respuesta.

Para un resultado tipado, proporciona `output` y una función síncrona `serialize` que seleccione un diccionario público. El [ejemplo de inventario](../../examples/python/screen.py) muestra la misma tarjeta en ambos formatos. Para mostrar un borrador, pasa `serialize_proposal=lambda draft: draft["args"]` solo si todos los argumentos son públicos. En caso contrario, selecciona campos concretos. Por defecto ningún valor del borrador sale del servidor. El host gestiona la autenticación, los límites de frecuencia y el análisis específico de solicitudes. Para cuerpos personalizados, usa directamente `run` o `run_streamed`.

## Resultado

Comprueba `result.status` antes de mostrar `result.text`. Una confirmación pendiente tiene estado `interrupted` y su `finish_reason` vale `confirmation_required`. En caso de error, revisa `finish_reason`, `error_code` y `retry_after_ms`. Usa `run_id` para asociar el resultado con los eventos de progreso.

Lea los valores de `input_tokens`, `output_tokens`, `total_tokens` y `cost`, que se encuentran en `result.usage`. Si falta algún valor (`None`), significa que esa cantidad no está disponible.

Cada entrada de `result.usage.calls` indica la etapa, los tokens y, si se conoce, el importe en USD como cadena decimal. `result.trace` contiene los eventos de ejecución en orden. Mantén estos datos en el servidor.
