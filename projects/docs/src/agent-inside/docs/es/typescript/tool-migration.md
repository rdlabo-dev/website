---
title: "Migrar al contrato unificado de herramientas"
sourceRevision: 5e701f6555edaecda054be642ad9bd5886a3387c9a35fee3ade20b8c5fda518e
---

Si conservas conversaciones o aprobaciones pendientes de la versión 0.1.0, revisa el [orden de actualización](#upgrade-order-from-010) antes de desplegar las nuevas herramientas.

## Actualizar desde 0.2.0

Actualiza los paquetes de Agent Inside juntos y usa Node.js 22 o posterior. Actualiza [importaciones de Core](#core-imports) y sustituye [NestJS módulo](#nestjs) si lo utilizas.

Usa `createAgent` de la raíz para todas las conexiones de modelos. Si lo importabas desde `@agent-inside/core/ai-sdk`, conserva allí solo la conexión y pasa `model: aiSdk(languageModel)`. Sustituye `createAgentHandler` y `createStructuredAgent` por `createAgent({ model, tools })`. Usa `typeof agent` para el resultado. Sustituye `assistant.ask(question, signal)` por `agent.run(question, { signal })`.

Importe `ToolKind` y `tool` desde `@agent-inside/core`. Reemplace los literales TypeScript, `'read'`, `'action'` y `'proposal'` por `ToolKind.Read`, `ToolKind.Action` y `ToolKind.Proposal`. Los valores serializados no cambian.

Elimine `handleAgent` y su callback. En su ruta autenticada HTTP, devuelva `(await agent.run(request, options)).toResponse()` para JSON o `agent.runStreamed(request, options).toResponse()` para SSE. Mantenga las permisos, el contexto y la propiedad de hilo en las opciones proporcionadas por el servidor. Consulte [HTTP](http.md) para obtener información sobre las actualizaciones de sesión y el manejo de errores.

Core aplica [revisión del modelo](api.md#model-review) y conserva las aprobaciones humanas obligatorias. Revisa las entradas anidadas en busca de claves adicionales que Zod descartaba. Declara explícitamente los campos permitidos y mantén los identificadores de la aplicación en el contexto.

## Cambios incompatibles desde 0.1.0

Chat, respuestas tipadas y MCP comparten ahora un [contrato de herramientas](../tool-contract.md). Conserva las políticas de aprobación existentes. Quitar `approval` de una acción con vista previa muestra esta en el chat y exige aprobación para ejecutar. Revisa cada campo visible antes del cambio.

Para el registro directo, cambie `createAgent({ provider, tools })` a `createAgent({ model: provider, tools })`. La instancia del proveedor existente puede ser reutilizada.

Actualice los paquetes y el código de la aplicación afectados de forma conjunta. No existe ningún período de descontinuación, ni adaptadores de compatibilidad, ni lanzamiento de paquetes intermedios.

**Antes de la implementación**: Los inventarios están pendientes de aprobación y las transacciones no han sido completadas. La confirmación de herencia almacena un resumen y una versión de los datos. No es posible determinar qué cambios y advertencias ha revisado la persona correspondiente. Siga las instrucciones de [Pasos para la transición](#cut-over-persisted-operations) antes de empezar a contratar nuevos empleados.

## Importaciones de Core

Importa `tool`, `ToolKind` y los tipos compartidos de `@agent-inside/core`. Conserva `bindTools` en `@agent-inside/core/tools`. Importa `createAgent` y los tipos comunes de presupuesto, eventos, hilos y consumo de la raíz. Gestiona `null` cuando el proveedor omita recuentos de tokens.

Traslada `scopeGrant` de `@agent-inside/core/access` a `@agent-inside/core`. Actualiza Auth y Core juntos. Auth usa los mismos controles de ámbito en Rust.

La raíz también exporta `readAgentRequest`, `AgentErrorCode`, `agentError` y `errorMessage`. Quita las importaciones de `/http` y `/errors`.

Los puntos de entrada experimentales y `/presentation` han sido eliminados. Utilice `defineProvider` junto con `createAgent({ model })` para una conexión personalizada. Importe `DecisionProvider` y `StructuredTransport` desde `/provider`. Utilice [Respuestas estructuradas](structured.md) para proporcionar datos al propio renderizador. El control de sesiones de nivel básico y el catálogo A2UI no tienen sustitutos públicos.

## NestJS

Desinstale `@agent-inside/nestjs` al actualizar a Core. Reemplace `AgentInsideModule.forRoot(services)` por un proveedor de NestJS, utilizando `{ provide: INVENTORY_AGENT, useValue: services }`. En el caso de `forRootAsync`, mantenga el fabricante y las dependencias existentes en el array `providers` del módulo.

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

Defina `INVENTORY_AGENT` una vez, utilizando `Symbol('INVENTORY_AGENT')`. Utilice `@Inject(INVENTORY_AGENT)` en el controlador. Si utilizó `@InjectAgent()` o `@InjectMcpServer()`, inyecte el objeto de servicios y utilice su propiedad `agent` o `mcp`. Utilice un token separado para cada registro nombrado. Consulte los [Módulo de inventario](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts) y [Controlador](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts).

## Orden de actualización desde 0.1.0

1. Actualiza los clientes de Core y los descodificadores de eventos **Antes de habilitar el nuevo flujo de aprobación.**, aunque ninguna acción tenga título. El cliente 0.1.0 solo conserva el resumen, el identificador de interrupción y la caducidad. Descarta `changes`, `warnings` y `title` sin avisar. Prueba la pantalla de aprobación con una tarifa modificada y una advertencia. Muestra ambas antes de habilitar los botones de decisión. Muestra `title` si está presente y usa el nombre de la herramienta para las llamadas y los permisos. Mantén a los clientes antiguos en la ruta anterior o desactiva las aprobaciones para ellos hasta que puedan mostrar todos los efectos relevantes.
2. Actualiza los lectores del almacén antes que los escritores. Deben entender la vista previa completa en `previewJson` y el ámbito presupuestario de operaciones pendientes y reclamaciones. Sigue la [transición](#cut-over-persisted-operations) antes de cambiar herramientas.
3. Actualíen los paquetes de npm juntos. La autenticación ahora requiere el par correspondiente Core. OpenTelemetry mantiene su configuración actual API. Verifiquen cualquier almacén de autenticación personalizado y código de delegación. Preserven las restricciones de recursos, valúenlas según la membresía actual y rechacen aquellos permisos que no puedan ser implementados. Consulte [Autenticación](../../sdk/typescript/auth/README.md) para obtener información sobre el consentimiento, y OAuth para obtener más detalles sobre có
4. Contrasta cada clave MCP con `^[A-Za-z0-9._-]{1,128}$`. Se distinguen mayúsculas y minúsculas. Renombra claves inválidas a la vez en llamadas del cliente, anotaciones y listas permitidas. Conserva los nombres antiguos en workers que terminan operaciones anteriores. Reutiliza el servidor MCP entre solicitudes. Revisa el límite predeterminado de 100 llamadas por segundo y el [comportamiento del protocolo](../../sdk/typescript/mcp/README.md#wire-behavior).
5. Verifica adónde pueden enviarse datos de enrutamiento. Mantén niveles y enrutamiento de revisiones en la [conexión](providers/chat-completions.md#migrating-independent-reviewers).

## Sustituir las API antiguas

| Anteriores API o patrón | Migración |
| --- | --- |
| AI SDK `tool()`, `@agent-inside/core/ai-sdk` son `tool()`. Herramientas en bruto: SDK y `fromAiSdkTool()`. | Defina nuevamente al manejar el objeto `tool`, utilizando `@agent-inside/core`. No distribuya el objeto SDK en la definición. |
| Objetos `ReadTool` manuales para modelos directos | Registra `tool({ kind: ToolKind.Read, description, inputSchema, execute })` de `@agent-inside/core`. Usa la clave del mapa como nombre. Traslada la validación a `inputSchema`. El controlador recibe directamente argumentos analizados. |
| `defineTool()`, `defineTerminalTool()` | Por favor, envíe un mapa con los nombres de las herramientas de Core a `createAgent`. Coloque los nombres en las correspondientes teclas del mapa. Mantenga los controles de presentación y respuesta estructurada en el host. |
| `approvedAction(...).approve` | Se asigna al helper una acción de tipo Core. El helper consume un recibo de host de uso único y confiable. Su método de nivel básico ahora se denomina `consume`. |
| Escribir de forma implícita, sin necesidad de utilizar un manejoador. | Usa `ToolKind.Read`, `ToolKind.Action` o `ToolKind.Proposal` de `@agent-inside/core`. Las propuestas no tienen controlador y nunca se ejecutan. |
| `ServerTool`, SDK `ToolExecutionOptions` | Infiere el tipo de herramienta registrada. Usa `ToolContext<Services>` para lecturas, políticas y vistas previas, y `ActionContext<Services>` para escrituras. |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | Usa `options.context`, reenvía `options.abortSignal` y rastrea `options.toolCallId`. Usa `runStreamed()` para eventos de etapas y herramientas. Solo un invocador personalizado de `bindTools()` puede proporcionar `options.progress`. |
| SDK `messages` | Solo se deben pasar los datos confiables que son necesarios para la operación, a través del contexto de la aplicación. |
| `toAiSdkTools()` | Entregue el mapa directamente al agente. Para un adaptador de protocolo personalizado, utilice `bindTools` desde la subcarpeta de herramientas. |
| `needsApproval`, `approve()`, `Confirmation` | Para cambios confirmados implementa `preview` que devuelva `ToolPreview`. Recoge la decisión de la persona en el host. |
| Mapas de permisos | Define `enabled` en cada herramienta. Devuelve contexto fiable desde el host. |
| `defineReads()`, `RegisterReads`, `ReadCatalog` | Comparte el mismo mapa de lecturas entre pantalla y MCP. |

Quita `request`, `prepare`, `replies` y `agent.plan()`. Valida cuerpos propios y gestiona respuestas inmediatas en el host. Usa el [catálogo de herramientas](tools.md) para lecturas directas. Pasa servicios privados como `context` y datos públicos del turno como `ephemeral`. Usa la [salida de ejecución](structured.md) para respuestas tipadas y [propuestas de pantalla](screen.md). Sustituye `RequestAgent` por `typeof agent`.

Conserva solo `model` y `tools` en `createAgent`. Las claves antiguas se rechazan incluso con valor undefined.

| Opción anterior | Destino |
| --- | --- |
| `auth` | Pasa [ámbito y contexto](http.md#per-user-tool-permissions) en el servidor. Mantén autenticación de portador en MCP. |
| `storage`, `execution` | Usa la referencia devuelta por `agent.threads({ conversations, artifacts }, execution)`. |
| `budget`, `limits` | Pasa [cuotas por usuario](usage.md#per-user-allowances) en cada llamada. Traslada `storage.usage` a `budget.store`. |
| `instructions`, `onEvent` | Pásalos en cada llamada, incluidas continuaciones. |
| `rates`, `modelInputBytes` | Configúralos junto con `modelHistory` en la conexión del modelo. |
| `maxToolOutputBytes` | Define `limits.maxToolOutputBytes` por ejecución. |

Antes de cambiar claves de propietario finaliza las escrituras pendientes con los controladores originales. Inicia hilos nuevos en el ámbito nuevo. Antes de aceptar ejecuciones migra los saldos sin nombre a una cuenta estable con nombre y el `usedTokens` liquidado del período. Los hilos versionados infieren interrupciones de acciones portátiles. Quita el indicador de interrupciones. Activa explícitamente los puntos de control para conservar resultados intermedios.

Sustituye `calendar` y `timeZone` de MCP por fechas ISO concretas. Incluye la fecha comercial del restaurante en las instrucciones de ejecución. Antes de actualizar termina las operaciones pendientes y recupera o descarta los puntos de lectura en la versión anterior. El decodificador nuevo rechaza puntos antiguos con `execution.calendar` aunque cambies la versión de ejecución. Increméntala para hilos guardados. Para ejecuciones nuevas dependientes de fechas conserva la fecha comercial original y el límite semanal por ID y pásalos a la [recuperación](./execution.md) en `instructions`. Si faltan, descarta el punto de lectura y confirma la fecha con el usuario.

Traslada `models` y `reviewer` a la conexión. Quita `contextBytes` y `recall`. Busca datos concretos en la aplicación. Core gestiona revisión, empaquetado del historial y reintentos.

Quita las importaciones de `guardReads`, `draftReply`, `formatReply`, `formatToolError`, `ChatRead`, `DraftRead` y `FormattedRead`. Pasa directamente la lectura de la aplicación.

Usa `typeof stock` para una lectura registrada y deja que `tool()` infiera el resultado. Quita `screenReply`, `replyTools` y `fromEvidence`. Devuelve datos públicos de las lecturas y elige el esquema de respuesta al ejecutar. Usa `RunResult` para el resultado y `agent.startThread()` para una conversación. Sustituye `ScreenReply` por la salida inferida del esquema de pantalla.

Autentica al solicitante y rechaza en el host la falta de acceso a la tienda antes de llamar al agente. Omitir `context` no desactiva todas las lecturas. Comprueba disponibilidad con `enabled` y exige acceso al registro en el servicio.

Los resultados de lectura pueden llegar al modelo sin `outputSchema`. Devuelve solo pruebas públicas. Revisa campos antes ocultos por el formateador y conserva datos privados de interfaz en la aplicación.

Conserva la versión anterior si dependes de un control compartido, un renderizador fuera del catálogo autorizado, pruebas separadas por tema o fuentes alternativas restringidas. No elimines esos controles al migrar.

Conserva la conexión del modelo de AI SDK a través de `@agent-inside/core/ai-sdk`. Las herramientas alojadas por el proveedor no pueden exigir la aprobación de SDK. Usa una acción local para las operaciones que requieran controles en tiempo de ejecución. Las definiciones de herramientas de Core funcionan sin instalar `ai`.

## Definir cada operación una sola vez

El servicio de inventario mencionado anteriormente está vinculado al inquilino autenticado. El método de escritura utilizado por este servicio verifica la versión del registro y registra el resultado bajo la clave proporcionada, de forma atomicamente.

```ts
import {
  ToolKind, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  canRead: boolean; canWrite: boolean;
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
  enabled: (ctx: Services) => ctx.canRead,
  description: 'Look up current stock.',
  inputSchema: item,
  outputSchema: z.object({ quantity: z.number().int() }),
  async execute({ sku }, { context }: ToolContext<Services>) {
    const { quantity } = await context.inventory.get(sku);
    return { quantity };
  },
});

const updateStock = tool({
  kind: ToolKind.Action,
  enabled: (ctx: Services) => ctx.canWrite,
  description: 'Set stock for one item.',
  inputSchema: item.extend({ quantity: z.number().int().nonnegative() }),
  outputSchema: z.union([
    z.object({ quantity: z.int().nonnegative() }),
    z.object({ status: z.literal('version_conflict') }),
  ]),
  approval: 'required',
  async preview({ sku, quantity }, { context }: ToolContext<Services>) {
    const current = await context.inventory.get(sku);
    return {
      revision: current.version,
      summary: `Set ${sku} stock from ${current.quantity} to ${quantity}?`,
      changes: { quantity: { before: current.quantity, after: quantity } },
    };
  },
  execute({ sku, quantity }, { context, expectedVersion, idempotencyKey }: ActionContext<Services>) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing write preconditions');
    return context.inventory.updateOnce(sku, quantity, expectedVersion, idempotencyKey);
  },
  toModelOutput: result => 'quantity' in result
    ? { quantity: result.quantity }
    : { status: result.status },
});

export const tools = {
  getStock,
  updateStock,
};
```

Usa solo `preview` para ofrecer una previsión en el chat con el control de acceso de la acción. Una política explícita de aprobación mantiene privada la vista previa de la acción. Registra una estimación independiente como lectura para otros públicos. Conserva los nombres MCP como claves del mapa si los clientes dependen de ellos.

Pasa `tools` directamente a chat y MCP. Sustituye el acceso al catálogo por [contexto de solicitud y ámbito del propietario](tools.md#share-tools-across-requests). Comprueba destinos en el servicio, incluso antes de la vista previa y al ejecutar. Resuelve credenciales delegadas en [Auth](../../sdk/typescript/auth/README.md). Una decisión MCP gestionada por el host usa [consumeApproval](../../sdk/typescript/mcp/README.md#host-approval).

Conserva `paginate` en las lecturas. En los flujos, el último valor emitido se convierte en el resultado y un flujo vacío produce `undefined`. Valida el valor final de la lectura con `outputSchema`. Para las acciones, usa `toModelOutput` para proyectar los campos públicos antes de validar la salida y `reply` para emitir un comprobante público en el chat.

## Revisar las funciones de aprobación anteriores

- Revisa qué significaba realmente `approve: () => true`. Elige `'not_required'` solo si es seguro ejecutar la operación de inmediato o si una capa de confianza aplica la decisión. Conserva las reglas de denegación en la autorización. Devolver `'required'` solicita confirmación y no deniega el acceso.
- Tanto `'required'` como funciones como `approval: ({ quantity }) => quantity > 100 ? 'required' : 'not_required'` requieren una vista previa. Un host puede ajustar las políticas utilizando `execution.requireApproval`. Es necesario proporcionar una vista previa para cada acción que se vea afectada por dicha política.
- Si el modelo debe revisar los cambios propuestos, asigna a `execution.reviewPreview` una función asíncrona que devuelva `'continue'` o `'stop'`. Recibe los campos visibles sin la revisión. Para continuar sigue siendo necesaria la aprobación humana que exija la política.
- Mantenga las vistas previas sin efectos secundarios. Devuelva como máximo 16 KiB de datos en formato JSON, con valores no vacíos en `revision` y `summary`. También debe incluir un objeto `changes` y, opcionalmente, una cadena de texto `warnings`. Cada cambio incluye `before`, `after` o ambos. Incluya también las tarifas, los objetivos y otros datos relevantes. Nunca coloque secretos en los campos de visualización.
- Usa los argumentos normalizados en `execute`. Aplica la autorización y `expectedVersion` dentro de la transacción de escritura. Devuelve `{ status: 'version_conflict' }` solo cuando la operación haya tenido **Ningún efecto**. Guarda la clave de idempotencia y el resultado en el servicio de negocio. El entorno de ejecución por sí solo no garantiza que otro sistema reciba la operación exactamente una vez.

## Cambiar de versión las operaciones persistidas

1. Deje de aceptar nuevas escrituras en la implementación antigua. Termine las operaciones, rechace las mismas o déjelas pendientes hasta que se obtengan confirmaciones. Concilie las escrituras que se reclaman o que son inciertas con los registros del libro mayor, utilizando las claves originales. Conserve los recibos y los registros de almacenamiento. Mantenga el principal original, la cuenta de inquilino, la cuenta presupuestaria y la clave de negocio. Si una clave de reclamo heredada difiere de la clave de negocio, haga el ajuste
2. Se deben deshacerse de los trabajadores antiguos. Es necesario reemplazar `execution.version` en esta implementación incompatible. Nunca se debe actualizar un registro pendiente al crear una versión preliminar o reutilizar la decisión ya tomada. Si sigue existiendo una aprobación antigua, se debe solicitar una nueva operación y decisión, una vez se haya confirmado que no se ha producido ningún cambio.
3. Usa `agent.threads({ conversations }, { version: 'inventory-v2' })` con `storage.conversations` persistente y `withLock` compartido entre workers. Vincula cada solicitud al ámbito fiable de inquilino y usuario. Actualiza permisos y servicios al reanudar.
4. Muestra el resumen actual, los cambios, las advertencias y la fecha de caducidad. Transmite únicamente `{ interruptId, approved }` tras una decisión humana explícita. Si la vista previa cambia, puede producirse otra interrupción con un identificador nuevo y la fecha de caducidad original. Vuelve a mostrarla. Una respuesta del modelo no puede aprobar la operación.
5. Trate la desconexión que se produce después del envío como un resultado incierto. Verifique el registro con `reconcile` y devuelva `'completed'`, `'not_executed'` o `'unknown'`. Deje bloqueadas las reclamaciones que no son seguras. Nunca repita el proceso de escritura para corregir errores en el formato de los datos enviados.

Al revertir una versión, dirige las operaciones sin terminar al entorno de ejecución que las creó. Si ese proceso no está disponible, conserva el registro y verifica el libro de operaciones. Nunca trates un fallo de consulta como una solicitud nueva. Consulta [Actualizaciones progresivas](execution.md#rolling-upgrades).

Consulte los campos [Guía de confirmación y recuperación](confirmation.md) y [Ejemplo de aprobación fuera de línea](../../examples/typescript/approval.mjs) para obtener información completa sobre la solicitud y el flujo de resumen.
