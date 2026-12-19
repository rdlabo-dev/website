---
title: "Agent API"
sourceRevision: e46eb16730b685b51cae8e71a15206bce69f959956adf68c6a3089ef5f6910a7
---

Prueba el ejemplo ejecutable de [primera conversación](README.md#ask-about-a-table). Consulta firmas y parámetros en la [referencia de Core](reference/core/@agent-inside.core.md) o las importaciones públicas en el [índice de API](reference.md). Aquí se explica cómo registrar herramientas, ejecutar un turno y leer su resultado.

## Registrar una sola vez

Importa `createAgent` de `@agent-inside/core` para conexiones directas, como [Chat Completions](providers/chat-completions.md), transportes propios y Workers AI. La raíz exporta también los tipos `AgentOptions` y `Provider`. Para un solo [modelo de AI SDK](providers/README.md#ai-sdk) conserva la fábrica raíz y pasa `model: aiSdk(languageModel)`. Para herramientas alojadas o enrutamiento por niveles pasa `model: aiSdk(provider, models)`. Los preajustes incluyen niveles predeterminados.

Usa `type InventoryAgent = AgentOf<typeof options>` de `@agent-inside/core` para inyección de dependencias. Comprueba literales de configuración con `satisfies` sin ampliar los tipos de nombres de herramientas ni indicadores de ejecución.

`AgentInput` acepta texto o [Partes de contenido ordenadas](client-input.md). Cada llamada inicia una “run”. Un hilo se conecta con un único “propietario” y con una conversación específica. Un `RunResult` informa sobre el resultado de una “run”.

Una ejecución es una invocación. Un turno incluye pregunta y respuesta guardadas juntas en el historial. `StreamedRun` expone valores `RunEvent`. Lee el `event.result` final o espera `stream.result`. Los observadores `AgentEvent` del servidor solo reciben estado y contabilidad. Para una pantalla pasa los servicios privados en el segundo argumento de `handle`.

Declara los servicios donde los usa la herramienta. Por ejemplo, anota su controlador como `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)`. El agente infiere el contexto necesario y los nombres del registro. Pasa los servicios al ejecutar. Consulta el [ejemplo de aprobación tipada](invocation.mts).

Ambos métodos admiten también una [solicitud Fetch](http.md) autenticada como primer argumento. Valida los [cuerpos personalizados](screen.md) en la aplicación. Los agentes de texto pueden devolver `turn.toResponse()` directamente. Un [resultado estructurado](invocation.md#get-a-typed-result) completo requiere un serializador.

### Revisión del modelo

Core revisa operaciones propuestas, respuestas y resúmenes de conversaciones. Confirma las reservas mediante el registro de ejecución de tu aplicación. Autorización, aprobación humana obligatoria, validación del esquema y límites de presupuesto se aplican por separado.

## Crear un agente

Empieza con `createAgent({ model, tools })` para una [conexión directa](providers/README.md). Asocia cada nombre de operación a una [herramienta](conversations.md#actions-and-existing-tools). Crea el agente una vez y vincula al solicitante actual en cada ejecución.

| Método | Valor devuelto | Cuándo usarlo |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | Inicie una conversación o proporcione una identificación guardada. |
| `agent.runStreamed(message, options?)` | `StreamedRun` | Observa el progreso en tiempo real y espera el resultado final. |
| `agent.startThread({ scope }?)` | `Thread` | Mantén un control sobre el nuevo `id`. |
| `agent.resumeThread(id, { scope }?)` | `Thread` | Seleccione una ID guardada y verifique la propiedad de esa ID en la próxima ejecución. |
| `thread.run(message, options?)` | `Promise<RunResult>` | Continúe con el propietario del mango y la identificación correspondiente. |
| `thread.runStreamed(message, options?)` | `StreamedRun` | Continúe con los eventos de progreso. |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | Con una acción portátil versionada. [Aprobar o rechazar una acción guardada](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | Con los puntos de control activados. [Recuperar una ejecución guardada](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | Con los puntos de control activados. Se descarta un punto de control de lectura válido. |

Si configuras `storage.conversations`, proporciona un `scope` derivado en el servidor al iniciar o reanudar un hilo o en cada ejecución directa del agente. El ID de hilo selecciona una conversación. El ámbito identifica quién puede usarla.

Usa `satisfies AgentOptions` para conservar los nombres de herramientas. Conecta el historial persistente con `agent.threads({ conversations })`. Usa la referencia devuelta para cada solicitud que necesite ese almacén.

## Agentes autenticados

Tu aplicación autentica al solicitante. Proporciona [contexto y ámbito de confianza](http.md#per-user-tool-permissions) en el servidor. Cada herramienta usa su predicado `enabled` para decidir su disponibilidad.

Un servicio separado MCP puede utilizar `AuthenticatedMcpServerOptions<typeof tools>` desde `@agent-inside/mcp`. Su autenticación debe verificar las credenciales de usuario. Una política de sesión dentro de la aplicación por sí sola no es suficiente para lograr esto.

## Opciones de ejecución

Usa `ephemeral: { screen: 'inventory' }` para hasta 16 KiB de JSON al ejecutar, transmitir, recuperar o continuar. Solo la generación y su revisión reciben estos datos. Vuelve a proporcionarlos en cada llamada. Nunca se guardan directamente en el historial, resúmenes, puntos de control ni eventos. El modelo puede copiarlos a una respuesta guardada o un argumento de herramienta. Guarda secretos en el `context` privado.

Usa la misma cuenta de presupuesto al reanudar una aprobación o recuperar un punto de control. La recuperación de lecturas contabiliza las nuevas llamadas al modelo.

Envía una sola cadena no vacía. El entorno recupera el historial. TypeScript infiere nombres y contexto de servicios de las herramientas registradas. La referencia al hilo solo acepta el ámbito de su propietario. Pasa datos de acceso, servicios y cancelación en cada ejecución. Pasarlos al constructor o asignar presupuesto a la referencia del hilo provoca un error antes de llamar a modelos o herramientas.

| Opción | Valor predeterminado | Significado |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | Nuevo UUID | Solo agentes. Guarde la identificación de la ronda completada, por separado, en el chat. |
| `scope` | Opcional en chat local no persistente | Obligatorio con almacenes de conversaciones configurados y ejecución persistente. Usa ID de confianza como `[tenantId, userId]`. |
| `context` | Sin servicios | Objeto privado o función que devuelve el contexto actual o null. Obligatorio para herramientas cuyo tipo exige contexto. |
| `budget` | Ninguno | Proporciona una cuota de tokens por ejecución. Usa `{ limitTokens, usedTokens, accountId }` para compartir saldo. |
| `limits` | Valores del entorno | [Limita pasos, tokens, reintentos, salida o tiempo de espera](invocation.md) para esta llamada. |
| `output` | Texto | Proporciona un esquema Standard Schema con un conversor de entrada JSON Schema para un [resultado tipado](invocation.md#get-a-typed-result). |
| `instructions` | Ninguna | Instrucciones de confianza para esta llamada. |
| `onEvent` | Ninguno | Observa los eventos de esta llamada. |
| `signal` | No hay cancelación. | Pase un `AbortSignal` desde la solicitud, o utilice un controlador de aborto. |

El [presupuesto](usage.md) también admite `maxTurnTokens`, un `store` transaccional, [`holdTtlMs`](usage.md#abandoned-reservations) o `monthlyTokens` en lugar de `limitTokens`. Sin ID de cuenta, la cuota por ejecución sigue el ámbito del propietario. Usa el mismo `accountId` no vacío para compartir saldo. Cambiar el ID de conversación nunca reinicia la cuenta.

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

Cada evento incluye un ID de intento (`runId`), una `sequence` que empieza en uno y una marca Unix en milisegundos (`timestamp`). Ordena por secuencia dentro de cada intento. El flujo conserva estos números, por lo que un salto puede indicar un evento exclusivo del servidor. La recuperación inicia otro intento. Usa `usage.recorded.entry.runId` para agrupar cargos entre intentos de una ejecución con punto de control. Elimina duplicados por `entry.id`. La contabilidad usa el libro interno aunque falle el observador o nadie lea el flujo.

Los mensajes inválidos y los IDs de hilos incorrectamente formados causan un error en la ejecución del programa. En ese caso, el iterador solo produce el valor `run.completed`, y el observador del servidor no recibe ningún evento. Un ID válido, sin embargo, se utiliza para realizar la búsqueda de almacenamiento, y así se emiten ambos eventos relacionados con el ciclo de vida del modelo. En ninguno de estos casos se llama a ningún modelo

La ejecución empieza de inmediato. Consumir `events` es opcional. Una ejecución válida emite `run.started`, informa del progreso y finalmente emite `run.completed` con el mismo RunResult que `result`. Comprueba el motivo de finalización incluso si el proceso termina. Si se rechaza la ejecución, tanto el iterador como el resultado informan del fallo. Para cancelar, pasa una señal. Nunca reenvíes al navegador el evento final completo, pues incluye diagnósticos del servidor.

## Observar una ejecución

Pasa `onEvent(event)` a `run`, `runStreamed` o `handle`. Importa la unión discriminada de solo lectura `AgentEvent` del mismo punto de entrada. Cada ejecución aceptada recibe un `runId` aleatorio. Las ejecuciones simultáneas de un agente compartido pueden intercalarse. Usa el par `(runId, stepId)` para relacionar el progreso con `turn.trace`. Los ID sirven para diagnóstico, nunca como credenciales.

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
| [`run(message, { output })`](structured.md) | Usa las mismas herramientas para respuestas tipadas | Valida solicitudes personalizadas en la aplicación |

## Configuración de TypeScript

La entrada de raíz utiliza solo los proveedores directos con Core. Importa `aiSdk` desde `@agent-inside/core/ai-sdk` para envolver el modelo SDK. Incluye también el elemento correspondiente `@types/node` en las dependencias de desarrollo para los tipos Node HTTP y Buffer. La primera conversación se verifica con TypeScript 5.9, `strict` y `NodeNext`.

Con `exactOptionalPropertyTypes` también habilitado, AI SDK 6.0.220 reporta errores de tipo de herramienta en su archivo de declaraciones. Si su proyecto lo permite, `skipLibCheck` omite las comprobaciones de declaraciones, pero mantiene las comprobaciones de tipo en su aplicación. La entrada directa de `/structured` evita la dependencia de AI SDK, y se prueba con propiedades opcionales exactas y comprobaciones completas de declaraciones.

El [Mapa de origen](../../sdk/typescript/core/src/README.md) conecta las API públicas con los módulos de enrutamiento, ejecución, contexto y proveedores.

Para probar la compilación local en una aplicación separada, utilice [Empaquetar el área de trabajo principal.](../../CONTRIBUTING.md#try-the-package-in-another-project).

## Límites de la API pública

Empieza con `@agent-inside/core` para los agentes, las herramientas, los permisos, el análisis de solicitudes HTTP y los errores. Usa `/client` para las solicitudes del navegador, `/provider` para conectar un modelo y `/testing` para comprobar el almacenamiento de la aplicación.

| Tarea | Importación desde |
| --- | --- |
| Vincular un mapa de herramientas o derivar una vista previa | `/tools` |
| Devuelve los datos de la aplicación ingresados. | [`/structured`](structured.md) |
| Guarde los transcritos o valide los puntos de control. | [`/context`, `/context/schema`](context.md) |
| Verifique la instantánea de permisos verificada con `scopeGrant`. | `@agent-inside/core` |
| Conecte un modelo específico: SDK | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## Compatibilidad antes de la versión 1.0

La [guía de contexto](context.md) enumera utilidades públicas de transcripción, respuesta y almacenamiento. `screenStep` y `memorySchemas` en `/context/schema` son experimentales. El paquete no exporta archivos internos. Las decisiones detalladas de enrutamiento en `turn.trace` y el formato del libro mensual son experimentales. Usa `onEvent` para notificaciones del ciclo de vida. El formato versionado de hilos tiene su propio [contrato de almacenamiento](execution.md).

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
