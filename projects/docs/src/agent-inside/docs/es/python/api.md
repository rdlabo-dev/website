---
title: "Python Agent API"
sourceRevision: cdf7d02809a5397b2a84f29dd19529a1e6d6d0cb5cfb80ef0df93f2035b748ba
---

Para empezar con un ejemplo ejecutable, prueba la [consulta de mesas](README.md#ask-about-a-table).

## Agent

```python
from agent_inside import Agent

agent = Agent(model, reviewer=None, tools=(), actions=(), proposals=(),
              approve=None, contract_version=None, enabled=None, storage=None)
```

Solo `model` admite el paso por posición. Pasa un [Modelo de Chat Completions](providers/README.md) o un [proveedor personalizado](providers/README.md#implement-the-provider). Por defecto, el modelo revisa las propuestas. Pasa `reviewer` para usar un proveedor distinto. `Agent(None)` puede reanudar un diario sin inferencia y lanza `TypeError` si se requiere generación.

- `tools` registra [funciones de lectura](tools.md). Vincula cada función a los servicios autorizados para el solicitante.
- `enabled(name, context)` puede ser síncrona o asíncrona. Devuelve el valor literal `True` para ofrecer la herramienta y permitir su ejecución. Comprueba el acceso al registro concreto en el manejador.
- `actions` registra escrituras y `proposals` registra [borradores](tools.md#draft-a-change). Los nombres deben ser únicos entre todas las colecciones.
- `storage` permite usar [hilos persistentes](conversations.md#recover-after-a-restart) con bloqueo a cargo del host.
- `approve(name, args)` debe devolver `True` para que una escritura no versiónada pueda ejecutarse.
- Si `contract_version` es una cadena no vacía, cada acción acepta `expected_version` solo como argumento con nombre. Usa [`approve(pending)` y un diario de operaciones](confirmation.md) para verificar la vista previa exacta.

## authorized_tools

`authorized_tools(requirements, *, current, scopes)` selecciona funciones a partir de un mapa que asocia cada función a una lista no vacía de permisos. El solicitante debe tener todos los permisos necesarios tanto por su pertenencia actual como por el alcance de sus credenciales. Usa el resultado para `Agent(..., tools=...)` o para [servidor MCP](mcp.md).

## Agent.run

```python
result = await agent.run(question, context=None, output=None, max_steps=5, routing=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

Por favor, envíe una pregunta en forma de texto. Todos los demás argumentos son solo palabras clave.

| Opción | Finalidad |
| --- | --- |
| `context` | Servicios del host para esta ejecución. Un parámetro `context` que solo admita argumentos por nombre en una herramienta, vista previa o función de aprobación recibe este valor. |
| `output` | Un [tipo de resultado público](tools.md#validate-a-read-result) para la respuesta final del modelo. |
| `prior` | Proporciona los pares `(question, answer)` anteriores de esta conversación. |
| `max_steps`, `max_tokens`, `max_parallel_reads` | Limita los pasos, el uso de tokens y las lecturas simultáneas. Para contabilizar los tokens, los proveedores deben medir su consumo. |
| `routing`, `steering` | Configura la selección del modelo o aporta correcciones durante la ejecución. Consulta [Protocolo del SDK](../../runtime/README.md#use-the-installed-python-wheel). |
| `operation`, `journal` | Reutiliza el mismo ID de operación y el mismo diario para [recuperar una respuesta perdida](../../runtime/README.md#recover-a-lost-write-response). |
| `budget` | Reserva y liquida cargos en una [cuenta de la aplicación](../../runtime/README.md#reserve-and-settle-a-private-test-account). |
| `on_event`, `run_id` | Observa los avances y relaciona los eventos entre sí. Un ID de ejecución identifica una invocación. Utiliza `operation` para recuperar escrituras. |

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

## Agent.stream

Se debe iterar con `async for event in agent.stream(question, **options)`. Se deben utilizar las mismas opciones que en `run`, excepto `on_event`. Solo `run.completed` lleva el resultado final, `event["result"]`. Cerrar el iterador cancela el trabajo que aún no se ha completado. Ver el [Ejemplo de progreso](providers/README.md#progress-and-independent-review).

## Agent.handle

Con Starlette instalado, devuelve `await agent.handle(request, context=shop)` desde una ruta POST autenticada. Envía un objeto JSON que solo contenga una cadena `message`. El adaptador rechaza los cuerpos de más de 1 MiB y los campos adicionales. Elige SSE con `Accept: text/event-stream`. Solo el último evento contiene la respuesta.

Para obtener un resultado tipado, proporciona `output` y una función síncrona `serialize` que seleccione un diccionario público. El [ejemplo de inventario](../../examples/python/screen.py) muestra la misma tarjeta de existencias en ambos formatos. Para mostrar un borrador, pasa `serialize_proposal=lambda draft: draft["args"]` solo si todos los argumentos son públicos. En caso contrario, selecciona campos individuales. Por defecto, ningún valor del borrador sale del servidor. El host gestiona la autenticación, los límites de frecuencia y el análisis de solicitudes específico de la aplicación. Si personalizas el cuerpo de la solicitud, usa directamente `run` o `stream`.

## Resultado

Comprueba `result.status` antes de mostrar `result.text`. Una confirmación pendiente tiene estado `interrupted` y su `finish_reason` vale `confirmation_required`. En caso de error, revisa `finish_reason`, `error_code` y `retry_after_ms`. Usa `run_id` para asociar el resultado con los eventos de progreso.

Lea los valores de `input_tokens`, `output_tokens`, `total_tokens` y `cost`, que se encuentran en `result.usage`. Si falta algún valor (`None`), significa que esa cantidad no está disponible.

Cada entrada de `result.usage.calls` indica la etapa, los tokens y, si se conoce, el importe en USD como cadena decimal. `result.trace` contiene los eventos de ejecución en orden. Mantén estos datos en el servidor.
