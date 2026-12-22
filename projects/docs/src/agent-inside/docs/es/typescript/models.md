---
title: "Modelos y salida estructurada"
sourceRevision: f62d173662f042898ea5241aa27ccb73aead8806e5923651f9b33535c44f6067
---

Por defecto el modelo también revisa las llamadas propuestas. Para usar herramientas elige un modelo que admita llamadas a funciones. Este ejemplo usa `OPENAI_API_KEY` en el servidor. Llamar a `run` genera costes de uso del modelo.

`npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4`

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent } from '@agent-inside/core'

const model = openai('gpt-4.1')
const agent = createAgent({ model })
const reply = await agent.run('Translate "dinner" into Japanese.')
if (reply.finishReason === 'completed') console.log(reply.text)
```

Las ejecuciones de [agentes](agent.md) e hilos admiten las mismas opciones.

## Enviar una imagen

Proporciona bytes JPEG de tu aplicación. Elige un modelo que admita imágenes.

```ts
await agent.run('How many seats are in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }],
})
```

## Solicitar una respuesta tipada

Instala Zod para este ejemplo con `npm install zod@^4.5.4`.

Usa `output` para la respuesta final del modelo. El esquema de resultado de la herramienta describe datos del servicio. Para una compatibilidad amplia usa un objeto con campos obligatorios y sin propiedades adicionales.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

Puedes combinar `files` y `output` en una llamada. Comprueba si hay interrupciones antes de usar la salida. Los comprobantes proceden del servicio y nunca inician otra generación. Una respuesta tipada inválida admite un reintento solo de respuesta dentro del presupuesto restante. Las respuestas inválidas nunca se guardan. Un JSON válido puede contener datos incorrectos.

## Enviar varios archivos

Pasa imágenes, audio y documentos juntos y en orden. Usa `File`, un `Blob` tipado o `{ mediaType, data: Uint8Array, filename? }`.

```ts
await agent.run('Compare the two recordings with the agenda.', {
  files: [firstRecording, secondRecording, agendaPdf],
})
```

Controla cantidad, tamaño y contenido permitido de los archivos en la aplicación antes de llamar al SDK. Comprueba que el modelo y el revisor admitan todos los formatos. Con adjuntos, una advertencia de función no compatible de AI SDK detiene el turno porque podría indicar que falta un archivo.

La generación y la revisión reciben los archivos en cada inferencia de este turno. El hilo guarda el diálogo y puede contener detalles deducidos de los archivos. Nunca guarda los adjuntos. Vuelve a proporcionarlos si hace falta. El endpoint JSON del chat solo acepta texto.

## Cambiar de conexión

Usa un modelo `LanguageModelV4` de AI SDK.

| Proveedor | Conexión |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | `anthropic(id)` de `@ai-sdk/anthropic` |
| Google | `google(id)` de `@ai-sdk/google` |
| OpenRouter | [Proveedor del Playground](../../playground) |
| Vercel | `gateway(id)` de `ai` |
| Workers AI | `createOpenAI({baseURL, apiKey}).chat(id)` |
| LiteLLM | Usa un endpoint compatible configurado |

`openai(id)` usa la API Responses. Usa `openai.chat(id)` para endpoints de Chat Completions.

Las funciones disponibles dependen del modelo y del endpoint. Las [pruebas de transporte](../../test/providers.mjs) usan los SDK oficiales con respuestas locales.

## Proporcionar datos de la aplicación para un turno

Mantén los servicios privados y permisos en `context`. Para que el modelo vea la selección actual pasa solo los campos públicos necesarios.

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

| Objetivo | Qué proporcionar |
| --- | --- |
| Dar reglas fiables al modelo | `instructions`, por ejemplo `"Quote in JPY"` |
| Compartir datos de esta solicitud | `ephemeral`, como el restaurante actual |
| Aportar una conversación propia a `agent.run()` | `prior`, pares ordenados como `[["Dinner?", "How many guests?"]]` |

Las indicaciones serializadas, incluido `instructions`, no deben superar los 64 KiB. Los datos de pantalla y la conversación previa tienen un límite conjunto de 16 KiB. La solicitud completa al modelo, incluidas las definiciones de herramientas, tampoco puede superar los 64 KiB antes de añadir adjuntos. Tanto la generación como la revisión pueden ver estos datos. El almacén no copia los campos al historial, pero las respuestas y propuestas pueden repetirlos. Los hilos y HTTP usan su propio historial. Define `instructions` y `ephemeral` en la llamada del servidor a `handle`. El cuerpo enviado por el cliente no puede definirlos.

## Elegir un revisor independiente

Con tus `model` y `tools` actuales pasa un segundo modelo como `reviewer`. Ambos comparten el presupuesto del turno. El revisor puede ver descripciones de argumentos y, en consultas con varias herramientas, nombres y campos de otras lecturas autorizadas. Los cambios siguen requiriendo aprobación humana. Para Google instala `@ai-sdk/google`.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google('gemini-2.5-flash'), tools })
```

Para revisar texto puedes usar un modelo de decisión dedicado. El agente proporciona las preguntas y comprueba las respuestas.

```ts
import { google } from '@ai-sdk/google'

const agent = createAgent({ model, reviewer: google.decisionModel('gemini-decision-2'), tools })
```

TypeScript admite modelos de decisión de AI SDK v4 que acepten preguntas de opción múltiple y expongan la respuesta de decisión original, incluidos OpenAI, Google y AI Gateway. Para Claude usa un modelo de lenguaje normal. Una revisión incompleta o rechazada detiene el turno sin cambiar de modelo.

Para una conexión TypeScript existente también puedes usar estos adaptadores.

| Importar de | Pasar como `reviewer` |
| --- | --- |
| `@agent-inside/core/openrouter` | `openRouterJev(client.decisions)` con el recurso Decisions del SDK de OpenRouter v1 |
| `@agent-inside/core/vercel` | `vercelDecisions(gatewayKey)` |
| `@agent-inside/core/cloudflare` | `workersJev(env.AI, gatewayId)` |

Con una vinculación de Workers AI y una puerta de enlace configurada instala `@ai-sdk/openai` para el adaptador Responses. Importa `workersProvider` de `@agent-inside/core/cloudflare` y pasa `workersProvider(env.AI, gatewayId, 'gpt-4.1')` como `model`. Así combinas generación de OpenAI con revisión de Workers Jev. Un `reviewer` explícito sustituye esa selección.

Los servicios de preguntas de opción múltiple no revisan adjuntos. Si hay alguna herramienta visible y el servicio solo acepta texto, el SDK rechaza archivos antes de generar. Las preguntas con archivos sin herramientas siguen funcionando. Elige un revisor compatible con todos los formatos enviados. Para conexiones propias implementa el método `doGenerate` de AI SDK.
