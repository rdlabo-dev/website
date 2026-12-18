---
title: "Elegir una conexión"
sourceRevision: 38062eed6a5433929917a4f9107f6c50cb9ddbfc501f8a1d635dd6c76a35f305
---

Conserva la [consulta de mesas](../README.md#ask-about-a-table) cuando cambies de modelo. Elige la conexión que ya utiliza tu servidor.

Empieza con [Adaptador directo Chat Completions](chat-completions.md) si el endpoint admite la selección obligatoria de funciones y `parallel_tool_calls`. Si ya usas un modelo de AI SDK, consérvalo y usa [adaptador de AI SDK](#ai-sdk). Ambas opciones aceptan las mismas herramientas de la aplicación.

| Implementación | Modelos de respuesta | Clasificación y revisión (Jev) |
| ------------------------------------------ | ---------------------------------------- | ---------------------------------------- |
| [Chat Completions](chat-completions.md) | Modelo de texto compatible con OpenAI | Llamada a una función separada en el mismo punto final o en otro punto final diferente. |
| [AI SDK](#ai-sdk) | Uno o más modelos compatibles para llamar a herramientas. | `aiSdkDecisions(model)` o su función de decisión |
| [OpenRouter](openrouter.md) | OpenRouter AI SDK proveedor | `openRouterJev(client.alpha.decisions)` |
| [Vercel AI Gateway](vercel.md) | AI SDK Gateway | Decisiones de Gateway con `typesafe-ai/jev` |
| [Cloudflare AI](cloudflare.md) | enlace de AI de Workers | `workersJev(env.AI, env.GATEWAY_ID)` |

El punto de entrada raíz acepta proveedores directos sin AI SDK ni Zod. Para un solo modelo de AI SDK, importa `aiSdk` desde `@agent-inside/core/ai-sdk`. Conserva la fábrica raíz y las mismas herramientas de la aplicación. El núcleo no necesita el entorno de ejecución de Cloudflare ni el cliente de OpenRouter.

Un único modelo puede manejar las tareas de clasificación, generación y revisión. Incluso una respuesta breve puede requerir el uso de tres modelos diferentes. El preset AI SDK necesita un modelo capaz de tomar decisiones estructuradas. Un modelo personalizado como `defineProvider` solo necesita `generate` y las capacidades del modelo. El adaptador de decisiones predeterminado requiere una función única llamada `decide`. Es necesario proporcionar `decide` para utilizar un servicio dedicado a la clasificación y revisión. La ejecución directa requiere el uso de funciones, incluso para las respuestas en texto. Solo las herramientas que se declaran como capaces de leer datos son aptas para realizar búsquedas. Si ninguna de estas herramientas está disponible, la ejecución se detiene antes de

## Qué se mantiene

Use `createAgent({ model, tools })` en la raíz para las conexiones directas, y `aiSdk(...)` para otros fines. Regístre los herramientas con `tool({ kind: ToolKind.Read, ... })`, `ToolKind.Action` o `ToolKind.Proposal` en cada preset. Use `thread.run(message)` y lea los datos de `turn.text`, `turn.usage` y `turn.trace` entre los diferentes proveedores. Use [hilos con ámbito definido](../conversations.md#continue-a-thread) para la persistencia de los datos. Un simple `budget: { limitTokens, usedTokens }` funciona bien en todos los preset.

Tanto con `agent.run` como con `thread.run`, el API raíz devuelve una cadena en `text`. Ambos transportes devuelven [Respuestas de acciones](../conversations.md#actions-and-existing-tools) directamente. Usa [respuestas tipadas](../structured.md) para resultados específicos de la aplicación.

## Cuándo importa el transporte

|                       | Modelos de AI SDK, OpenRouter, Vercel | Vinculación directa Workers |
| --------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Herramientas de aplicación | Declaren con Core `tool` | Declaren la operación utilizando `ToolKind`. |
| Reservas | `reservedTokens` con `maxTurnTokens` | `reservedResponseTokens` con `maxOutputTokens` |

Para proyectos que no incluyen AI SDK, utilice el [Controlador de Worker sin SDK](../../../examples/typescript/worker.mjs). Se debe pasar el [allowedTools](../http.md#per-user-tool-permissions) en cada ejecución del proyecto, con el fin de reducir el catálogo de opciones. Utilice el [Plan de pantalla](../screen.md) para las propuestas de interfaz de usuario y para la presentación en cada pantalla.

## AI SDK

Empieza con un modelo de AI SDK compatible con llamadas a herramientas y salidas estructuradas. Usa la misma instancia para los tres niveles, el enrutamiento y la revisión. Cada etapa sigue haciendo una llamada facturable independiente.

```ts
import { ToolKind, createAgent, tool } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import type { LanguageModel } from 'ai';
import { z } from 'zod';

export function connect(languageModel: LanguageModel, count: (sku: string) => number) {
  const model = aiSdk(languageModel);
  const tools = {
    stock: tool({
      kind: ToolKind.Read,
      description: 'Check stock by SKU',
      inputSchema: z.object({ sku: z.string() }),
      outputSchema: z.number().int(),
      execute: ({ sku }) => count(sku),
    }),
  };
  return createAgent({ model, tools });
}
```

Cambie a una conexión directa, reemplazando la construcción del modelo y su importación. Mantenga el mismo catálogo, autorización y almacenamiento de aprobaciones. Las override de `reviewer` y `models` se aplican únicamente a las conexiones directas.

Para herramientas alojadas, niveles personalizados o las configuraciones predefinidas de OpenRouter y Vercel, usa `createAgent({ model: aiSdk(provider), tools })`. Por ejemplo, el proveedor puede proporcionar `{ models: { routine, reasoning, advanced }, jev: aiSdkDecisions(reviewer) }`. Elige los modelos según sus capacidades y las tarifas que realmente pagas. Coloca el modelo adecuado más económico en `routine`. De forma predeterminada, OpenRouter consulta el catálogo de modelos. Pasa `openRouter(key, { pricing: false })` para omitir la consulta. Si el catálogo no está disponible o tarda más de un segundo, el entorno de ejecución usa las tarifas manuales disponibles o, en su defecto, conserva el orden configurado.

El adaptador AI SDK solicita una confianza en las decisiones de enrutamiento. Una puntuación insuficiente no permite seleccionar el nivel de rutina adecuado, ni impone la realización de una operación específica. Las revisiones siguen siendo categóricas.

Una conexión Jev personalizada recibe `{ state, questions }` y un segundo argumento opcional `AbortSignal`. Devuelve `{ answers, tokens }` y, de forma opcional, el modelo, los recuentos de entrada y salida y el coste. Consulta los ejemplos de proveedores enlazados para ver configuraciones funcionales.

### Plazos de las solicitudes en Workers

Con el proveedor de IA estructurado de Workers, `workersProvider(ai, gatewayId, { deadlineMs: 100_000 })` inicia un nuevo plazo por cada conexión al proveedor. La clasificación y la generación comparten el tiempo restante. El límite por llamada `timeoutMs` sigue aplicándose a cada generación. Usa una duración relativa o un valor absoluto de `deadline`. Si se agota el tiempo de espera de la pasarela, las herramientas de la aplicación no se cancelan.

## Conectar un servicio de modelos propio

Utilice `defineProvider` de `@agent-inside/core/provider` para proporcionar una función de decisión y un modelo de llamada a herramientas. La entrada del adaptador no tiene ninguna dependencia relacionada con SDK.

```ts
const model = defineProvider({
  models: 'inventory-model',
  capabilities: { 'inventory-model': { tools: true, maxOutputTokens: true } },
  decide,
  generate,
});
const agent = createAgent({ model, tools });
```

`decide(input, signal)` responde a las preguntas de selección proporcionadas para el enrutamiento y la revisión. `generate(query)` recibe el modelo elegido, los mensajes en `input`, las declaraciones de herramientas, el nombre opcional de una herramienta obligatoria y la señal de cancelación. Devuelve las llamadas con los argumentos ya analizados e informa del consumo de tokens en ambas vías. Aplica `query.maxOutputTokens` siempre que se proporcione.

En el caso de la rutificación por niveles, se debe pasar `models: { routine, reasoning, advanced }` y declarar las capacidades de cada ID del modelo. El tiempo de ejecución promueve un nivel al siguiente nivel capaz antes de la clasificación, incluyendo los casos de reintentos y resúmenes. El nivel avanzado debe soportar herramientas, ya que incluso la respuesta final utiliza una herramienta. Si no se puede imponer un límite explícito para la salida, la ejecución se rechaza antes de que se

## Archivos adjuntos con modelos de AI SDK

Se deben indicar los tipos MIME aceptados y el límite total de bytes para cada modelo válido. Se debe utilizar el ID del modelo indicado por el SDK. Es importante que los IDs sean únicos entre los diferentes proveedores.

```ts
const agent = createAgent({
  model: aiSdk({
    models: { routine: small, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
  }),
});

const result = await agent.run({
  content: [
    { type: 'text', text: 'Describe the label.' },
    { type: 'image', mediaType: 'image/png', data: pngBytes },
  ],
});
```

Usa bytes validados y de confianza (`Uint8Array`) para las partes de imagen, audio y archivo. El host comprueba que el contenido del archivo coincida con el tipo MIME declarado. Cada solicitud admite hasta 32 partes y 10 MiB de datos binarios. También se aplican los límites de entrada del proveedor. Si ningún modelo acepta todos los adjuntos, la solicitud se rechaza antes de cargar el historial. En las solicitudes con adjuntos, cualquier advertencia SDK `unsupported` detiene la generación. El consumo se sigue contabilizando. El entorno de ejecución descarta la respuesta y las operaciones propuestas porque cada proveedor elige sus propias etiquetas de advertencia. Si la dificultad supera los niveles disponibles, la generación se detiene.

Por defecto, solo el modelo de generación recibe los bytes. Los revisores de texto pueden verificar la relevancia y las pruebas comerciales, pero no pueden verificar la transcripción ni las observaciones visuales. El historial de conversaciones conserva los marcadores y las respuestas, lo cual puede incluir información sensible. Envíe el archivo adjunto nuevamente para una nueva inspección. Para la recuperación, configure [Almacenamiento de artefactos](../execution.md#durable-attachments).

### Revisar imágenes y audio

Para verificar una transcripción, es necesario realizar una observación visual o llevar a cabo alguna operación de verificación en comparación con el archivo original. Para ello, se debe contar con un revisor de confianza. También es importante declarar los tipos MIME aceptados y el límite total de bytes, de forma independiente de la

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk, aiSdkDecisions } from '@agent-inside/core/ai-sdk';

const agent = createAgent({
  model: aiSdk({
    models: { routine: vision, reasoning: vision, advanced: vision },
    jev,
    media: { [vision.modelId]: { mediaTypes: ['image/png'], maxBytes: 500_000 } },
    reviewMedia: {
      mediaTypes: ['image/png'],
      maxBytes: 500_000,
      decide: aiSdkDecisions(trustedReviewer),
    },
  }),
});
```

Cada revisión de la propuesta puede enviar los archivos adjuntos nuevamente. Solo es necesario configurar un servicio autorizado para recibir tanto el archivo original como las pruebas relacionadas con la revisión. Una función personalizada para recibir respuestas se encarga de recibir una copia ordenada en `input.media`, incluyendo las partes textuales. La clasificación, la compactación y el procesamiento de texto únicamente se realizan utilizando `jev`, sin la necesidad de utilizar medios de almacenamiento adicionales. Una revisión puede rechazar una operación. Las permisos de ap

Cuando esta función está activada, la revisión de los medios requiere que cada archivo adjunto sea una imagen o clip de audio válido. Cualquier archivo que no cumpla con los requisitos, o que tenga un tamaño excesivo, rechaza la solicitud antes de que se realice la inferencia. Una advertencia de tipo SDK indica que el archivo no es válido; sin embargo, el número de bytes del archivo aún cuenta como parte de la solicitud. La operación no puede

Para un callback de revisión personalizado, declare al proveedor con `satisfies ModelProvider` desde `@agent-inside/core/ai-sdk`. De esta manera, TypeScript puede inferir la entrada y la señal de decisión.

## Verificar la compatibilidad con archivos adjuntos

Tras compilar, ejecuta `node --test sdk/typescript/core/test/media-providers.test.mjs`. Esta prueba usa un transporte sin conexión para comprobar las solicitudes serializadas de Chat y Responses de OpenAI, Gemini, Vertex Express, Anthropic y OpenRouter. Cubre JPEG, PNG, pares ordenados, revisión de acciones y respuestas y rechazo de la ejecución tras una revisión no válida. Las pruebas de WAV cubren Chat, Gemini, Vertex y OpenRouter. Que un adaptador acepte bytes no demuestra las capacidades de un modelo concreto.

Para una comprobación opcional de **de pago**, prepara dos imágenes sintéticas del mismo elemento en azul uniforme. Proporciona un modelo configurado para aceptar imágenes, realizar llamadas a herramientas y efectuar revisiones estructuradas. Ejecuta cada caso por separado respetando los límites de gasto de tu proveedor.

```js
import { readFile } from 'node:fs/promises';
import { checkLabels } from './eval/media.mjs';

const jpg = { mediaType: 'image/jpeg', data: await readFile('blue.jpg') };
const png = { mediaType: 'image/png', data: await readFile('blue.png') };
for (const images of [[jpg], [png], [jpg, png]]) {
  console.log(await checkLabels(model, images));
}
```

La verificación requiere exactamente una búsqueda de los productos de color azul, y luego un recuento final de 17. En el caso de múltiples imágenes, es necesario determinar si se muestran diferentes productos o si se trata de diferentes aspectos de un mismo producto. Una sola verificación no es suficiente para determinar si la búsqueda es
