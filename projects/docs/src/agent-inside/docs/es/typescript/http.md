---
title: "HTTP"
sourceRevision: b87418a339119eadcfddf97152b09b240e4267f97b9578268d5f1eed1e9e52e9
---

Permite que el personal consulte las existencias desde la aplicación. Vincula cada solicitud al restaurante al que tenga acceso el solicitante.

## Publicar un agente existente por HTTP

Después de la autenticación y las verificaciones relacionadas con el tamaño de la solicitud, se pasa la solicitud a tu agente existente. Tanto el agente Core como el agente AI SDK son compatibles con estos métodos.

```js
// Envíe el progreso realizado y una respuesta final para una sola pregunta.
export function POST(request) {
  return agent.runStreamed(request, { threadId: null }).toResponse();
}
```

Para JSON, usa `return (await agent.run(request, options)).toResponse()`. El método elige el formato independientemente de `Accept`. El flujo se abre con el primer evento público de progreso. Un rechazo anterior conserva el estado HTTP y el cuerpo JSON. Una vez abierto, el flujo termina con un único `reply` o `error`, salvo que el cliente se desconecte. Cancelar el cuerpo de la respuesta envía una señal a la ejecución activa. Ambos métodos respetan también `request.signal` y cualquier señal del solicitante.

Las solicitudes que se encuentran en el mismo hilo de espera, esperan en orden de prioridad. Esto incluye el tiempo que se necesita para leer el cuerpo de la primera solicitud. Cancelar una solicitud en la cola de espera resulta en un código de error HTTP 499, sin que se lea el cuerpo de la solicitud ni se avance en la cola de espera. Configure un tiempo límite para la lectura del cuerpo de la solicitud en su servidor, de modo que se determine cu

¿Se está migrando desde `handleAgent`? Elimine su importación y el callback correspondiente. Pasar la solicitud como primer argumento, y mantener los ajustes relacionados con el servidor en el segundo argumento. Si el callback actualizó una sesión, mantenga esa actualización después de que termine el proceso.

Envíe un JSON POST junto con `{ "message": "How many bottles?" }`. El controlador también acepta archivos multipart enviados por `createAgentClient`. Verifique el contenido y los tipos MIME de los archivos antes de pasarlos al agente. Los campos adicionales del cuerpo de datos son rechazados. Si la aplicación necesita sus propios campos, utilice `readAgentRequest(request)` desde `@agent-inside/core` y verifique su `context` antes de usarlo. Mantenga los permisos, el alcance, el presupuesto y la propiedad de la cadena de procesamiento bajo el control del servidor.

## Compartir un agente

Se deben serializar las solicitudes relacionadas con el mismo chat, antes de leer el ID del hilo de la sesión, incluyendo la primera solicitud. Es importante mantener la memoria de almacenamiento del hilo y el registro de uso de los datos, cuando múltiples trabajadores sirven al mismo usuario.

Al inicio, es necesario registrar las herramientas, el proveedor de modelos, las instrucciones, la configuración de compresión y los adaptadores de almacenamiento. Se debe crear una instancia por cada servidor o trabajador, con una configuración común. En el momento de recibir una solicitud, se debe autenticar al usuario y determinar sus permisos antes de pasarle un contexto privado a `run`.

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// Inicio del servidor
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock }, storage });

