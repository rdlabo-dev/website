---
title: "Agentes (TypeScript)"
sourceRevision: fa3262dd39965bb384b175883166381ce1d70f3fa033cd8865dfef4258fa16c0
---

Agent Inside incorpora un [Agent Harness](../concepts/agent-loop.md).

Agent Harness coordina el modelo y las herramientas al procesar una petición. Veamos qué ocurre al preguntar «¿Hay mesa para cuatro esta noche?».

1. El agente envía al modelo el mensaje del usuario y las definiciones de herramientas disponibles.
2. El modelo elige la herramienta de disponibilidad `tables` y propone los argumentos `{ guests: 4 }`.
3. El agente comprueba el acceso y valida los argumentos según el esquema de la herramienta. Ejecuta `tables` y envía el resultado `['19:00', '20:00']` al modelo.
4. El modelo usa el resultado para responder «Tenemos mesas a las 19:00 y a las 20:00».

Si el modelo necesita otra herramienta, el agente repite el proceso. Este ciclo de preguntar al modelo qué hacer y ejecutar las herramientas elegidas es el bucle del agente.

Agent Inside ejecuta el bucle por ti. Pasa un modelo y [la herramienta `tables`](README.md#define-a-tool) a `createAgent()`.

```ts id=agent-create-agent
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
})
```

<!-- text=agent-async -->
Esta guía explica cómo configurar `createAgent()`, ejecutar el agente y continuar una conversación.

## Configurar un agente

<!-- text=agent-options -->
| Propiedad | Finalidad | En este ejemplo |
| --- | --- | --- |
| `model` | Proponer llamadas y convertir sus resultados en respuestas | Usar el modelo que devuelve `openai()` |
| `tools` | Registrar las herramientas que puede usar el agente | Registrar `tables` para consultar la disponibilidad |
| `limits` | [Limitar los pasos](#limit-steps-per-question) por pregunta | Mantener el valor predeterminado de cinco |
| `router` | [Elegir un clasificador](#route-questions-by-difficulty) para una configuración de tres niveles | Omitirlo si se usa un solo modelo |
| `version` | Verificar que el contrato de la herramienta siga coincidiendo al reanudar una operación guardada | Omitirlo en consultas. Definirlo para [cambios de reserva](approval.md#request-approval-in-chat) |
| `logger` | Registrar llamadas a modelos y herramientas | [Activar el registro](#log-calls-and-token-usage) según sea necesario |

## Ejecutar el agente

Llama a `agent.run()` cada vez que llegue un mensaje del usuario. Para continuar la conversación, pasa el `threadId` del resultado anterior.

Supón que se suman dos amigos después de consultar la disponibilidad para cuatro.

> Usuario — ¿Hay mesa para cuatro esta noche?
>
> Agente — Tenemos mesas a las 19:00 y a las 20:00.
>
> Usuario — ¿Y para seis?
>
> Agente — Tenemos mesa para seis a las 20:00.

Así se representa el intercambio en código.

```ts id=agent-conversation
const messages = ['Can you seat four tonight?', 'What about six?']

let threadId: string | undefined

for (const message of messages) {
  const reply = await agent.run(message, {
    storage,
    threadId,
  })
  threadId = reply.threadId

  if (reply.status === 'completed') {
    console.log(reply.output)
  }
}
```

Un hilo es una conversación. En la primera llamada, `threadId` vale `undefined` y el SDK crea un hilo. La segunda usa el ID de la primera respuesta. Así el modelo interpreta «¿Y para seis?» como una pregunta sobre la disponibilidad de esta noche.

El bucle `for` simula el envío de mensajes del usuario. En una aplicación de chat, ejecuta el cuerpo del bucle cada vez que llegue un mensaje.

Un turno empieza con el mensaje del usuario y termina con la respuesta del agente. Esta conversación tiene un hilo y dos turnos. En cada turno se ejecuta el bucle anterior.

<!-- text=agent-run-options -->
| Propiedad de `agent.run()` | Valor |
| --- | --- |
| `storage` | El mismo almacenamiento de conversaciones en ambas llamadas |
| `threadId` | `undefined` en la primera llamada y después el ID del hilo de la primera respuesta |

### Seguir el bucle del agente

Llama a `agent.stream()` para seguir la pregunta durante el bucle. El flujo informa del progreso y puede mostrar al usuario el borrador mientras el modelo lo escribe.

```diff id=agent-progress
- const reply = await agent.run(message, {
-   storage,
-   threadId,
- })
+ const streamed = agent.stream(message, { storage, threadId })
+ let draft = ''
+ for await (const event of streamed.stream) {
+   if (event.type === 'progress') {
+     console.log(message, event.stage, event.description ?? '')
+     continue
+   }
+   draft = event.type === 'reset' ? '' : draft + event.text
+   console.log(draft)
+ }
+ const reply = await streamed.result
```

Añade cada fragmento `text` al borrador. Si el modelo inicia una llamada tras escribir una introducción, `reset` borra ese borrador. Sustitúyelo por el resultado final al terminar el turno. Si falla el turno, descártalo.

Para «¿Y para seis?», una sola llamada a `tables` produce esta secuencia.

| Etapa | Qué hace el agente |
| --- | --- |
| `generate` | Envía al modelo la pregunta y herramientas disponibles y pide el siguiente paso |
| `tool` | Transmite o construye la llamada a la herramienta elegida |
| `read` | Llama a `tables` para consultar la disponibilidad |
| `generate` | Envía el resultado al modelo y solicita una respuesta |

En la primera etapa `generate`, el modelo propone llamar a `tables` con `{ guests: 6 }`. En la segunda convierte `['20:00']` en una respuesta.

<!-- text=agent-stream-close -->
Llama a `await streamed.close()` si dejas de consumir eventos antes de que termine el flujo. Cancela el turno y espera a que finalice la limpieza. Salir de `for await` también cierra el iterador del flujo de TypeScript.

### Recuperar una conversación

Cuando el usuario vuelva a abrir el chat, llama a `agent.restore()` para recuperar el [historial](../reference/typescript-storage.md#what-restore-returns).

```ts id=agent-restore
if (threadId) {
  const { history } = await agent.restore(threadId, { storage })
  for (const message of history) {
    const speaker = message.role === 'user' ? 'User' : 'Agent'
    console.log(speaker, message.content)
  }
}
```

El campo `history` contiene preguntas y respuestas en orden cronológico. Usa `role` para elegir la burbuja del interlocutor y `content` para el texto.

El método `agent.restore()` no llama al modelo ni a herramientas. Los horarios reflejan la disponibilidad al preguntar.

Para continuar, pasa el mismo almacenamiento e ID de hilo a `agent.run()`. El historial se carga automáticamente.

### Dejar que el modelo elija la herramienta

Haz que el mismo chat responda «¿Para cuántas personas es la reserva B42?». Define `getBooking` para consultar la reserva del usuario autenticado. En el ejemplo, U1 reservó una mesa para dos con el código B42.

El modelo extrae el ID de reserva de la pregunta. La aplicación pasa el ID y los permisos del usuario autenticado a la herramienta mediante `context`.

```ts id=agent-get-booking
import type { ToolContext } from '@agent-inside/core'

type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = { userId: 'U1', permission: 'readonly' }

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

Registra `tables` y `getBooking` y pregunta para cuántas personas es la reserva.

```ts id=agent-booking-agent
const bookingAgent = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables, getBooking },
})

const bookingReply = await bookingAgent.run('How many guests are on booking B42?', { context, storage })
if (bookingReply.status === 'completed') {
  console.log(bookingReply.output)
}
```

El agente responde «La reserva B42 es para dos personas». Prueba las preguntas de disponibilidad anteriores con el mismo agente. El modelo propone llamadas distintas según la pregunta.

| Pregunta del usuario | Herramienta propuesta | Argumentos |
| --- | --- | --- |
| ¿Hay mesa para cuatro esta noche? | `tables` | `{ guests: 4 }` |
| ¿Y para seis? | `tables` | `{ guests: 6 }` |
| ¿Para cuántas personas es la reserva B42? | `getBooking` | `{ bookingId: 'B42' }` |

Tu aplicación no necesita analizar cada pregunta y dirigirla a una función.

## Ampliar el agente

Supón que el usuario elige cuatro personas en la pantalla de reserva. ¿Debe la herramienta usar siempre cuatro o debe el modelo interpretar la pregunta según esa selección?

<!-- text=agent-hints -->
| Propiedad | Finalidad | Ejemplo en la pantalla de reserva |
| --- | --- | --- |
| [`context`](tools.md#2-pass-app-data-through-context) | Pasar a la herramienta valores decididos por la aplicación | Consultar la disponibilidad para cuatro personas exactamente |
| `instructions` | Indicar al modelo cómo decidir | Tomar la cantidad seleccionada como punto de partida para los cambios |
| [`timeZone`](../reference/context.md#local-time) | Dar al modelo la fecha, la hora y el día de la semana locales | Interpretar «mañana» en la zona horaria del establecimiento |
| `ephemeral` | Dar al modelo información para esta pregunta | Usar la selección de cuatro para interpretar «¿Y si vienen dos más?» |

### Dar instrucciones al modelo

Usa `instructions` para fijar reglas para el modelo. Por ejemplo, indica qué hacer si no está claro el número de personas.

```ts id=agent-instructions
const instructions = [
  'Use the party size selected on the booking screen as the starting point for changes.',
  'If the party size is unclear, ask the user.',
].join('\n')

const answer = await agent.run('What time can you seat us tonight?', {
  storage,
  instructions,
})
if (answer.status === 'completed') {
  console.log(answer.output)
}
```

> ¿Cuántas personas son?

La pregunta no indica cuántas personas son y el modelo no ha visto la selección de la pantalla, así que pregunta.

### Dar al modelo información de la aplicación

El usuario elige cuatro personas y pregunta «¿A qué hora hay mesa esta noche si vienen dos más?». Pasa la selección actual en `ephemeral` para que el modelo calcule la cantidad.

```ts id=agent-ephemeral
const selected = await agent.run('What time can you seat us tonight if two more join us?', {
  storage,
  instructions,
  ephemeral: { guests: 4 },
})
if (selected.status === 'completed') {
  console.log(selected.output)
}
```

> Tenemos mesa para seis a las 20:00.

El modelo suma dos a los cuatro seleccionados y propone llamar a `tables` con `{ guests: 6 }`. La pantalla de reserva sigue mostrando cuatro.

Si siempre hay que consultar el número exacto confirmado en pantalla, inclúyelo en `context` y léelo dentro de la herramienta.

El SDK no envía `context` directamente al modelo. Usa `context` para valores que decide la aplicación y `ephemeral` para información que el modelo deba interpretar en este turno. Vuelve a enviar la selección si la siguiente pregunta la necesita.

### Adjuntar imágenes y PDF

Averigua el nombre de un plato comparando una foto con el menú. Pasa la foto y el PDF del menú juntos en `files` al llamar a `agent.run()`.

Valida los tipos y tamaños de los archivos en la aplicación. Comprueba que todos los modelos que respondan a preguntas [admitan los formatos](../reference/typescript-inputs.md#check-file-support-before-sending).

<!-- text=agent-attachment-data -->
Aquí `photoBytes` es un `Uint8Array` con los datos JPEG y `menuPdf` es un `File` que contiene el menú.

```ts id=agent-attachments
const photo = { mediaType: 'image/jpeg', data: photoBytes }
const files = [photo, menuPdf]
const match = await agent.run('Which menu item matches the photo?', {
  storage,
  files,
})
if (match.status === 'completed') {
  console.log(match.output)
}
```

> El plato de la foto coincide con la pizza Margarita del menú.

El hilo no guarda adjuntos. Para volver a preguntar por la foto, adjúntala a la siguiente pregunta.

### Obtener una respuesta tipada

Para rellenar un campo de selección con el nombre del plato, especifica un esquema en `output`. Así podrás leer el nombre del resultado. Modifica la llamada anterior para que `dishName` pueda valer `null` si no hay coincidencia.

```ts id=agent-structured-output
const dish = await agent.run('Which menu item matches the photo? Return null for the name if none match.', {
  storage,
  files,
  output: z.strictObject({ dishName: z.string().nullable() }),
})
if (dish.status === 'completed') {
  console.log(dish.output.dishName ?? 'No match')
}
```

Si hay coincidencia, podrías ver `Margherita`. También puedes usar `output` en preguntas de texto sin adjuntos.

## Elegir un modelo para la tarea

Los ajustes siguientes son opcionales. Parte del agente de disponibilidad del principio de esta guía. Usa `model` para cambiar de proveedor y, si usas varios niveles, `router` para elegir el modelo que clasifica cada pregunta.

### Cambiar de proveedor

Mantén `tables` registrada y cambia el modelo. Para usar Google, instala `@ai-sdk/google` y configura la variable de entorno `GOOGLE_GENERATIVE_AI_API_KEY`.

```ts id=agent-provider
import { google } from '@ai-sdk/google'

const gemini = google('gemini-2.5-flash')
const alternate = createAgent({ model: gemini, tools: { tables } })
```

### Enrutar preguntas según la dificultad

Consultar la disponibilidad requiere menos planificación que organizar una cena según horarios y presupuestos. Configura tres niveles en `model` para que el agente elija un modelo por pregunta. Esto se llama enrutamiento. Registra [las dos herramientas del ejemplo anterior](#let-the-model-choose-between-tools).

```ts id=agent-routing
const routed = createAgent({
  model: {
    routine: openai('gpt-4.1-nano'),
    reasoning: openai('gpt-4.1-mini'),
    advanced: openai('gpt-4.1'),
  },
  router: gemini,
  tools: { tables, getBooking },
})

await routed.run('When can you seat us tonight if two more join booking B42?', { context, storage })
```

El modelo `gemini` del ejemplo anterior clasifica cada pregunta por dificultad. Durante la clasificación solo ve la pregunta actual. El historial de conversación, los adjuntos y las definiciones de herramientas quedan fuera de este paso.

| Nivel | Tarea habitual | Ejemplo de pregunta |
| --- | --- | --- |
| `routine` | Consultar un dato | ¿Hay mesa para cuatro esta noche? |
| `reasoning` | Comparar resultados o usar uno en otra consulta | ¿A qué hora hay mesa esta noche si se suman dos personas a la reserva B42? |
| `advanced` | Planificar con varias restricciones | Planifica tres cenas sin salirte del presupuesto y respetando las preferencias de todos. |

Supón que el clasificador asigna la segunda pregunta a `reasoning`.

1. `gpt-4.1-mini` propone `getBooking` y el agente consulta el número de personas de la reserva B42.
2. Al saber que B42 es para dos, el mismo modelo propone llamar a `tables` con `{ guests: 4 }`.
3. El modelo usa el resultado para contestar «Tenemos mesa para cuatro a las 19:00 o a las 20:00».

Si una propuesta requiere correcciones, el agente puede subir de nivel durante el turno. Consulta las reglas de [selección de modelos](../reference/typescript-models.md#how-the-sdk-selects-a-model).

El agente clasifica cada pregunta nueva, incluso en el mismo hilo. La llamada adicional cuenta para el [presupuesto de tokens](#set-a-token-budget).

Si usas un solo modelo, este procesa directamente cada pregunta. Si configuras tres niveles, puedes pasar un modelo ligero independiente como `router`. Solo se usa para clasificar las preguntas. Si lo omites, el modelo `routine` se encarga de la clasificación. El modelo `routine` también comprime el historial.

[Proveedores y enrutamiento](../reference/typescript-models.md)

## Gestionar la ejecución del agente

Incluso una consulta de disponibilidad puede requerir llamadas distintas al modelo para elegir una herramienta y generar la respuesta. Empieza midiendo los tokens de una pregunta.

### Registrar las llamadas y el consumo de tokens

Consulta `result.usage` al terminar `agent.run()` o tras esperar el resultado de una transmisión. El campo `requests` cuenta las llamadas al modelo durante el turno, incluidas las de enrutamiento, compresión y reintento. Con un solo modelo, una consulta seguida de una respuesta requiere dos solicitudes. Ejecutar la herramienta en sí no añade ninguna.

Comprueba por separado `usage.inputTokens`, `usage.outputTokens` y `usage.totalTokens`. Si falta un recuento o no es válido, el campo correspondiente toma el valor `undefined` para todo el turno. Algunos proveedores solo indican el total. Las llamadas que no hacen solicitudes al modelo, como `restore`, devuelven recuentos de cero. El SDK excluye los datos de consumo de los hilos guardados, las respuestas HTTP, los eventos enviados por el servidor y las respuestas MCP.

<!-- text=agent-logging -->
Pasa `console` como `logger` a `createAgent()` para registrar llamadas al modelo y las herramientas.

```ts id=agent-logger
const traced = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
  logger: console,
})
await traced.run('Can you seat four tonight?', { storage })
```

<!-- text=agent-log-record -->
Supón que la primera generación consume 320 tokens y la segunda 270, para un total de 590. Busca esos valores en los registros.

```json
[{"event":"generate","tokens":320},{"event":"turn","operation":"run","totalTokens":590}]
```

El campo `tokens` cuenta los tokens de una llamada al modelo. El campo `totalTokens` abarca todo el turno.

### Limitar los pasos por pregunta

Por defecto, el agente puede dar hasta cinco pasos por pregunta. El modelo puede solicitar varias consultas independientes a la vez. El SDK las ejecuta en orden y devuelve los resultados juntos. Cada consulta consume un paso. Las consultas que superan el límite no se ejecutan. Si el agente suele necesitar [leer varias páginas](../reference/context.md#pagination), asigna a `limits.maxSteps` un entero de 1 a 255 al crearlo.

```ts id=agent-step-limit
const search = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
  limits: { maxSteps: 10 },
})
```

El contador se reinicia con cada pregunta recibida mediante `run()`, `stream()` o `handle()`. Cada corrección consume otro paso. El enrutamiento de modelos, la compresión del historial y las decisiones de aprobación no consumen pasos.

Si en el último paso se completa una consulta o se repite otra ya resuelta en el turno, el modelo recibe una solicitud más para responder sin herramientas. Puede explicar qué datos le faltan o pedir una aclaración. Con un límite de 1 y un solo modelo, una consulta de disponibilidad y la respuesta suman dos solicitudes. Una respuesta directa o una propuesta de cambio no requieren otra generación.

Si el agente necesita otro paso, el SDK genera `AgentError` con `reason` en `max_steps`. El presupuesto de tokens sigue aplicándose a todas las solicitudes, incluida la respuesta final.

### Fijar un presupuesto de tokens

Para asignar 4000 tokens a una pregunta, configura `tokenBudget` al llamar a `agent.run()`.

```ts id=agent-token-budget
const limited = await agent.run('Can you seat four tonight?', {
  storage,
  tokenBudget: 4000,
})
```

El SDK comprueba el consumo antes de cada llamada al modelo. Si llevas 3900 tokens y la próxima llamada consume 200, llegarás a 4100. Si hace falta otra llamada, el SDK detiene el turno y genera `AgentError` con `reason` en `limit` y `limitReason` en `token_budget`.

Si has fijado un presupuesto y el recuento de tokens no es válido (por ejemplo, si es negativo), el SDK detiene el turno con el mismo error antes de usar la salida del modelo para llamar a una herramienta o guardar una respuesta. Cuando recibas `reset`, descarta el borrador que se haya transmitido hasta ese momento. Si el proveedor omite los datos de consumo y no se puede determinar el total, el SDK aún puede usar la respuesta actual, pero impide otra llamada al modelo. Sin presupuesto, un recuento no válido deja el total como desconocido y el turno puede continuar.

### Configurar un tiempo de espera

Detén la consulta y avisa al usuario si el agente no responde en 15 segundos.

```ts id=agent-timeout
const timeout = AbortSignal.timeout(15_000)
try {
  const reply = await agent.run('Can you seat four tonight?', { storage, signal: timeout })
  if (reply.status === 'completed') {
    console.log(reply.output)
  }
} catch (error) {
  if (error !== timeout.reason) {
    throw error
  }
  console.warn('The request timed out.')
}
```

<!-- text=agent-timeout -->
`AbortSignal.timeout()` usa milisegundos. Si tu herramienta llama a una API externa, pasa la señal `signal` que recibe `execute` a `fetch()` para detener también la solicitud.

### Cancelar una solicitud

Permite cancelar la consulta de disponibilidad mientras el usuario espera la respuesta.

```ts id=agent-cancel
const controller = new AbortController()
const pending = agent.run('Can you seat four tonight?', {
  storage,
  signal: controller.signal,
})

