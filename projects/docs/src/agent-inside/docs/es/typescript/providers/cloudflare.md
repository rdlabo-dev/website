---
title: "Cloudflare AI"
sourceRevision: f316611107f363359f60bba321389dce52f4d956c365bdf7d4a52cdbd1a721c5
---

Usa el enlace de IA del Worker con las `tools` de la [consulta de mesas](../README.md#ask-about-a-table).

## Enlace directo

Por favor, utilice la conexión Workers como modelo de agente. Instale `zod@^4.5.4` para la vinculación AI Workers. Se verificará la respuesta del proveedor sin el elemento AI SDK. Configure las vinculaciones `AI` y `GATEWAY_ID` de su Worker, y luego habilite Jev en el gateway. La vinculación se encarga de la clasificación, generación y revisión de los datos.

```js
import { createAgent } from '@agent-inside/core';
import { workersProvider } from '@agent-inside/core/cloudflare';

// Dentro del controlador autenticado del Worker, donde está disponible env.
const model = workersProvider(env.AI, env.GATEWAY_ID);
const agent = createAgent({ model, tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens);
```

Mantén las importaciones en el ámbito del módulo y ejecuta el ejemplo en el controlador. Sustituye el restaurante de ejemplo por un servicio autorizado y usa [Se puede extender el alcance del negocio.](../conversations.md#continue-a-thread) para las preguntas posteriores. Usa `turn.text` para la presentación y configura [Respuesta de acción](../conversations.md#actions-and-existing-tools) para dar formato al resultado de una escritura correcta.

Para evitar completamente la dependencia de AI SDK, utilice el [Responsable directo del personal trabajador](../../../examples/typescript/worker.mjs) junto con `createAgent` y Zod. La aplicación de restaurante utiliza un [Esquema de solicitudes personalizadas y lecturas de alcance limitado](../tools.md#define-tools-that-share-a-scope) en lugar del mismo Workers de transporte.

La configuración directa predeterminada usa `gpt-6-luna`, `gpt-6.1-terra` y `gpt-6.2-astra`. Tu pasarela debe tener acceso a los modelos seleccionados. Para sustituir cualquier nivel con `models: { routine: 'your-model-id' }`, usa un identificador sin el prefijo `openai/`. Para cuerpos de solicitud personalizados, usa [Ejemplo de pantalla](../screen.md#use-a-custom-request-and-propose-screen-actions). Los límites de salida predeterminados son 1200 tokens para el nivel rutinario y 2400 para los demás. Si es necesario, cambia `maxOutputTokens` o proporciona `settings` para cada modelo.

La aplicación del restaurante proporciona un plazo absoluto y determina el contexto privado de las herramientas tras comprobar la pertenencia del usuario. El núcleo gestiona JSON, la transmisión en directo y la entrega de puntos de control. La aplicación selecciona el formato de HTTP que acepta y traduce los errores propios de la aplicación. Una única reserva mensual cubre la clasificación, el reintento, la revisión y cualquier actualización del resumen.

## Usar el controlador con Hono

En un Hono Worker ya existente, copie [worker.mjs](../../../examples/typescript/worker.mjs) junto a su punto de entrada. Instale Core y `zod@^4.5.4`, y configure la conexión directa como se indica anteriormente. Regístrese esta ruta después de su middleware de autenticación. El middleware debe establecer `readStock` como una función que tenga acceso al usuario y a la tienda actuales. Deje el cuerpo de la solicitud sin procesar para que el controlador pueda manejarlo adecuadamente.

```js
import { answerStock } from './worker.mjs';

app.post('/stock', (c) => answerStock(c.env, c.req.raw, c.get('readStock')));
```

Envíe un JSON POST con `{"message":"How many red bottles?"}`. En caso de éxito, lea el contenido de `data.message`. La ruta de enrutamiento en vivo utiliza Workers de inteligencia artificial. Para verificar el manejo de los datos fuera de la raíz del repositorio después de `npm ci`, ejecute `node --test sdk/typescript/core/test/worker.test.mjs`. La prueba proporciona un enlace falso y se verifica si los IDs de llamada inválidos impiden la lectura de los inventarios.

## Alternativa con credenciales HTTP

Este trabajador utiliza su sistema de inteligencia artificial para procesar datos de [Jev](https://developers.cloudflare.com/ai/models/typesafe/jev-1.14.0/) y [endpoint de Workers AI Chat Completions](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/), con el fin de generar respuestas. El proveedor AI SDK se encarga de manejar el formato de los datos. Este camino utiliza tanto un sistema de enlace como las credenciales de HTTP. [La aplicación de restaurante](#direct-binding) utiliza el sistema de enlace para ambos casos.

## Configurar el Worker

Instale Core y las dependencias del host.

```sh
npm install @agent-inside/core 'ai@^6.0.191' 'zod@^4.5.4' @ai-sdk/openai-compatible@2.0.96
```

Añada el elemento de unión a su “Worker” de número `wrangler.toml`:

```toml
[ai]
binding = "AI"
```

Establece los conjuntos `ACCOUNT_ID` y `GATEWAY_ID` en el entorno de trabajador. Configura `AI_TOKEN` como un secreto de trabajador, con acceso AI a Workers. Habilita Jev en el gateway y elige tres identificadores de modelos de llamada a herramientas disponibles en `ROUTINE_MODEL`, `REASONING_MODEL` y `ADVANCED_MODEL`. Por ejemplo, [Llama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) es compatible con la llamada a funciones.

## Código de la aplicación

Llame a `ask` a través de un controlador autenticado, utilizando las herramientas autorizadas, un almacenamiento duradero y una sesión confiable. Guarde el valor devuelto por `threadId` en esa sesión, después de que se realice la transacción con éxito.

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { workersJev } from '@agent-inside/core/cloudflare';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

export function ask(env, question, storage, session, tools) {
  const chat = createOpenAICompatible({
    name: 'workers-ai',
    baseURL: `https://api.cloudflare.com/client/v4/accounts/${env.ACCOUNT_ID}/ai/v1`,
    apiKey: env.AI_TOKEN,
  });
  const agent = createAgent({
    model: aiSdk({ model: chat, jev: workersJev(env.AI, env.GATEWAY_ID) }, {
      routine: env.ROUTINE_MODEL,
      reasoning: env.REASONING_MODEL,
      advanced: env.ADVANCED_MODEL,
    }),
    tools,
    storage,
  });
  return agent.run(question, { scope: [session.tenantId, session.userId], threadId: session.threadId });
}
```

La función auxiliar de vinculación llama a `typesafe/jev-1.14.0` y normaliza el consumo. Para estas decisiones desactiva los registros y la caché de la pasarela y fija un tiempo de espera de 1800 ms. Si no se puede clasificar, se elige el nivel de razonamiento. Si la revisión no está disponible, no se aprueba ninguna acción ni respuesta. El entorno de ejecución consulta primero el coste indicado en la respuesta. Si no consta, espera hasta 150 ms a que aparezca el registro correspondiente en la pasarela, siempre que la respuesta incluya un identificador de registro y la vinculación permita consultarlo. Nunca activa el registro. Si no hay ningún importe disponible, la opción [tarifas](../usage.md#usage-and-cost) puede proporcionar estimaciones para Jev y cada modelo de respuesta. Sin un desglose completo, `usage.cost` vale `null`.