// Se requiere que se realice cada solicitud POST autenticada.
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Services,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    allowedTools: canReadStock ? ['stock'] : [],
    context,
    budget: { limitTokens, usedTokens },
  });
  if (turn.finishReason === 'completed' || turn.finishReason === 'interrupted') session.threadId = turn.threadId;
  if (turn.errorCode === 'thread_not_found' && session.threadId === threadId) delete session.threadId;
  return turn.toResponse();
}
```

Para una sola pregunta, sin almacenamiento de conversaciones, se pasa por `threadId: null` y se omite la actualización de la sesión. La autorización, los límites y los controles de contabilidad siguen aplicándose. La aprobación y la recuperación requieren una conversación.

Tanto `preview` como `execute` reciben los valores actuales de `context` y `abortSignal`. Nunca incluyas secretos en los resultados de las herramientas. Verifica el acceso en cada solicitud y crea un ámbito nuevo si el usuario pierde el acceso al historial previo. Mantén una entrada de sesión por chat.

Protege el manejador anterior con un bloqueo de sesión. El ejemplo de ruta enlazado pone en cola los turnos que comparten un objeto de sesión en un proceso. Entre varios procesos, bloquea la sesión compartida desde la lectura del identificador del chat hasta que se guarde, incluida la primera solicitud. Bloquear solo el hilo no protege la asignación de un nuevo identificador. Consulta [Ejemplo de ruta](../../examples/typescript/server.mjs).

Para el streaming, devuelva `run.toResponse()` tan pronto como el primer evento de progreso esté listo. Mantenga el bloqueo de la sesión hasta que `run.result` se resuelva y las actualizaciones de la sesión se completen, incluyendo el caso de cancelación. Un HTTP 200 significa simplemente que el stream se ha abierto. Utilice el último turno para guardar el ID de la hilo. El navegador lo recibe en `meta.threadId` en la respuesta del terminal.

Las respuestas completadas incluyen `data.text`, `data.finishReason`, `meta.threadId`, `meta.usage.totalTokens`, y, opcionalmente, `meta.budget`. Las respuestas de la conversación JSON también incluyen `X-Thread-Id`. El prompt de aprobación contiene `data.text` y `meta.interrupt`. Se debe mantener en secreto el registro de las conversaciones y el contexto del servicio.

## Permisos de herramientas por usuario

Para los [Política de autorización compartida](../../sdk/typescript/auth/README.md), proporcione un `principal` verificado, en lugar de nombres de contextos, ámbitos o herramientas manuales. El servidor resuelve los permisos después de obtener el bloqueo de la cadena de ejecución. El servidor particiona el historial almacenado según el principio, versión de acceso, permisos y herramientas disponibles. Se utiliza una nueva versión de acceso después de revocar y restablecer la membresía. La clave de bloqueo es estable entre las diferentes versiones. El presupuesto por ejecución predeterminado es el mismo para todos los usuarios

Con su propia clave `AgentAuth`, utilice una clave de propietario estable, como `scope: [user.id]`. Esto también sirve para identificar la cuenta de facturación predeterminada. Proporcione `billingScope` solo cuando sea necesario que otra cuenta pague. Devuelva las claves actuales `accessVersion` y `credentialVersion` desde `authorize` en cada solicitud. Cambie la versión de las credenciales cuando la identidad sea revocada y reemitida, incluso si los permisos son los mismos.

Los siguientes ejemplos utilizan autorización manual.


Pasa `allowedTools` desde la capa de autorización del servidor. TypeScript deduce los nombres a partir del mapa de herramientas. Si te resulta útil, define las listas una sola vez por rol. El entorno de ejecución toma una instantánea antes de esperar las operaciones de entrada y salida y reutiliza los manejadores registrados.

| Opción de solicitud | Operaciones disponibles |
| ------------------------- | ------------------------------------------------------------------ |
| Se omite | Todos los herramientas registradas. Se deben utilizar únicamente para el catálogo, al que todos pueden acceder. |
| `allowedTools: ['stock']` | Solo la herramienta de inventario |
| `allowedTools: []` | No hay herramientas de aplicación. Sin embargo, el modelo sigue siendo capaz de responder o hacer preguntas. |

Nombres desconocidos y se pasa explícitamente `undefined` antes de la inferencia. Nunca se debe extender la solicitud JSON a estas opciones. Se deben mantener las mismas verificaciones de autorización en el servicio subyacente, incluyendo el acceso a los registros y la aprobación para las escrituras. La revocación del acceso en medio del proceso requiere que el servicio aplique ese cambio.

Se trata de una lista explícita de las particiones de la historia, basada en el conjunto de nombres, sin tener en cuenta las duplicaciones ni el orden en el que se presentan los datos. La omisión y la lista explícita utilizan particiones separadas. Cambiar este conjunto de nombres impide el acceso a los mensajes, observaciones y resúmenes anteriores. Se debe iniciar una nueva conversación después de un cambio en las permisos. Para invalidar la historia cuando los mismos herramientas muestran diferentes registros, es necesario incluir una versión de los permisos en `scope` y establecer un valor estable en `budget.accountId` para mantener el mismo cuenta de facturación. Los

Cuando cambia el acceso, elimine la ID del chat y ocúltese el transcripción anterior. Si el servidor detecta una discrepancia, devuelva el código 404, elimine la ID caduca de esa sesión y permita al usuario iniciar un nuevo chat con su próximo mensaje. Nunca reproduzca automáticamente cualquier escritura que pueda haber ocurrido. Mantenga el mismo cuenta de facturación.

## Pasar contexto privado a una consulta

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});
```