// Cuando el usuario cancela
controller.abort()

try {
  const reply = await pending
  if (reply.status === 'completed') {
    console.log(reply.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error !== controller.signal.reason) {
    throw error
  }
  console.log('Availability check canceled.')
}
```

<!-- text=agent-cancel -->
Llamar a `controller.abort()` avisa al agente mediante `signal`. La expresión `await pending` lanza el motivo de la cancelación.

Una escritura iniciada, como un cambio de reserva, aún puede completarse. [Comprueba la operación original](approval.md#recover-when-no-response-arrives-after-approval) antes de reintentar.

[Añadir un botón de cancelación en el navegador](../examples/http.md#add-a-cancel-button)

### Gestionar un turno interrumpido

Si falla la primera consulta, el modelo puede carecer de contexto para interpretar «¿Y para seis?». Modifica el bucle `for` de [Ejecutar el agente](#run-the-agent) para comprobar por qué se detuvo el turno antes de enviar otra pregunta.

```ts id=agent-errors
import { AgentError } from '@agent-inside/core'

for (const message of messages) {
  try {
    const reply = await agent.run(message, { storage, threadId })
    threadId = reply.threadId

    if (reply.status === 'completed') {
      console.log(reply.output)
    }
  } catch (error) {
    if (!(error instanceof AgentError)) {
      throw error
    }

    if (error.reason === 'thread_conflict' && threadId) {
      const saved = await agent.restore(threadId, { storage })
      console.log(saved.history)
    } else if (error.reason === 'limit') {
      console.warn(error.limitReason)
    } else {
      throw error
    }
    break
  }
}
```

| `reason` en `AgentError` | Qué debe hacer tu aplicación |
| --- | --- |
| `thread_conflict` | Muestra el historial actualizado. Si no puedes recuperarlo, verifica el acceso y el ID del hilo. |
| `limit` | Si `limitReason` es `request_size`, acorta la entrada. Para `token_budget`, revisa el consumo antes de cambiar el presupuesto. |

En ambos casos, evita reenviar la misma pregunta automáticamente.

## Resumen

El agente ya puede responder «¿Y para seis?» con el historial. Si en la pantalla hay cuatro personas seleccionadas, «¿Y si vienen dos más?» genera la misma consulta para seis. En ninguno de los dos casos hay que modificar `tables`.

También puedes enrutar preguntas por dificultad y gestionar el tiempo de ejecución y el consumo de tokens sin cambiar las herramientas.

Para continuar conversaciones tras reiniciar el servidor, consulta [Almacenamiento](storage.md).
