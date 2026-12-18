---
title: "Agent API"
sourceRevision: c6eacd96d1993a28faf814b1bd86f1a0e89b4380966a3e76c6f849caed935f97
---

Prueba la [primera conversación](README.md#ask-about-a-table) para ver un ejemplo ejecutable. Aquí puedes consultar cómo registrar herramientas, ejecutar un turno y leer el resultado.

## Registrar una sola vez

Se importa el elemento `createAgent` desde `@agent-inside/core`, para conexiones directas. Esto incluye los elementos [Chat Completions](providers/chat-completions.md), los transportes personalizados y Workers AI. La raíz también exporta los tipos `AgentOptions`, `AuthenticatedAgentOptions` y `Provider`. En el caso de un único [Modelo de AI SDK](providers/README.md#ai-sdk), se mantiene la fábrica raíz y se pasa `model: aiSdk(languageModel)`. En el caso de herramientas alojadas o enrutamiento en niveles, se pasa `model: aiSdk(provider, models)`. Los ajustes predeterminados incluyen los niveles de ruta por defecto.

Para una conversación que no involucre `request` ni `replies`, utilice `type InventoryAgent = AgentOf<typeof options>` de la lista `@agent-inside/core` para la inyección de dependencias. Utilice `satisfies` para verificar los valores de configuración, sin necesidad de ampliar los nombres de las herramientas o los parámetros de ejecución. Para solicitudes personalizadas y respuestas controladas, inferir el tipo de datos directamente con `typeof agent` o `ReturnType<typeof buildAgent>` en la propia fábrica de datos. Para un formateador de respuestas personalizado, proporcione el tipo de resultado a `createAgent<Reply>`.

`AgentInput` acepta texto o [Partes de contenido ordenadas](client-input.md). Cada llamada inicia una “run”. Un hilo se conecta con un único “propietario” y con una conversación específica. Un `RunResult` informa sobre el resultado de una “run”.

Una ejecución es una invocación, ya sea una llamada puntual o una operación delegada. Un turno es el par de pregunta y respuesta que se guarda en el historial de la conversación. `StreamedRun` expone valores `RunEvent`. Lee el último `event.result` o espera a que se resuelva `stream.result`. Los observadores de `AgentEvent` del servidor solo reciben el estado y los datos contables. El manejador de la pantalla recibe un `RequestContext` independiente con permisos y servicios limitados a la solicitud HTTP actual.

Declara los servicios donde los utilice cada herramienta. Por ejemplo, anota su manejador como `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)`. El agente deduce del registro el contexto necesario y los nombres de las herramientas. Pasa los servicios al ejecutar la operación o proporciónalos mediante la autorización. Consulta [Ejemplo de aprobación tipo](invocation.mts).

Ambos métodos también aceptan un [Fetch Request](http.md) autenticado como primer argumento. Para un [Solicitud de pantalla tipo “typed”](screen.md), se debe proporcionar `request: { schema, prepare }` en `createAgent`. Este método se encarga de la validación, la preparación y la entrega de las respuestas. Los agentes de texto ordinarios pueden devolver directamente `turn.toResponse()`. Un [Resultado estructurado](invocation.md#get-a-typed-result) completo requiere la intervención de un serializador.

### Revisión del modelo

Mantén la configuración predeterminada para una revisión completa. Si predominan las lecturas, reduce las llamadas al modelo definiendo `review` al crear un agente directo, de AI SDK o estructurado.

```ts
const agent = createAgent({ model, tools, review: 'writes' });
```

| Moda | Qué comprueba el revisor |
| --- | --- |
| `all` (Valor predeterminado) | Búsquedas, operaciones, respuestas y resúmenes de las conversaciones |
| `writes` | Operaciones que no se corresponden con búsquedas conocidas o respuestas integradas, además de resúmenes de las conversaciones. |
| `off` | Nada, incluyendo los resúmenes de las conversaciones. |

El hecho de omitir la revisión puede permitir que respuestas incorrectas lleguen a los usuarios. Una respuesta completada por sí sola no garantiza que la reserva haya tenido éxito. Para ello, se debe utilizar el registro de ejecución de la aplicación. La clasificación, las restricciones, la autorización necesaria, la aprobación humana requerida, la validación del esquema y los límites pres

## Crear un agente

Comience con `createAgent({ model, tools })` para obtener un [Conexión directa](providers/README.md). Asigne a cada nombre de operación un [herramienta](conversations.md#actions-and-existing-tools). Añada `storage` para poder guardar las conversaciones. Cree el agente una sola vez, y asocie al llamante actual en cada ejecución.

| Método | Valor devuelto | Cuándo usarlo |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | Inicie una conversación o proporcione una identificación guardada. |
| `agent.runStreamed(message, options?)` | `StreamedRun` | Observa el progreso en tiempo real y espera el resultado final. |
| `agent.startThread({ scope }?)` | `Thread` | Mantén un control sobre el nuevo `id`. |
| `agent.resumeThread(id, { scope }?)` | `Thread` | Seleccione una ID guardada y verifique la propiedad de esa ID en la próxima ejecución. |
| `thread.run(message, options?)` | `Promise<RunResult>` | Continúe con el propietario del mango y la identificación correspondiente. |
| `thread.runStreamed(message, options?)` | `StreamedRun` | Continúe con los eventos de progreso. |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | Con las interrupciones habilitadas. [Aprobar o rechazar una acción almacenada.](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | Con los puntos de control activados. [Recuperar una ejecución guardada](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | Con los puntos de control activados. Se descarta un punto de control de lectura válido. |

Cuando configure `storage.conversations` o utilice un [Catálogo de herramientas manuales](tools.md#share-a-catalog-across-requests), proporcione un `scope` derivado del servidor cuando inicie o reanude un hilo, o en cada ejecución del agente. Los agentes autenticados derivan el identificador del propietario a partir de `principal`. El ID del hilo selecciona la conversación correspondiente. El alcance identifica quién puede utilizarlo.

Una fábrica que realiza el reenvío de una solicitud de tipo `AgentOptions` puede utilizar puntos de control. Los solicitantees deben proporcionar un rango de valores y utilizar textos específicos para indicar las capacidades de la configuración en cuestión. Utilice `satisfies AgentOptions` para mantener las características exactas de la configuración específica.

## Agentes autenticados

Cuando un herramienta declara permisos, es necesario configurar al agente con [autor](../../sdk/typescript/auth/README.md). Cuando `createAuth` recibe un catálogo de permisos, tanto el agente como MCP rechazan los permisos desconocidos al momento de la registración. Cada usuario puede recibir solo una parte del catálogo de permisos. Es necesario asignar un “principal de confianza” en cada ejecución del agente, o bien asignarlo una vez con `agent.startThread({ principal })`. La política indica qué servicios son permitidos, en qué ámbito y qué permisos se conceden. Los solicitantees no pueden anular estas políticas.

En el caso de la inyección de dependencias, verifique los valores extraídos utilizando `satisfies`. Mantenga las claves de herramientas y los tipos de servicios que se han inferido.

```ts
import { createAgent, type AuthenticatedAgentOptions, type AuthenticatedRunOptions } from '@agent-inside/core';
import type { Principal } from '@agent-inside/auth';

const options = { model, tools, auth } satisfies AuthenticatedAgentOptions<typeof tools, Principal>;
const agent = createAgent(options);
const request = { principal, threadId } satisfies AuthenticatedRunOptions<Principal>;
const turn = await agent.run(message, request);
```

Un servicio separado MCP puede utilizar `AuthenticatedMcpServerOptions<typeof tools>` desde `@agent-inside/mcp`. Su autenticación debe verificar las credenciales de usuario. Una política de sesión dentro de la aplicación por sí sola no es suficiente para lograr esto.

## Opciones de ejecución

Las siguientes opciones corresponden a un agente sin política de autenticación. Para un agente autenticado, pasa `principal` y, opcionalmente, `threadId`, `budget`, `limits`, `output` y `signal`. Un hilo autenticado y vinculado ya tiene su propia identidad. Usa `ephemeral: { screen: 'inventory' }` para enviar hasta 16 KiB de datos JSON al ejecutar, transmitir, recuperar o continuar. Solo reciben esos datos la generación y su revisión. Vuelve a proporcionarlos en cada invocación. Nunca se guardan directamente en el historial, los resúmenes, los puntos de control ni los eventos. El modelo podría copiarlos en una respuesta guardada o en un argumento de herramienta. Conserva los secretos en `context` privado.

La reanudación y la recuperación autenticadas aceptan `ephemeral`, `signal`, `limits` y, con puntos de control, `budget`. Pasa la cuenta de presupuesto original. La recuperación de lecturas contabiliza las nuevas llamadas al modelo.

Envíe una cadena de texto no vacía. En el momento de ejecución, se restaura la historia previa. TypeScript infiere los nombres de las herramientas y el contexto de servicio necesario a partir de las herramientas registradas. Un manejo de hilos solo acepta el ámbito del propio hilo. Es necesario proporcionar permisos, servicios y opciones de cancelación en cada ejecución. Al pasar estos datos al constructor o al asignar un presupuesto al manejo del hilo, se debe hacerlo antes

| Opción | Valor predeterminado | Significado |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | Nuevo UUID | Solo agentes. Guarde la identificación de la ronda completada, por separado, en el chat. |
| `scope` | Opcional para chats locales y no duraderos. | Es necesario utilizar identidades confiables, como `[tenantId, userId]`, para las bases de datos de conversaciones configuradas, los catálogos manuales y para el procesamiento de datos sin necesidad de autenticación. |
| `context` | No hay servicios disponibles. | Objeto privado que reciben los controladores de herramientas. Obligatorio si el tipo de la herramienta exige contexto. |
| `allowedTools` | Todos los herramientas | Lista explícita de nombres registrados. Pasar `[]` para rechazar todas las herramientas de aplicación. El valor explícito `undefined` es inválido. |
| `budget` | Presupuesto para la startup; de lo contrario, no existe límite de cuentas. | Proporcione un límite de tokens al inicio o por cada ejecución. Utilice `{ limitTokens, usedTokens, accountId }` para compartir el saldo restante. |
| `limits` | Límite máximo para las startups | [Pasos estrechos, tokens, intentos de conexión, resultados o tiempos de espera excesivos.](invocation.md) para esta llamada. |
| `output` | Texto | Proporciona un esquema Standard Schema con un conversor de entrada JSON Schema para un [resultado tipado](invocation.md#get-a-typed-result). |
| `signal` | No hay cancelación. | Pase un `AbortSignal` desde la solicitud, o utilice un controlador de aborto. |

El [presupuesto](usage.md) también puede especificar `maxTurnTokens`, un `store`, [`holdTtlMs`](usage.md#abandoned-reservations) o `monthlyTokens` en lugar de `limitTokens`. Sin una ID de cuenta, el límite de uso por ejecución se aplica dentro del ámbito del propietario. El límite de uso inicial cubre todo el agente. Cambiar la ID de la conversación no restablece la cuenta.

Nunca expandas JSON del usuario en las opciones de ejecución. Determina los permisos en el servidor y comprueba el acceso en cada herramienta. Consulta [Cambios en las permisos](http.md#per-user-tool-permissions).

### Ejecutar sin historial de conversación

```ts
const result = await agent.run('Summarize current stock', { threadId: null });
```

Omita `threadId` para iniciar una conversación. Si se pasa una ID existente, se continuará con la conversación. Si se pasa `null`, se realizará una solicitud sin necesidad de un hilo de ejecución. El agente omite los bloqueos de conversación, y puede leer y escribir datos. Se aplican las mismas permisos, requisitos del propietario, limitaciones y contabilidad de uso. El resultado tiene `threadId: null`, y la respuesta omite `X-Thread-Id`. Las interrupciones y los puntos de control de ejecución requieren un hilo de ejecución. Un hilo de ejecución almacenado siempre mantiene su propia identidad.

## RunResult

Usa `turn.finishReason` para acotar `RunResult`. Si la operación se completa correctamente, lee la respuesta de `turn.text`. Para objetos finales específicos de la aplicación, consulta [Respuestas estructuradas](structured.md).

| Campo | Contrato |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| `text` | Respuesta aceptada o mensaje de error en inglés |
| `runId` | ID de ejecución en el lado del servidor. Se utiliza para [Recuperación de puntos de control](execution.md). |
| `output` | El resultado fue validado únicamente para el caso en el que [ejecución tipada](invocation.md#get-a-typed-result) ya se ha completado. |
| `threadId` | Se ha intentado el ID en esta ronda. Un primer intento fallido no genera ninguna conversación guardada. |
| `usage` | `totalTokens` y `cost` en USD de esta ejecución (cada uno puede ser nulo), más `calls` por inferencia |
| `budget` | Opcionales después del acuerdo de liquidación: `limitTokens`, `usedTokens` y `remainingTokens` |
| `trace` | Decisiones de enrutamiento en el lado del servidor, llamadas, revisiones y actividades relacionadas con herramientas. |
| `errorCode` | Código legible por máquinas en una vuelta fallida. [Por favor, traduzca este texto en su aplicación.](http.md#translate-assistant-errors). |
| `toResponse()` | Respuesta de “Fetch” con un error del tipo [campos del cliente](http.md#share-one-agent) o HTTP. |

Lee `turn.usage.inputTokens` y `turn.usage.outputTokens` por separado. Si falta un recuento en alguna llamada, esa parte del total pasa a ser `null`. Comprueba `usageStatus` en cada llamada antes de tomar los totales como una factura completa.

## Finalización y recuperación

| FinishReason | Valor | ¿Qué hacer? |
| -------------- | ----------------- | ----------------------------------------------------------------------------- |
| Completado. | `completed` | Mostrar la respuesta y mantener el ID. |
| Interrumpida | `interrupted` | Mostrar `turn.interrupt.summary`, mantener el ID del hilo y tomar una decisión explícita al respecto. |
| MaxSteps | `max_steps` | Pídanse aclaraciones o revise el límite de pasos. |
| BudgetExceeded | `budget_exceeded` | Compruebe los fondos restantes antes de intentarlo de nuevo. |
| Cancelado | `cancelled` | Deje de mostrar el progreso y haga un resumen de la trabajo ya realizado. |
| Error | `error` | Verifique `errorCode`. Por ejemplo, `thread_not_found`, `unavailable` o `internal_error`. |

Las ejecuciones completadas, pero interrumpidas, permanecen en ese estado. Se deben utilizar claves de idempotencia para las escrituras, y también [Arreglar resultados inciertos](confirmation.md#reconcile-an-uncertain-write). Una reserva rechazada puede no tener ningún saldo. En caso de fallo en el proceso de liquidación, se mantiene el uso observado, pero no se puede confirmar el saldo real. Es necesario reconciliar esta información con la de tu tienda.

Se pueden producir errores debido a configuraciones inválidas, IDs incorrectos, nombres de herramientas desconocidos y asignaciones de reservas incorrectas. Es necesario manejar estos errores de integración de forma separada, en lugar de tratarlos como parte del resultado fallido de la ejecución. Un ID correctamente formado, pero perteneciente a un ámbito incorrecto, genera el resultado `thread_not_found`. Nunca se debe

## Transmisión de eventos

Pase los datos que llegan directamente a su agente, después de autenticar al llamante y limitar el tamaño de la solicitud. Elija cómo su sistema responderá a dicha solicitud.

```ts
// JSON
return (await agent.run(request)).toResponse();
```

```ts
// Eventos enviados por el servidor
return agent.runStreamed(request).toResponse();
```

En el cliente, se mostrará el progreso mientras el agente trabaja. La respuesta final llega después de que se hayan realizado las comprobaciones configuradas. El stream no contiene ningún texto preliminar ni datos relacionados con tokens.

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/api/chat' });
const result = await client.send(message, { onProgress: setProgress });
```

Consulte [HTTP](http.md) para obtener información sobre autorización, almacenamiento de sesiones y migración de datos. Para obtener un resultado estructurado, proporcione la misma función explícita `serialize` a `toResponse({ serialize })`, tal como se hace en el caso de un turno completo.

### Observar eventos en el servidor

Use `events` para la entrega personalizada, o [Guíar y cancelar](execution.md). Elija uno de los consumidores por cada ejecución, ya sea `events` o `toResponse()`. Ambos métodos dejan `result` disponible, sin necesidad de iniciar una segunda ejecución.

```js
const { events, result } = agent.runStreamed(message, options);
for await (const event of events) {
  if (event.type === 'stage.started') console.log(event.stage);
}
const turn = await result;
```

Cada evento incluye un identificador de intento (`runId`), un identificador de ejecución raíz (`rootRunId`), una secuencia `sequence` que empieza en uno y una marca de tiempo Unix en milisegundos (`timestamp`). Usa la secuencia para ordenar los eventos de un intento. El flujo conserva la numeración, por lo que un salto puede corresponder a un evento exclusivo del servidor. La recuperación inicia otro intento. Usa `usage.recorded.entry.runId` para agrupar los cargos de los distintos intentos de una misma ejecución con puntos de control. Elimina duplicados por `entry.id`. La contabilidad usa el registro interno aunque falle el observador o nadie consuma el flujo.

Los mensajes inválidos y los IDs de hilos incorrectamente formados causan un error en la ejecución del programa. En ese caso, el iterador solo produce el valor `run.completed`, y el observador del servidor no recibe ningún evento. Un ID válido, sin embargo, se utiliza para realizar la búsqueda de almacenamiento, y así se emiten ambos eventos relacionados con el ciclo de vida del modelo. En ninguno de estos casos se llama a ningún modelo

La ejecución empieza de inmediato. Consumir `events` es opcional. Una ejecución válida emite `run.started`, informa del progreso y finalmente emite `run.completed` con el mismo RunResult que `result`. Comprueba el motivo de finalización incluso si el proceso termina. Si se rechaza la ejecución, tanto el iterador como el resultado informan del fallo. Para cancelar, pasa una señal. Nunca reenvíes al navegador el evento final completo, pues incluye diagnósticos del servidor.

## Observar una ejecución

Transfiera los datos desde `onEvent(event)` hasta `createAgent`, con el valor `replies.onEvent`, para los planes de respuesta personalizados. Importe el conjunto de datos discriminativo `AgentEvent` desde el mismo punto de entrada. Cada ejecución aceptada tiene un valor aleatorio `runId`. Las ejecuciones concurrente en un agente compartido pueden ocurrir simultáneamente. Utilice la pareja `(runId, stepId)` para correlacionar el progreso con `turn.trace`. Los identificadores son de carácter diagnóstico, y nunca deben ser utilizados como credenciales.

| Evento | Significado |
| --- | --- |
| `run.started` | La ejecución ha comenzado. La procesamiento de HTTP y las verificaciones de configuración se realizan fuera de la ejecución principal. |
| `route.selected` | Dificultad mínima y nivel de modelo seleccionado. |
| `stage.started` / `stage.completed` | Se trata de un intento de clasificación, generación, revisión o compactación de los datos. La finalización del proceso incluye el estado de los datos, los tokens reportados y, si es conocido, el modelo utilizado en el proceso. |
| `review.completed` | La etapa de revisión relaciona su veredicto con una generación o resumen, a través de `targetStepId`. Una generación rechazada sigue generando costos en tokens. |
| `tool.started` / `tool.completed` | Se trata de un mensaje local, después de su validación y revisión. Incluye herramientas integradas para enviar respuestas. La información sobre el estado del mensaje indica si está completado, si se ha propuesto, si se requiere confirmación, si ha sido rech |
| `usage.recorded` | Solo en el servidor. Una entrada de uso inmutable por intento de llamada al modelo o de envío de una herramienta. |
| `run.completed` | Un estado final después de la resolución de cualquier problema o situación, incluyendo los fracasos y las cancelaciones. Incluye totalTokens y un estado estable errorCode, si este está disponible. |

`startedAt` representa el tiempo en milisegundos, según el formato Unix. `durationMs` mide el tiempo transcurrido. Las operaciones anidadas pueden referenciar a una herramienta que está dentro de ellas, utilizando el parámetro `parentStepId`. Utilice `tool.completed.status` para inspeccionar una acción local. Véase [Confirmación y resumen](confirmation.md).

El observador recibe únicamente los metadatos. Se recomienda que los nombres de los modelos y herramientas no contengan información personal. Los argumentos, el texto de los prompts, los resultados obtenidos, las ID de las hilos, así como los detalles de las excepciones, no forman parte de los eventos del observador. Los eventos de progreso coinciden con `runStreamed()`. El flujo de datos confiable también incluye una ID del hilo al inicio, y un resultado de ejecución en caso de éxito o en caso de fallo. HTTP SSE mantiene su propio formato de transmisión de datos. La recepción de encab

Los llamados de retorno se ejecutan de forma sincrónica, según el orden de los eventos. Las promesas devueltas no se esperan. Los errores se manejan de manera aislada. Es recomendable utilizar llamados de retorno rápidos y organizar un registro de auditoría adecuado dentro de la transacción comercial, si es necesario. La autorización se maneja dentro de la política y el herramienta correspondientes. Se utiliza `turn.usage` para el proceso de contabilidad. Una etapa fallida,

### Registrar un turno en el servidor

La función `summarizeRun(turn, imageUsage)` de `@agent-inside/core` devuelve `completedTools` (nombres únicos en el orden de la traza), `model` (la última generación o un valor nulo), `inputTokens` y `outputTokens`. Las llamadas adicionales opcionales proporcionan ambos recuentos. Pasa null si desconoces el recuento y undefined si se omitió la llamada. Un recuento desconocido solo vuelve nula la suma correspondiente. Este informe nunca modifica `turn.usage`, los costes ni la liquidación del presupuesto. Mantén los nombres de las herramientas en el servidor.

## Elegir el límite de integración

| Punto de entrada | Registro de herramientas | Admisión |
| ------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `createAgent` | Se debe utilizar el constructor de raíz `tool` con cada adaptador de modelo. | `budget: { limitTokens }` o un [Reservas específicas para cada proveedor](providers/README.md) |
| [`run(request)` y `runStreamed(request)`](http.md) | Sirve JSON o SSE. | Primero, se debe autenticar y limitar el tamaño de las solicitudes. |
| `createAgent({ model, tools, request })` | Herramientas portátiles seleccionadas por `prepare` | `allow` se ejecuta después de la validación y antes de la preparación. |
| `createAgent({ model, tools, replies })` | Lecturas nombradas para el texto; herramientas terminales para las respuestas escritas. | Límite de tokens o reserva con `maxOutputTokens` |

Los adaptadores de SDK aceptan herramientas creadas con el constructor raíz `tool`. En un endpoint estructurado, autentica y autoriza la solicitud antes de llamar a [`assistant.handle(request)`](http.md#return-an-http-response).

## Configuración de TypeScript

La entrada de raíz utiliza solo los proveedores directos con Core. Importa `aiSdk` desde `@agent-inside/core/ai-sdk` para envolver el modelo SDK. Incluye también el elemento correspondiente `@types/node` en las dependencias de desarrollo para los tipos Node HTTP y Buffer. La primera conversación se verifica con TypeScript 5.9, `strict` y `NodeNext`.

Con `exactOptionalPropertyTypes` también habilitado, AI SDK 6.0.220 reporta errores de tipo de herramienta en su archivo de declaraciones. Si su proyecto lo permite, `skipLibCheck` omite las comprobaciones de declaraciones, pero mantiene las comprobaciones de tipo en su aplicación. La entrada directa de `/structured` evita la dependencia de AI SDK, y se prueba con propiedades opcionales exactas y comprobaciones completas de declaraciones.

El [Mapa de origen](../../sdk/typescript/core/src/README.md) conecta las API públicas con los módulos de enrutamiento, ejecución, contexto y proveedores.

Para probar la compilación local en una aplicación separada, utilice [Empaquetar el área de trabajo principal.](../../CONTRIBUTING.md#try-the-package-in-another-project).

## Límites de la API pública

Empieza con `@agent-inside/core` para los agentes, las herramientas, los permisos, el análisis de solicitudes HTTP y los errores. Usa `/client` para las solicitudes del navegador, `/provider` para conectar un modelo y `/testing` para comprobar el almacenamiento de la aplicación.

| Tarea | Importación desde |
| --- | --- |
| Vincula un mapa de herramientas, obtiene una vista previa o lee los datos de protección. | `/tools` |
| Devuelve los datos de la aplicación ingresados. | [`/structured`](structured.md) |
| Guarde los transcritos o valide los puntos de control. | [`/context`, `/context/schema`](context.md) |
| Verifique la instantánea de permisos verificada con `scopeGrant`. | `@agent-inside/core` |
| Conecte un modelo específico: SDK | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## Compatibilidad antes de la versión 1.0

[Guía de contexto](context.md) enumera las funciones auxiliares públicas de transcripción, respuesta y almacenamiento. Las demás exportaciones de `/context` y `/context/schema` son experimentales. Los archivos internos quedan fuera de las exportaciones del paquete. También son experimentales las decisiones detalladas de enrutamiento en `turn.trace` y la estructura del libro contable mensual. Usa `onEvent` para las notificaciones del ciclo de vida. El formato versionado de los hilos cuenta con su propio [Contrato de almacenamiento](execution.md).

Los [Informes de API](../../test/api/) indican el estado de cada punto de entrada.

## Elegir los paquetes

Comience con `@agent-inside/core`. Instale cualquier extensión en la misma versión exacta que Core.

| Integración | Añadir a Core | Dependencias adicionales |
| --- | --- | --- |
| MCP sobre HTTP | [`@agent-inside/mcp`](mcp.md) | `zod@^4.5.4` |
| Tokenes personales o OAuth | [`@agent-inside/auth`](../../sdk/typescript/auth/) | `@cloudflare/workers-oauth-provider@^1.4.2` para Workers OAuth |
| OpenTelemetry | [`@agent-inside/otel`](../../sdk/typescript/otel/) | `@opentelemetry/api@^1.10.0` |

Para una conexión directa de tipo Chat Completions, basta con utilizar solo Core. Verifique las importaciones que utiliza para obtener las dependencias adicionales necesarias.

| Core Importación | Instale junto a Core. |
| --- | --- |
| Raíz, `/client`, `/provider`, `/testing`, `/context`, `/structured` | Nada |
| `/tools`, `/context/schema`, `/cloudflare` | `zod@^4.5.4` |
| `/ai-sdk`, `/vercel` | `ai@^6.0.191` y `zod@^4.5.4` |
| `/openrouter` | AI SDK 6, Zod 4 y [Dependencias pares de OpenRouter](providers/openrouter.md) |

Los esquemas de herramientas en la raíz API utilizan el esquema estándar y el esquema Standard JSON Schema. Instale Zod 4 cuando sus herramientas utilicen Zod.