Vincula `context.inventory` con la tienda a la que puede acceder el usuario que está conectado. Solo `sku` proviene del modelo. Si el usuario cambia de tienda, es necesario resolver el acceso nuevamente y iniciar una conversación relacionada con esa nueva tienda. Un ID de hilo por sí solo no otorga ningún tipo de acceso.

El servicio de inventario se mantiene en el servidor. La cantidad que devuelve este servicio puede llegar a ser importante para el modelo y el revisor. Por lo tanto, se deben devolver solo los campos que son necesarios para dar la respuesta.

## Guardar una conversación administrada

Configure `storage.conversations` una sola vez. Es importante mantener un único ID de hilo por chat. Para más información sobre concurrencia e aislamiento, consulte [almacenamiento de hilos](conversations.md#continue-a-thread).

## Cliente de navegador

Tras compilar, ejecuta [Ejemplo de aprobación](../../examples/typescript/approval.mjs) con `node examples/typescript/approval.mjs`. El usuario autenticado recibe primero una solicitud inmediata para elegir una reserva, sin consumir tokens. Tras seleccionar una reserva, el mismo cliente de esquema recibe una solicitud de confirmación. Solo se cambia el número de personas si hay una aprobación explícita en el hilo del ámbito correspondiente. Consulta [Revisiónes de la producción](examples.md#take-the-booking-example-to-production).

```ts
import { createAgentClient } from '@agent-inside/core/client';

const chat = createAgentClient({ endpoint: '/assistant' });
const reply = await chat.send('How many bottles?');
if (reply.finishReason === 'completed') console.log(reply.data.text);
else console.log(reply.interrupt.summary);
console.log(reply.meta.usage.totalTokens, reply.meta.budget?.remainingTokens);
```

Cada respuesta satisfactoria de JSON y cada SSE `reply` terminal incluyen un contenedor `AgentResponse<T>`. El cliente valida este formato de transmisión y devuelve un `ClientResult<T>`. Tanto los clientes de texto como los de esquema exponen `meta` para la contabilidad y la identificación del hilo. Comprueba `finishReason` antes de leer los datos de negocio.

- `completed` expone `data`. Un esquema Standard Schema puede validar un array, un escalar o un objeto con su propio campo `budget`.
- `interrupted` expone `interrupt` y un valor no nulo de `meta.threadId`. Muéstrese el resumen y envíe la decisión a través del punto de acceso para el currículum autenticado. Este camino omite la validación de datos comerciales y deja el transcriptor local sin cambios.

Las respuestas incorrectas generan el código `AgentClientError`, con el estado 502.

```json
{"data":{"budget":15000},"meta":{"threadId":null,"usage":{"totalTokens":42}}}
```

Consulte [Enviar archivos adjuntos](client-input.md) para información sobre cómo realizar entradas de múltiples partes.

```ts
import { z } from 'zod';

const screen = createAgentClient({
  endpoint: '/screen',
  replySchema: z.object({ message: z.string() }),
});
const result = await screen.send('Stock?');
if (result.finishReason === 'interrupted') {
  console.log(result.interrupt.summary);
} else {
  console.log(result.data.message, result.meta.usage.totalTokens);
}
```

Pasa `{ onProgress: setProgress }` a `send` para mostrar la etapa actual desde una ruta de transmisión. El [Flujo de eventos](api.md#streaming) completo permanece en el servidor.

El cliente gestiona JSON, los eventos UTF-8 en streaming, la cancelación mediante `signal` y los códigos de error del servidor en `AgentClientError`. Si la cronología está cifrada, `history.prepare(message, context)` puede devolver `{ body, transcript }`. El cliente solo actualiza la transcripción cuando recibe la respuesta completa. Si el transporte ya proporciona autenticación, usa `createReplyDecoder` con el cliente HTTP existente.

## Devolver una respuesta HTTP

En una conversación estándar, `agent.handle(request, { context })` negocia JSON o SSE. Es necesario utilizar el mismo alcance de confianza o principal que en el caso de `run`. Se deben utilizar `run` y una proyección explícita de la salida para los datos de tipo tipo.

Para opciones de respuesta personalizadas y conexiones de entrega, utilice un modelo directo y `replies`.

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, tools, instructions, replies: {} });
return assistant.handle(request, {
  stream: true,
  defer: (work) => ctx.waitUntil(work),
});
```

El cuerpo de la solicitud POST por defecto es `{ message }`. Cuando un host ya ha procesado y validado una solicitud personalizada, se pasa `{ message: validatedText }` a `handle`. La señal de la solicitud se propaga por todo el sistema. En los casos de llamadas programáticas, `ask(question, signal?)` devuelve `{ reply, checkpoint, usage }`. La respuesta puede ser una Respuesta de rechazo o de fallo.

`assistant.handle` selecciona SSE si la solicitud indica una preferencia explícita por `text/event-stream`. En caso contrario, devuelve JSON. Una opción `stream` explícita prevalece sobre la negociación. El flujo emite `progress` seguido de `reply` o `error`. Cada evento `progress` contiene un objeto JSON con una cadena `stage` y otra cadena opcional `detail`, por ejemplo, `{"stage":"interpret"}`. Los clientes personalizados de SSE deben descodificar JSON aunque no haya detalles. Actualiza primero el servidor. El nuevo cliente requiere JSON y rechaza el progreso en texto plano de servidores anteriores. Un rechazo anterior al primer evento de progreso conserva su estado HTTP y el cuerpo JSON.

### Convertir los errores del asistente

En el caso de `agent.run()`, verifique `turn.finishReason` antes de mostrar `turn.text`. En caso de fallo, la conversación se mantiene en su estado anterior, y el tiempo utilizado incluye el trabajo ya realizado. El controlador HTTP devuelve la respuesta de error correspondiente y omite el proceso de guardado de la sesión. Una revisión no realizada es considerada como `unavailable`. Una propuesta rechazada, después de haber realizado todos los intentos posibles, se considera como `exhausted`.

Los errores predeterminados incluyen un `code` estable y un `message` en inglés. Importa `AgentErrorCode` desde `@agent-inside/core` en el cliente para traducirlos. Por ejemplo, un error HTTP 429 puede indicar `BudgetBusy` (reservas pendientes), `BudgetExceeded` (cuota agotada) o `RateLimited` (frecuencia de solicitudes). La aplicación sabe cuándo se renueva su cuota.

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

Tras el primer aviso de progreso, el evento SSE `error` contiene un objeto JSON con un campo numérico adicional `status`. Este evento sustituye al anterior, que solo incluía el estado. Nunca se copian al flujo los cuerpos de respuesta personalizados ni los diagnósticos de las excepciones. Los códigos predeterminados son 422 si se agotan los intentos (`Exhausted`), 503 si el modelo no está disponible (`Unavailable`) y 499 en caso de cancelación (`Cancelled`). Estos códigos cubren los fallos del entorno de ejecución. La autenticación y los límites del cuerpo siguen a cargo del host.
