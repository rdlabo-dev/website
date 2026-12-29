---
title: "Agentes (Python)"
sourceRevision: 836e52e5d79d5900ea16b3a1cb0a86547c66d88b2c1945eed48d9a23cc36179a
---

Agent Inside incorpora un [Agent Harness](../concepts/agent-loop.md).

Agent Harness coordina el modelo y las herramientas al procesar una petición. Veamos qué ocurre al preguntar «¿Hay mesa para cuatro esta noche?».

1. El agente envía al modelo el mensaje del usuario y las definiciones de herramientas disponibles.
2. El modelo elige la herramienta de disponibilidad `tables` y propone los argumentos `guests=4`.
3. El agente comprueba el acceso y valida los argumentos según el esquema de la herramienta. Ejecuta `tables` y envía el resultado `['19:00', '20:00']` al modelo.
4. El modelo usa el resultado para responder «Tenemos mesas a las 19:00 y a las 20:00».

Si el modelo necesita otra herramienta, el agente repite el proceso. Este ciclo de preguntar al modelo qué hacer y ejecutar las herramientas elegidas es el bucle del agente.

Agent Inside ejecuta el bucle por ti. Pasa un modelo y [la herramienta `tables`](README.md#define-a-tool) a `Agent`.

```python id=agent-create-agent
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

client = AsyncOpenAI()
model = create_openai(client)("gpt-4.1")
agent = Agent(model, tools=[tables])
```

Ejecuta los ejemplos que usan `await` en el manejador asíncrono de tu aplicación. Al terminar, cierra el cliente con `await client.close()`. Esta guía explica cómo configurar `Agent`, ejecutar el agente y continuar una conversación.

## Configurar un agente

| Argumento | Finalidad | En este ejemplo |
| --- | --- | --- |
| `model` | Proponer llamadas y convertir sus resultados en respuestas | Usar el modelo de `create_openai()` |
| `tools` | Registrar las herramientas que puede usar el agente | Registrar `tables` para consultar la disponibilidad |
| `limits` | [Limitar los pasos](#limit-steps-per-question) por pregunta | Mantener el valor predeterminado de cinco |
| `router` | [Elegir un clasificador](#route-questions-by-difficulty) para una configuración de tres niveles | Omitirlo si se usa un solo modelo |
| `version` | Verificar que el contrato de la herramienta siga coincidiendo al reanudar una operación guardada | Omitirlo en consultas. Definirlo para [cambios de reserva](approval.md#request-approval-in-chat) |
| `logger` | Registrar llamadas a modelos y herramientas | [Activar el registro](#log-calls-and-token-usage) según sea necesario |

## Ejecutar el agente

Llama a `agent.run()` cada vez que llegue un mensaje del usuario. Para continuar la conversación, pasa el `thread_id` del resultado anterior.

Supón que se suman dos amigos después de consultar la disponibilidad para cuatro.

> Usuario — ¿Hay mesa para cuatro esta noche?
>
> Agente — Tenemos mesas a las 19:00 y a las 20:00.
>
> Usuario — ¿Y para seis?
>
> Agente — Tenemos mesa para seis a las 20:00.

Así se representa el intercambio en código.

```python id=agent-conversation
messages = ["Can you seat four tonight?", "What about six?"]
thread_id: str | None = None

for message in messages:
    reply = await agent.run(message, storage=storage, thread_id=thread_id)
    thread_id = reply.thread_id
    if reply.status == "completed":
        print(reply.output)
```

Un hilo es una conversación. En la primera llamada, `thread_id` vale `None` y el SDK crea un hilo. La segunda usa el ID de la primera respuesta. Así el modelo interpreta «¿Y para seis?» como una pregunta sobre la disponibilidad de esta noche.

El bucle `for` simula el envío de mensajes del usuario. En una aplicación de chat, ejecuta el cuerpo del bucle cada vez que llegue un mensaje.

Un turno empieza con el mensaje del usuario y termina con la respuesta del agente. Esta conversación tiene un hilo y dos turnos. En cada turno se ejecuta el bucle anterior.

| Argumento de `agent.run()` | Valor |
| --- | --- |
| `storage` | El mismo almacenamiento de conversaciones en ambas llamadas |
| `thread_id` | `None` en la primera llamada y después el ID del hilo de la primera respuesta |

### Seguir el bucle del agente

Llama a `agent.stream()` para seguir la pregunta durante el bucle. El flujo informa del progreso y puede mostrar al usuario el borrador mientras el modelo lo escribe.

```diff id=agent-progress
-     reply = await agent.run(message, storage=storage, thread_id=thread_id)
+     streamed = agent.stream(message, storage=storage, thread_id=thread_id)
+     draft = ""
+     async for event in streamed.stream:
+         if event["type"] == "progress":
+             print(message, event["stage"], event.get("description", ""))
+             continue
+         draft = "" if event["type"] == "reset" else draft + event["text"]
+         print(draft)
+     reply = await streamed.result
```

Añade cada fragmento `text` al borrador. Si el modelo inicia una llamada tras escribir una introducción, `reset` borra ese borrador. Sustitúyelo por el resultado final al terminar el turno. Si falla el turno, descártalo.

Para «¿Y para seis?», una sola llamada a `tables` produce esta secuencia.

| Etapa | Qué hace el agente |
| --- | --- |
| `generate` | Envía al modelo la pregunta y herramientas disponibles y pide el siguiente paso |
| `tool` | Transmite o construye la llamada a la herramienta elegida |
| `read` | Llama a `tables` para consultar la disponibilidad |
| `generate` | Envía el resultado al modelo y solicita una respuesta |

En la primera etapa `generate`, el modelo propone llamar a `tables` con `guests=6`. En la segunda convierte `['20:00']` en una respuesta.

Si sales antes de tiempo de un bucle `async for`, llama a `await streamed.close()`. Esta llamada descarta los eventos sin leer, cancela el turno si sigue en curso y espera a que se liberen los recursos. Si el turno ya terminó, aún puedes esperar a que se resuelva `streamed.result`.

### Recuperar una conversación

Cuando el usuario vuelva a abrir el chat, llama a `agent.restore()` para recuperar el [historial](../reference/python-storage.md#what-restore-returns).

```python id=agent-restore
if thread_id:
    saved = await agent.restore(thread_id, storage=storage)
    for message in saved.history:
        speaker = "User" if message["role"] == "user" else "Agent"
        print(speaker, message["content"])
```

El campo `history` contiene preguntas y respuestas en orden cronológico. Usa `role` para elegir la burbuja del interlocutor y `content` para el texto.

El método `agent.restore()` no llama al modelo ni a herramientas. Los horarios reflejan la disponibilidad al preguntar.

Para continuar, pasa el mismo almacenamiento e ID de hilo a `agent.run()`. El historial se carga automáticamente.

### Dejar que el modelo elija la herramienta

Haz que el mismo chat responda «¿Para cuántas personas es la reserva B42?». Define `get_booking` para consultar la reserva del usuario autenticado. En el ejemplo, U1 reservó una mesa para dos con el código B42.

El modelo extrae el ID de reserva de la pregunta. La aplicación pasa el ID y los permisos del usuario autenticado a la herramienta mediante `context`.

```python id=agent-get-booking
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

context: Context = Context("U1", "readonly")

from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID"""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}
```

Registra `tables` y `get_booking` y pregunta para cuántas personas es la reserva.

```python id=agent-booking-agent
booking_agent = Agent(model, tools=[tables, get_booking])
booking_reply = await booking_agent.run("How many guests are on booking B42?", context=context, storage=storage)
if booking_reply.status == "completed":
    print(booking_reply.output)
```

El agente responde «La reserva B42 es para dos personas». Prueba las preguntas de disponibilidad anteriores con el mismo agente. El modelo propone llamadas distintas según la pregunta.

| Pregunta del usuario | Herramienta propuesta | Argumentos |
| --- | --- | --- |
| ¿Hay mesa para cuatro esta noche? | `tables` | `guests=4` |
| ¿Y para seis? | `tables` | `guests=6` |
| ¿Para cuántas personas es la reserva B42? | `get_booking` | `booking_id="B42"` |

Tu aplicación no necesita analizar cada pregunta y dirigirla a una función.

## Ampliar el agente

Supón que el usuario elige cuatro personas en la pantalla de reserva. ¿Debe la herramienta usar siempre cuatro o debe el modelo interpretar la pregunta según esa selección?

| Argumento | Finalidad | Ejemplo en la pantalla de reserva |
| --- | --- | --- |
| [`context`](tools.md#2-pass-app-data-through-context) | Pasar a la herramienta valores decididos por la aplicación | Consultar la disponibilidad para cuatro personas exactamente |
| `instructions` | Indicar al modelo cómo decidir | Tomar la cantidad seleccionada como punto de partida para los cambios |
| [`time_zone`](../reference/context.md#local-time) | Dar al modelo la fecha, la hora y el día de la semana locales | Interpretar «mañana» en la zona horaria del establecimiento |
| `ephemeral` | Dar al modelo información para esta pregunta | Usar la selección de cuatro para interpretar «¿Y si vienen dos más?» |

### Dar instrucciones al modelo

Usa `instructions` para fijar reglas para el modelo. Por ejemplo, indica qué hacer si no está claro el número de personas.

```python id=agent-instructions
instructions = (
    "Use the party size selected on the booking screen as the starting point for changes. "
    "If the party size is unclear, ask the user."
)
answer = await agent.run("What time can you seat us tonight?", storage=storage, instructions=instructions)
if answer.status == "completed":
    print(answer.output)
```

> ¿Cuántas personas son?

La pregunta no indica cuántas personas son y el modelo no ha visto la selección de la pantalla, así que pregunta.

### Dar al modelo información de la aplicación

El usuario elige cuatro personas y pregunta «¿A qué hora hay mesa esta noche si vienen dos más?». Pasa la selección actual en `ephemeral` para que el modelo calcule la cantidad.

```python id=agent-ephemeral
selected = await agent.run(
    "What time can you seat us tonight if two more join us?",
    storage=storage, instructions=instructions, ephemeral={"guests": 4},
)
if selected.status == "completed":
    print(selected.output)
```

> Tenemos mesa para seis a las 20:00.

El modelo suma dos a los cuatro seleccionados y propone llamar a `tables` con `guests=6`. La pantalla de reserva sigue mostrando cuatro.

Si siempre hay que consultar el número exacto confirmado en pantalla, inclúyelo en `context` y léelo dentro de la herramienta.

El SDK no envía `context` directamente al modelo. Usa `context` para valores que decide la aplicación y `ephemeral` para información que el modelo deba interpretar en este turno. Vuelve a enviar la selección si la siguiente pregunta la necesita.

### Adjuntar imágenes y PDF

Averigua el nombre de un plato comparando una foto con el menú. Pasa la foto y el PDF del menú juntos en `files` al llamar a `agent.run()`.

Valida los tipos y tamaños de los archivos en la aplicación. Comprueba que todos los modelos que respondan a preguntas [admitan los formatos](../reference/python-inputs.md#check-file-support-before-sending).

Tanto `photo_bytes` como `menu_pdf` contienen los datos originales de los archivos como valores de Python de tipo `bytes`.

```python id=agent-attachments
from agent_inside import Attachment

files: list[Attachment] = [
    {"media_type": "image/jpeg", "data": photo_bytes},
    {"media_type": "application/pdf", "data": menu_pdf, "filename": "menu.pdf"},
]
match = await agent.run("Which menu item matches the photo?", storage=storage, files=files)
if match.status == "completed":
    print(match.output)
```

> El plato de la foto coincide con la pizza Margarita del menú.

El hilo no guarda adjuntos. Para volver a preguntar por la foto, adjúntala a la siguiente pregunta.

### Obtener una respuesta tipada

Para rellenar un campo de selección con el nombre del plato, especifica un esquema en `output`. Así podrás leer el nombre del resultado. Modifica la llamada anterior para que `dish_name` pueda valer `None` si no hay coincidencia.

```python id=agent-structured-output
from pydantic import BaseModel, ConfigDict

class MenuMatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dish_name: str | None

dish = await agent.run(
    "Which menu item matches the photo? Return null for the name if none match.",
    files=files, output=MenuMatch, storage=storage,
)
if dish.status == "completed" and isinstance(dish.output, MenuMatch):
    print(dish.output.dish_name or "No match")
```

Si hay coincidencia, podrías ver `Margherita`. También puedes usar `output` en preguntas de texto sin adjuntos.

## Elegir un modelo para la tarea

Los ajustes siguientes son opcionales. Parte del agente de disponibilidad del principio de esta guía. Usa `model` para cambiar de proveedor y, si usas varios niveles, `router` para elegir el modelo que clasifica cada pregunta.

### Cambiar de proveedor

Mantén `tables` registrada y cambia el modelo. Para usar Google, instala `google-genai` y configura la variable de entorno `GEMINI_API_KEY`.

```python id=agent-provider
from google import genai
from agent_inside.providers import create_google

google_client = genai.Client().aio
gemini = create_google(google_client)("gemini-2.5-flash")
alternate = Agent(gemini, tools=[tables])
answer = await alternate.run("Can you seat four tonight?", storage=storage)
```

### Enrutar preguntas según la dificultad

Consultar la disponibilidad requiere menos planificación que organizar una cena según horarios y presupuestos. Configura tres niveles en `model` para que el agente elija un modelo por pregunta. Esto se llama enrutamiento. Registra [las dos herramientas del ejemplo anterior](#let-the-model-choose-between-tools).

```python id=agent-routing
openai = create_openai(client)
routed = Agent({
    "routine": openai("gpt-4.1-nano"),
    "reasoning": openai("gpt-4.1-mini"),
    "advanced": openai("gpt-4.1"),
}, router=gemini, tools=[tables, get_booking])

await routed.run(
    "When can you seat us tonight if two more join booking B42?",
    context=context, storage=storage,
)
await google_client.aclose()
```

El modelo `gemini` del ejemplo anterior clasifica cada pregunta por dificultad. Durante la clasificación solo ve la pregunta actual. El historial de conversación, los adjuntos y las definiciones de herramientas quedan fuera de este paso.

| Nivel | Tarea habitual | Ejemplo de pregunta |
| --- | --- | --- |
| `routine` | Consultar un dato | ¿Hay mesa para cuatro esta noche? |
| `reasoning` | Comparar resultados o usar uno en otra consulta | ¿A qué hora hay mesa esta noche si se suman dos personas a la reserva B42? |
| `advanced` | Planificar con varias restricciones | Planifica tres cenas sin salirte del presupuesto y respetando las preferencias de todos. |

Supón que el clasificador asigna la segunda pregunta a `reasoning`.

1. `gpt-4.1-mini` propone `get_booking` y el agente consulta el número de personas de la reserva B42.
2. Al saber que B42 es para dos, el mismo modelo propone llamar a `tables` con `guests=4`.
3. El modelo usa el resultado para contestar «Tenemos mesa para cuatro a las 19:00 o a las 20:00».

Si una propuesta requiere correcciones, el agente puede subir de nivel durante el turno. Consulta las reglas de [selección de modelos](../reference/python-models.md#how-the-sdk-selects-a-model).

El agente clasifica cada pregunta nueva, incluso en el mismo hilo. La llamada adicional cuenta para el [presupuesto de tokens](#set-a-token-budget).

Si usas un solo modelo, este procesa directamente cada pregunta. Si configuras tres niveles, puedes pasar un modelo ligero independiente como `router`. Solo se usa para clasificar las preguntas. Si lo omites, el modelo `routine` se encarga de la clasificación. El modelo `routine` también comprime el historial.

[Proveedores y enrutamiento](../reference/python-models.md)

## Gestionar la ejecución del agente

Incluso una consulta de disponibilidad puede requerir llamadas distintas al modelo para elegir una herramienta y generar la respuesta. Empieza midiendo los tokens de una pregunta.

### Registrar las llamadas y el consumo de tokens

Consulta `result.usage` al terminar `agent.run()` o tras esperar el resultado de una transmisión. El campo `requests` cuenta las llamadas al modelo durante el turno, incluidas las de enrutamiento, compresión y reintento. Con un solo modelo, una consulta seguida de una respuesta requiere dos solicitudes. Ejecutar la herramienta en sí no añade ninguna.

Comprueba por separado `usage.input_tokens`, `usage.output_tokens` y `usage.total_tokens`. Si falta un recuento o no es válido, el campo correspondiente toma el valor `None` para todo el turno. Algunos proveedores solo indican el total. Las llamadas que no hacen solicitudes al modelo, como `restore`, devuelven recuentos de cero. El SDK excluye los datos de consumo de los hilos guardados, las respuestas HTTP, los eventos enviados por el servidor y las respuestas MCP.

Pasa un registrador a `Agent` mediante `logger`. Usa el nivel `DEBUG` para capturar un evento `generate` por generación además del resumen del turno.

```python id=agent-logger
import logging

logging.basicConfig()
logger = logging.getLogger("agent")
logger.setLevel(logging.DEBUG)
traced = Agent(model, tools=[tables], logger=logger)
await traced.run("Can you seat four tonight?", storage=storage)
```

Supón que la primera generación consume 320 tokens y la segunda 270, para un total de 590. Consulta estos valores en el atributo `agent_inside` de cada registro.

```json
[{"event":"generate","tokens":320},{"event":"turn","operation":"run","totalTokens":590}]
```

El campo `tokens` cuenta los tokens de una llamada al modelo. El campo `totalTokens` abarca todo el turno.

### Limitar los pasos por pregunta

Por defecto, el agente puede dar hasta cinco pasos por pregunta. El modelo puede solicitar varias consultas independientes a la vez. El SDK las ejecuta en orden y devuelve los resultados juntos. Cada consulta consume un paso. Las consultas que superan el límite no se ejecutan. Si el agente suele necesitar [leer varias páginas](../reference/context.md#pagination), asigna a `limits["max_steps"]` un entero de 1 a 255 al crearlo.

```python id=agent-step-limit
search = Agent(model, tools=[tables], limits={"max_steps": 10})
```

El contador se reinicia con cada pregunta recibida mediante `run()`, `stream()` o `handle()`. Cada corrección consume otro paso. El enrutamiento de modelos, la compresión del historial y las decisiones de aprobación no consumen pasos.

Si en el último paso se completa una consulta o se repite otra ya resuelta en el turno, el modelo recibe una solicitud más para responder sin herramientas. Puede explicar qué datos le faltan o pedir una aclaración. Con un límite de 1 y un solo modelo, una consulta de disponibilidad y la respuesta suman dos solicitudes. Una respuesta directa o una propuesta de cambio no requieren otra generación.

Si el agente necesita otro paso, el SDK genera `AgentError` con `reason` en `max_steps`. El presupuesto de tokens sigue aplicándose a todas las solicitudes, incluida la respuesta final.

### Fijar un presupuesto de tokens

Para asignar 4000 tokens a una pregunta, configura `token_budget` al llamar a `agent.run()`.

```python id=agent-token-budget
limited = await agent.run("Can you seat four tonight?", storage=storage, token_budget=4000)
```

El SDK comprueba el consumo antes de cada llamada al modelo. Si llevas 3900 tokens y la próxima llamada consume 200, llegarás a 4100. Si hace falta otra llamada, el SDK detiene el turno y genera `AgentError` con `reason` en `limit` y `limit_reason` en `token_budget`.

Si has fijado un presupuesto y el recuento de tokens no es válido (por ejemplo, si es negativo), el SDK detiene el turno con el mismo error antes de usar la salida del modelo para llamar a una herramienta o guardar una respuesta. Cuando recibas `reset`, descarta el borrador que se haya transmitido hasta ese momento. Si el proveedor omite los datos de consumo y no se puede determinar el total, el SDK aún puede usar la respuesta actual, pero impide otra llamada al modelo. Sin presupuesto, un recuento no válido deja el total como desconocido y el turno puede continuar.

### Configurar un tiempo de espera

Detén la consulta y avisa al usuario si el agente no responde en 15 segundos.

```python id=agent-timeout
import asyncio

try:
    async with asyncio.timeout(15):
        reply = await agent.run("Can you seat four tonight?", storage=storage)
        if reply.status == "completed":
            print(reply.output)
except TimeoutError:
    print("The request timed out.")
```

`asyncio.timeout()` usa segundos. Captura `TimeoutError` fuera del bloque `async with`.

### Cancelar una solicitud

Permite cancelar la consulta de disponibilidad mientras el usuario espera la respuesta.

```python id=agent-cancel
import asyncio

pending = asyncio.create_task(agent.run("Can you seat four tonight?", storage=storage))

# When the user cancels
pending.cancel()
try:
    reply = await pending
    if reply.status == "completed":
        print(reply.output)
except asyncio.CancelledError:
    print("Availability check canceled.")
    raise
```

Llama a `pending.cancel()` para solicitar la cancelación. Tras la limpieza, vuelve a lanzar la excepción `asyncio.CancelledError` de `await pending`.

Una escritura iniciada, como un cambio de reserva, aún puede completarse. [Comprueba la operación original](approval.md#recover-when-no-response-arrives-after-approval) antes de reintentar.

[Añadir un botón de cancelación en el navegador](../examples/http.md#add-a-cancel-button)

### Gestionar un turno interrumpido

Si falla la primera consulta, el modelo puede carecer de contexto para interpretar «¿Y para seis?». Modifica el bucle `for` de [Ejecutar el agente](#run-the-agent) para comprobar por qué se detuvo el turno antes de enviar otra pregunta.

```python id=agent-errors
from agent_inside import AgentError

for message in messages:
    try:
        reply = await agent.run(message, storage=storage, thread_id=thread_id)
        thread_id = reply.thread_id
        if reply.status == "completed":
            print(reply.output)
    except AgentError as error:
        if error.reason == "thread_conflict" and thread_id:
            saved = await agent.restore(thread_id, storage=storage)
            print(saved.history)
        elif error.reason == "limit":
            print(error.limit_reason)
        else:
            raise
        break
```

| `reason` en `AgentError` | Qué debe hacer tu aplicación |
| --- | --- |
| `thread_conflict` | Muestra el historial actualizado. Si no puedes recuperarlo, verifica el acceso y el ID del hilo. |
| `limit` | Si `limit_reason` es `request_size`, acorta la entrada. Para `token_budget`, revisa el consumo antes de cambiar el presupuesto. |

En ambos casos, evita reenviar la misma pregunta automáticamente.

## Resumen

El agente ya puede responder «¿Y para seis?» con el historial. Si en la pantalla hay cuatro personas seleccionadas, «¿Y si vienen dos más?» genera la misma consulta para seis. En ninguno de los dos casos hay que modificar `tables`.

También puedes enrutar preguntas por dificultad y gestionar el tiempo de ejecución y el consumo de tokens sin cambiar las herramientas.

Para continuar conversaciones tras reiniciar el servidor, consulta [Almacenamiento](storage.md).
