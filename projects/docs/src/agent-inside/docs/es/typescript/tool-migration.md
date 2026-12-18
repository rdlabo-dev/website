---
title: "Migrar al contrato unificado de herramientas"
sourceRevision: 74ab4e3158db314f7ec19da957c3686bf4ff5ee9ef79e05412c524d809f8f865
---

Si conservas conversaciones o aprobaciones pendientes de la versión 0.1.0, revisa el [orden de actualización](#upgrade-order-from-010) antes de desplegar las nuevas herramientas.

## Actualizar desde 0.2.0

Actualiza los paquetes de Agent Inside juntos y usa Node.js 22 o posterior. Actualiza [importaciones de Core](#core-imports) y sustituye [NestJS módulo](#nestjs) si lo utilizas.

Usa `createAgent` del módulo raíz para todas las conexiones a modelos. Si lo importabas desde `@agent-inside/core/ai-sdk`, conserva allí solo la conexión y pasa `model: aiSdk(languageModel)`. Sustituye `createAgentHandler` por [la opción request](screen.md) y `createStructuredAgent({ provider, models, tools })` de `/structured` por `createAgent({ model: provider, models, tools, replies: {} })`. Mueve los [ajustes de respuesta](structured.md) a `replies`. Usa `typeof agent` en lugar de `StructuredAgent`. En el agente configurado con `replies`, sustituye `assistant.ask(question, signal)` por `agent.run(question, { signal })`.

Importe `ToolKind` y `tool` desde `@agent-inside/core`. Reemplace los literales TypeScript, `'read'`, `'action'` y `'proposal'` por `ToolKind.Read`, `ToolKind.Action` y `ToolKind.Proposal`. Los valores serializados no cambian.

Elimine `handleAgent` y su callback. En su ruta autenticada HTTP, devuelva `(await agent.run(request, options)).toResponse()` para JSON o `agent.runStreamed(request, options).toResponse()` para SSE. Mantenga las permisos, el contexto y la propiedad de hilo en las opciones proporcionadas por el servidor. Consulte [HTTP](http.md) para obtener información sobre las actualizaciones de sesión y el manejo de errores.

El valor predeterminado [revisión del modelo](api.md#model-review) sigue siendo `all`. Al elegir `writes` o `off`, se mantienen los permisos necesarios para el proceso. Verifique los campos relacionados con las herramientas para detectar cualquier clave adicional que haya sido descartada anteriormente por Zod. Declare explícitamente los campos que son aceptados, y mantenga los identificadores propiedad de la aplicación en el contexto.

## Cambios incompatibles desde 0.1.0

El chat, los planes estructurados y MCP ahora comparten un único [Contrato de herramienta](../tool-contract.md). Seleccione una política de aprobación explícita para cada acción.

Para el registro directo, cambie `createAgent({ provider, tools })` a `createAgent({ model: provider, tools })`. La instancia del proveedor existente puede ser reutilizada.

Actualice los paquetes y el código de la aplicación afectados de forma conjunta. No existe ningún período de descontinuación, ni adaptadores de compatibilidad, ni lanzamiento de paquetes intermedios.

**Antes de la implementación**: Los inventarios están pendientes de aprobación y las transacciones no han sido completadas. La confirmación de herencia almacena un resumen y una versión de los datos. No es posible determinar qué cambios y advertencias ha revisado la persona correspondiente. Siga las instrucciones de [Pasos para la transición](#cut-over-persisted-operations) antes de empezar a contratar nuevos empleados.

## Importaciones de Core

Importa `tool`, `ToolKind`, `createToolCatalog`, los permisos y los tipos compartidos desde `@agent-inside/core`. Mantén `bindTools`, `guardReads` y `previewOf` en `@agent-inside/core/tools`. Importa `createAgent` y los tipos compartidos de presupuesto, eventos, hilos y uso desde la raíz. Gestiona `null` cuando el proveedor omita el recuento de tokens.

Mueva el elemento `scopeGrant` de `@agent-inside/core/access` a `@agent-inside/core`. Actualice también el sistema de autenticación y el elemento Core al mismo tiempo. El sistema de autenticación utiliza las mismas verificaciones de permisos, que son Rust.

La raíz también exporta `readAgentRequest`, `immediateReply`, `ImmediateReply`, `AgentErrorCode`, `agentError` y `errorMessage`. Elimine las importaciones de `/http` y `/errors`.

Los puntos de entrada experimentales y `/presentation` han sido eliminados. Utilice `defineProvider` junto con `createAgent({ model })` para una conexión personalizada. Importe `DecisionProvider` y `StructuredTransport` desde `/provider`. Utilice [Respuestas estructuradas](structured.md) para proporcionar datos al propio renderizador. El control de sesiones de nivel básico y el catálogo A2UI no tienen sustitutos públicos.

## NestJS

Desinstale `@agent-inside/nestjs` al actualizar a Core. Reemplace `AgentInsideModule.forRoot(services)` por un proveedor de NestJS, utilizando `{ provide: INVENTORY_AGENT, useValue: services }`. En el caso de `forRootAsync`, mantenga el fabricante y las dependencias existentes en el array `providers` del módulo.

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

Defina `INVENTORY_AGENT` una vez, utilizando `Symbol('INVENTORY_AGENT')`. Utilice `@Inject(INVENTORY_AGENT)` en el controlador. Si utilizó `@InjectAgent()` o `@InjectMcpServer()`, inyecte el objeto de servicios y utilice su propiedad `agent` o `mcp`. Utilice un token separado para cada registro nombrado. Consulte los [Módulo de inventario](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts) y [Controlador](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts).

## Orden de actualización desde 0.1.0

1. Actualiza los clientes de Core y los descodificadores de eventos **Antes de habilitar el nuevo flujo de aprobación.**, aunque ninguna acción tenga título. El cliente 0.1.0 solo conserva el resumen, el identificador de interrupción y la caducidad. Descarta `changes`, `warnings` y `title` sin avisar. Prueba la pantalla de aprobación con una tarifa modificada y una advertencia. Muestra ambas antes de habilitar los botones de decisión. Muestra `title` si está presente y usa el nombre de la herramienta para las llamadas y los permisos. Mantén a los clientes antiguos en la ruta anterior o desactiva las aprobaciones para ellos hasta que puedan mostrar todos los efectos relevantes.
2. Se deben actualizar los lectores de almacenamiento antes de instalar nuevos dispositivos de escritura. Es necesario que estos dispositivos comprendan `previewVersion: 1` y el alcance del presupuesto de las operaciones y reclamaciones en proceso. Se deben seguir las instrucciones de [El cambio de situación/condiciones](#cut-over-persisted-operations) antes
3. Actualíen los paquetes de npm juntos. La autenticación ahora requiere el par correspondiente Core. OpenTelemetry mantiene su configuración actual API. Verifiquen cualquier almacén de autenticación personalizado y código de delegación. Preserven las restricciones de recursos, valúenlas según la membresía actual y rechacen aquellos permisos que no puedan ser implementados. Consulte [Autenticación](../../sdk/typescript/auth/README.md) para obtener información sobre el consentimiento, y OAuth para obtener más detalles sobre có
4. Comprueba que cada clave de MCP cumpla `^[A-Za-z0-9._-]{1,128}$`. Los nombres distinguen entre mayúsculas y minúsculas. Renombra las claves no válidas a la vez en las llamadas del cliente, las anotaciones de herramientas y las listas de permitidos. Incluye los ocho caracteres de `preview_` en el límite. Conserva los nombres anteriores en los procesos que estén terminando operaciones antiguas. Reutiliza el servidor de MCP entre solicitudes. Revisa el límite predeterminado de 100 llamadas por segundo y [Comportamiento del cable](../../sdk/typescript/mcp/README.md#wire-behavior).
5. Comprueba adónde pueden enviarse los datos de enrutamiento. El revisor independiente ahora solo revisa. La clasificación usa la conexión principal. Si antes un envoltorio imponía la clasificación explícita, trasládala a `defineProvider({ ...options, decide })`. Consulta [Rutina de envío de comentarios por parte de los revisores](providers/chat-completions.md#migrating-independent-reviewers).

## Sustituir las API antiguas

| Anteriores API o patrón | Migración |
| --- | --- |
| AI SDK `tool()`, `@agent-inside/core/ai-sdk` son `tool()`. Herramientas en bruto: SDK y `fromAiSdkTool()`. | Defina nuevamente al manejar el objeto `tool`, utilizando `@agent-inside/core`. No distribuya el objeto SDK en la definición. |
| `defineTool()`, `defineTerminalTool()` | Por favor, envíe un mapa con los nombres de las herramientas de Core a `createAgent`. Coloque los nombres en las correspondientes teclas del mapa. Mantenga los controles de presentación y respuesta estructurada en el host. |
| `approvedAction(...).approve` | Se asigna al helper una acción de tipo Core. El helper consume un recibo de host de uso único y confiable. Su método de nivel básico ahora se denomina `consume`. |
| Escribir de forma implícita, sin necesidad de utilizar un manejoador. | Usa `ToolKind.Read`, `ToolKind.Action` o `ToolKind.Proposal` de `@agent-inside/core`. Las propuestas no tienen controlador y nunca se ejecutan. |
| `ServerTool`, SDK `ToolExecutionOptions` | Infiere el tipo de herramienta registrada. Usa `ToolContext<Services>` para lecturas, políticas y vistas previas, y `ActionContext<Services>` para escrituras. |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | Utilice `options.context` y `await options.progress?.(stage, detail)`. Avance hacia `options.abortSignal`. Utilice `options.toolCallId` para el seguimiento. |
| SDK `messages` | Solo se deben pasar los datos confiables que son necesarios para la operación, a través del contexto de la aplicación. |
| `toAiSdkTools()` | Entregue el mapa directamente al agente. Para un adaptador de protocolo personalizado, utilice `bindTools` desde la subcarpeta de herramientas. |
| `needsApproval`, `approve()`, `Confirmation` | Elija una política explícita para el parámetro `approval` y implemente `preview`, con el resultado `ToolPreview`. Recopile la decisión de la persona en el host. |
| `definePermissions(...).tool()`, `PermissionedTool`, `RegisterTool`, catálogo `register` – callback | Usa `createToolCatalog(entries)`. Reserva `definePermissions` para validar nombres de permisos. Usa `ToolRegistration`, tipos inferidos del catálogo o `ScopedCatalog` para el API vinculado al propietario. |
| `defineReads()`, `RegisterReads`, `ReadCatalog` | Comparta un mapa de lecturas. Aplique `guardReads` para verificaciones de entrada compartidas. Coloque `formatReply`, `draftReply`, `policies` y `formatToolError` en el lado de la pantalla. |

Conserva la conexión del modelo de AI SDK a través de `@agent-inside/core/ai-sdk`. Las herramientas alojadas por el proveedor no pueden exigir la aprobación de SDK. Usa una acción local para las operaciones que requieran controles en tiempo de ejecución. Las definiciones de herramientas de Core funcionan sin instalar `ai`.

## Definir cada operación una sola vez

El servicio de inventario mencionado anteriormente está vinculado al inquilino autenticado. El método de escritura utilizado por este servicio verifica la versión del registro y registra el resultado bajo la clave proporcionada, de forma atomicamente.

```ts
import {
  ToolKind, createToolCatalog, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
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

export const tools = createToolCatalog({
  getStock: { tool: getStock, permissions: ['inventory:read'] },
  updateStock: {
    tool: updateStock,
    permissions: ['inventory:read', 'inventory:write'],
    preview: { permissions: ['inventory:read'] },
  },
});
```

Use `{ getStock, updateStock }` directamente solo cuando las permisos del catálogo no son necesarios. Cada entrada del catálogo requiere una lista de permisos no vacía. Todos los permisos listados deben ser concedidos. Utilice la mapa protegida con [Autenticación del agente](../../sdk/typescript/auth/README.md) o [MCP Autenticación](../../sdk/typescript/mcp/README.md). Verifique la propiedad del destino en el servicio cada vez que se realice una llamada.

Para un catálogo vinculado al propietario, usa `createToolCatalog(entries, { visible, authorize })`. Actualiza las funciones de retorno para que lean `rule.permissions`. Conserva `.access()`, `.tools` y `.read(originalRead, input, services)`. Un comprobante del host limitado a un ámbito no puede satisfacer la política `'required'` de la propia acción. Las llamadas autónomas y las de MCP no pueden reanudar una interrupción del agente. Canaliza esas decisiones a través del agente autenticado. Si el host gestiona una decisión de MCP, proporciona `consumeApproval` en la autorización de la solicitud autenticada. Consulta [aprobación del host](../../sdk/typescript/mcp/README.md#host-approval).

### Elegir quién puede simular un cambio

Este ejemplo comparte las previsiones con los lectores de inventario a través de `preview_updateStock`. Se debe eliminar la concesión relacionada con el registro `preview`, si no es necesario que vean toda la información mostrada. Se debe mantener el callback de previsualización para su aprobación. Las concesiones de escritura deben mantenerse separadas. Se debe verificar la propiedad de ambas operaciones. El framework complementa las descripciones cuando ambas están disponibles. No se requiere ninguna instrucción o llamada adicional al callback de previsualización antes de realizar un cambio.

Para una lectura independiente, un nombre personalizado o un dato pasado a `catalog.read`, utilice `quote: previewOf(updateStock)` de `@agent-inside/core/tools` antes de la registración. Elija una sola opción para cada operación. Solo el callback de previsualización permite mantener el informe de pronóstico dentro del flujo de aprobación.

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
3. Activa `execution: { interrupts: true, version: 'inventory-v2' }` con `storage.conversations` persistente y un `withLock` compartido entre los procesos de trabajo. Vincula cada solicitud a la identidad autenticada o al ámbito de confianza del inquilino y usuario. Actualiza los permisos y servicios al reanudar.
4. Muestra el resumen actual, los cambios, las advertencias y la fecha de caducidad. Transmite únicamente `{ interruptId, approved }` tras una decisión humana explícita. Si la vista previa cambia, puede producirse otra interrupción con un identificador nuevo y la fecha de caducidad original. Vuelve a mostrarla. Una respuesta del modelo no puede aprobar la operación.
5. Trate la desconexión que se produce después del envío como un resultado incierto. Verifique el registro con `reconcile` y devuelva `'completed'`, `'not_executed'` o `'unknown'`. Deje bloqueadas las reclamaciones que no son seguras. Nunca repita el proceso de escritura para corregir errores en el formato de los datos enviados.

Al revertir una versión, dirige las operaciones sin terminar al entorno de ejecución que las creó. Si ese proceso no está disponible, conserva el registro y verifica el libro de operaciones. Nunca trates un fallo de consulta como una solicitud nueva. Consulta [Actualizaciones progresivas](execution.md#rolling-upgrades).

Consulte los campos [Guía de confirmación y recuperación](confirmation.md) y [Ejemplo de aprobación fuera de línea](../../examples/typescript/approval.mjs) para obtener información completa sobre la solicitud y el flujo de resumen.
