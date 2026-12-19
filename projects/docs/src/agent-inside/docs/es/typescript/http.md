---
title: "HTTP"
sourceRevision: b2d1e05bff88bf5bc86053e87684b6e64f4b26b2448ba1534bb4d586cc85f632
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

Registra modelo y herramientas una vez por worker y vincula el almacén de conversaciones. En cada solicitud autentica al usuario y determina sus permisos antes de pasar contexto privado a `run`.

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// Server startup
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock } }).threads(storage);

// Called for each authenticated POST
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Pick<Services, "inventory">,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    context: { ...context, canReadStock },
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

Deriva `scope` de la sesión autenticada en cada solicitud, incluidas aprobación y recuperación. Incluye inquilino, usuario, recurso elegido y una revisión de pertenencia que cambie al revocar o renovar. Vincula una referencia nueva por solicitud.

Pasa un objeto privado para una instantánea o una función para permisos variables. Core la llama tras adquirir el bloqueo y vuelve a comprobar disponibilidad antes de ejecutar. Devuelve `null` para denegar el turno, incluso si las mismas herramientas actuarían sobre otros registros. Los servicios originales siguen vinculados durante el turno.

```ts
const { tenantId, userId, shopId, revision } = session;
const scope = [tenantId, userId, shopId, revision];
const context = async () => {
  const member = await membership(tenantId, userId, shopId);
  return member?.revision === revision ? member.services : null;
};
return agent.handle(request, { scope, context });
```

Define `enabled: (ctx: Shop) => ctx.canReadStock` en la herramienta de inventario. Las herramientas deshabilitadas no se descubren ni se invocan directamente. Exige titularidad del registro y vuelve a comprobar los permisos variables en el servicio antes de confirmar escrituras.

El agente separa historiales según los nombres efectivos de herramientas sin importar el orden. Inicia otro chat tras cambios de permisos. Para invalidar el historial cuando las mismas herramientas exponen registros distintos incluye una versión de permisos en `scope` y fija un `budget.accountId` estable para mantener la cuenta de facturación. Los registros antiguos siguen sujetos a la política de retención.

Cuando cambia el acceso, elimine la ID del chat y ocúltese el transcripción anterior. Si el servidor detecta una discrepancia, devuelva el código 404, elimine la ID caduca de esa sesión y permita al usuario iniciar un nuevo chat con su próximo mensaje. Nunca reproduzca automáticamente cualquier escritura que pueda haber ocurrido. Mantenga el mismo cuenta de facturación.

## Pasar contexto privado a una consulta

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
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

En el flujo de reservas, el usuario autenticado recibe de inmediato una solicitud para elegir una reserva sin consumir tokens. Tras la selección, el mismo cliente de esquema recibe una solicitud de confirmación. Solo se cambia el número de personas con una aprobación explícita en el hilo correspondiente. Consulta las [comprobaciones para producción](examples.md#take-the-booking-example-to-production).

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

Para conversaciones estándar `agent.handle(request, { context })` negocia JSON o SSE. Proporciona el mismo ámbito de confianza que para `run`. Usa `run` y una proyección explícita de salida para datos tipados.

Valida los cuerpos personalizados en el controlador y pasa el mensaje a `agent.run`. Usa [salida tipada](structured.md) para respuestas propias o `agent.handle(request, { context })` para el endpoint JSON estándar.

### Convertir los errores del asistente

En el caso de `agent.run()`, verifique `turn.finishReason` antes de mostrar `turn.text`. En caso de fallo, la conversación se mantiene en su estado anterior, y el tiempo utilizado incluye el trabajo ya realizado. El controlador HTTP devuelve la respuesta de error correspondiente y omite el proceso de guardado de la sesión. Una revisión no realizada es considerada como `unavailable`. Una propuesta rechazada, después de haber realizado todos los intentos posibles, se considera como `exhausted`.

Los errores predeterminados incluyen un `code` estable y un `message` en inglés. Importa `AgentErrorCode` desde `@agent-inside/core` en el cliente para traducirlos. Por ejemplo, un error HTTP 429 puede indicar `BudgetBusy` (reservas pendientes), `BudgetExceeded` (cuota agotada) o `RateLimited` (frecuencia de solicitudes). La aplicación sabe cuándo se renueva su cuota.

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

Tras el primer aviso de progreso, el evento SSE `error` contiene un objeto JSON con un campo numérico adicional `status`. Este evento sustituye al anterior, que solo incluía el estado. Nunca se copian al flujo los cuerpos de respuesta personalizados ni los diagnósticos de las excepciones. Los códigos predeterminados son 422 si se agotan los intentos (`Exhausted`), 503 si el modelo no está disponible (`Unavailable`) y 499 en caso de cancelación (`Cancelled`). Estos códigos cubren los fallos del entorno de ejecución. La autenticación y los límites del cuerpo siguen a cargo del host.
