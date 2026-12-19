---
title: "Definir herramientas con un ámbito común"
sourceRevision: 97206de0bb03a1c679e7dc5c11fb6528b6378b8332c8fc072a41dd7c2baec7fd
---

## Consultar mesas disponibles

Usa el restaurante al que el cliente tenga acceso en esta solicitud. El modelo indica el número de comensales y la aplicación decide qué restaurante consultar. Define los argumentos con `inputSchema` y el resultado público con `outputSchema`. Aquí el solicitante indica un número positivo de personas y recibe una lista de horarios.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  kind: ToolKind.Read,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});
```

Pase el tiempo desde el punto `tools: { tables }` hasta el punto `createAgent` o [Se realiza la misma búsqueda en MCP.](mcp.md). En el caso de un servidor compartido, se debe determinar el lugar de encuentro a partir de la información proporcionada por el llamante autenticado en cada solicitud. Se deben devolver solo los horarios en los que el llamante podrá ver el evento.

Si la función no toma ningún argumento, se puede omitir el paréntesis `inputSchema`. Core proporciona un esquema de objeto vacío y rechaza los argumentos adicionales antes de llamar a la función. Este tipo de búsqueda no requiere ninguna biblioteca de esquemas.

```ts
import { ToolKind, tool } from '@agent-inside/core';

const listGroups = tool({
  kind: ToolKind.Read,
  description: 'List accessible groups.',
  execute: () => getGroups(),
});
```

## Ofrecer una herramienta solo cuando esté disponible

Se deben crear las herramientas una sola vez. Se carga la información sobre los miembros y los lugares donde se llevará a cabo la reunión, una vez por solicitud. Estas informaciones se pasan en el contexto del host. Tanto el chat como MCP utilizan ese mismo contexto para realizar sus funciones.

```ts
import { ToolKind, tool, type Tools } from '@agent-inside/core';
import { z } from 'zod';

type Context = { canViewTables: boolean; venue: Venue };

const tools = {
  tables: tool({
    kind: ToolKind.Read,
    description: 'Find tables tonight',
    inputSchema: z.object({ guests: z.int().min(1) }),
    outputSchema: z.array(z.string()),
    enabled: ({ canViewTables }) => canViewTables,
    execute: ({ guests }, { context }) => context.venue.findTables(guests),
  }),
} satisfies Tools<Context>;
```

Usa el tipo `Venue` de tu aplicación. Pasa `tools` a ambos constructores. Para acceso manual usa `agent.run(message, { context })` y `mcp.handle(request, { context })`. Con autenticación proporciona contexto mediante la política de acceso existente.

Para MCP define `enabled` explícitamente. Usa `true` para todos los miembros autenticados. Las herramientas públicas ordinarias quedan habilitadas por omisión. Un predicado síncrono puede ejecutarse varias veces. Evita E/S y efectos secundarios. Las herramientas deshabilitadas se ocultan al modelo y a la lista MCP, y se bloquean llamadas directas. Comprueba autorización y destino en el servicio. La disponibilidad solo puede restringir el acceso.

El conjunto efectivo de herramientas separa los historiales. Tras cambiar permisos oculta la transcripción anterior e inicia otro hilo. Si las mismas herramientas exponen registros distintos cambia también el [ámbito](http.md#per-user-tool-permissions).

Pasa el mismo `context` privado en cada llamada a `run` o `handle`. Limita el historial al mismo usuario autorizado. Se comprueba disponibilidad antes de clasificar y generar.

## Consultar el efecto de un cambio

Un invitado pregunta: “¿Cuánto costaría cuatro personas?” El servicio de reservas indica que el precio es de 19,500¥ por cuatro personas, lo que representa un aumento de 8,000¥ en comparación con el precio de dos personas, que es de 11,500¥. En el servidor, debes cambiar el valor de `BookingService` a `context.booking` para la reserva seleccionada por el invitado. El método `quote` lee la reserva actual y calcula el nuevo precio, sin necesidad de guardar ningún dato.

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService; canChange: boolean }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  enabled: (context: BookingContext['context']) => context.canChange,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  async preview({ guests }, { context }: BookingContext) {
    const { revision, date, current, totalJPY } = await context.booking.quote(guests);
    return {
      revision, summary: `Change the booking for ${date}?`,
      changes: {
        guests: { before: current.guests, after: guests },
        totalJPY: { before: current.totalJPY, after: totalJPY },
      },
    };
  },
  execute({ guests }, { context, expectedVersion, idempotencyKey }) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing approval data');
    return context.booking.change(guests, { expectedVersion, idempotencyKey });
  },
  toModelOutput: receipt => ({ guests: receipt.guests, totalJPY: receipt.totalJPY }),
});

const bookingTools = { update: updateBooking };
```

Pasa `bookingTools` como `tools` y proporciona [contexto](http.md#per-user-tool-permissions) por turno. Para «Cámbialo a tres», [espera confirmación](confirmation.md) y muestra los cambios devueltos. Vincula la revisión a la reserva y al precio ofrecido. Al aprobar, `booking.change` debe volver a comprobar acceso, verificar la revisión y aplicar el cambio una vez por clave de idempotencia en la misma transacción. El servicio devuelve comensales confirmados e importe total en yenes. Solo se proyectan estos dos campos del comprobante para validar la salida.

Solo con `preview` el agente de chat ofrece una lectura con el mismo control `enabled` y exige aprobación para cambiar. Un presupuesto no genera una aprobación pendiente. Una solicitud explícita de cambio recibe un presupuesto nuevo.

Omite `approval` solo si todos los campos visibles son seguros para el modelo y el solicitante. Conserva `approval: 'required'` para una vista previa exclusiva de confirmación. Toda política explícita desactiva la publicación automática. MCP y `bindTools` solo exponen entradas registradas.

Para estimaciones aparte registra una lectura con control propio y comparte la lógica de precios con la acción. Así también pueden pedirlas clientes MCP. Consulta [acceso al proyecto](../../examples/typescript/access.mjs). El chat antepone `preview_` al nombre de la acción y conserva los primeros 64 caracteres. Elige nombres distintos dentro de ese límite.

Dado que ambas operaciones están disponibles, el framework indica que un cambio explícito puede realizarse directamente, sin necesidad de una previsualización previa. Se menciona que es necesario realizar una confirmación cuando se conozca el resultado del cambio. Con solo la opción de lectura, no hay necesidad de invitar al usuario a ejecutar una acción oculta. No es necesario configurar ningún prompt. Estas descripciones guían la selección de las opciones. No pueden determinar la intención del usuario. Se deben retrasar los cambios inmediatos hasta que el host haya enviado una solicitud de ejecución. Los cambios que requieren aprobación deb

La lectura usa la validación de entrada y vista previa de la acción. Devuelve solo resumen, cambios y advertencias. Nunca consume aprobaciones ni llama a `execute`. Trata esos campos como públicos para cada destinatario. Proporciona servicios de solo lectura a la vista previa. Una función de devolución es código de la aplicación y la biblioteca no puede impedir que envíe correo o cobre una tarjeta.

Use `summary` como el objetivo. Incluya en `changes` los datos que afectan la decisión. Cada entrada contiene un `before`, un `after`, o ambos. Un valor anidado permite mantener información sobre los plazos de entrega, así como sobre la zona horaria y los costos relacionados. Use `warnings` para indicar situaciones de incertidumbre, como la entrega que no puede garantizarse. Omita los valores desconocidos, en lugar de considerarlos como cero. Incluya también cualquier efecto secundario que el huésped deba conocer antes de confirmar la reserva.

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

Compare los límites de gasto con el total de ¥19,500 indicado en el anuncio del host. Aunque el modelo indica un número diferente.

## Consultas integradas

Para los datos que dependen de la solicitud actual, es necesario activar explícitamente esa opción.

```ts
import { currentSelection, previousRead } from '@agent-inside/core/tools';

type Context = { shop: string | null; counts: ReadonlyMap<number, { total: number }> };
const tools = {
  selectedShop: currentSelection((ctx: Context) => ctx.shop),
  explainCount: previousRead({
    description: 'Explain a count from a past reply.',
    history: (ctx: Context) => ctx.counts,
    project: row => row ? String(row.total) : 'Count unavailable.',
  }),
};
```

Proporciona solo observaciones autorizadas para esta solicitud. Un índice `readTurn` desconocido o null explícito pasa `undefined` a `project`. Omitir el campo invalida la entrada. No se sustituye por otro turno. Mantén el historial privado en el chat. Usa `enabled` para limitar la consulta al usuario actual.

## Herramientas portables

Defina operaciones compartidas con `tool` desde `@agent-inside/core`. Importa `bindTools` desde `@agent-inside/core/tools` solo cuando un adaptador necesite invocarlas directamente. Este punto de entrada ayuda a cargar Zod. Utilice el mismo mapa de herramientas con `createAgent`. La clave del mapa sirve como nombre para las operaciones. Ambos utilizan el mismo esquema y controles de confirmación.

```ts
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { bindTools } from '@agent-inside/core/tools';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const inventory = tool({
  kind: ToolKind.Read,
  description: 'Look up current stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});

export const tools = { inventory };
export const operations = bindTools(tools);
```

Con [Agent Inside Auth](../../sdk/typescript/auth/README.md) define `enabled` en cada herramienta. Los adaptadores directos filtran con `operation.enabled(context)` y pasan el mismo `context` de confianza a `operation.execute`. La operación vuelve a comprobar antes de validar, aprobar o ejecutar.

Pasa `tools` directamente a `createAgent({ model, tools })` o `createMcpServer({ name, version, tools })`. Un mapa compartido debe evitar los nombres reservados del agente `ask_user`, `answer_question` y `explain_blocker`. Los mapas exclusivos de MCP no los reservan.

Usa `ToolContext<Services>` para declarar las dependencias de cada controlador. Para un mapa de inventario y precios TypeScript exige ambos servicios en el contexto de ejecución. Ambas vías describen la entrada antes de las transformaciones de Zod y validan una vez por llamada. Los esquemas estrictos del modelo pueden exigir valores explícitos donde los clientes MCP admiten valores predeterminados.

En las llamadas del modelo, un `z.object()` simple rechaza los campos sin declarar antes de que Zod pueda eliminarlos, incluidos los campos de objetos anidados y elementos de arrays. Usa `z.discriminatedUnion()` con una etiqueta literal o de enumeración para variantes de objeto que se solapen. En un `z.union()` normal, un validador puede convertir o sustituir incluso un valor literal. La llamada se rechaza si una rama candidata podría descartar un campo proporcionado. En las uniones sin etiqueta, el resultado del análisis también debe conservar los campos enviados. Por ejemplo, un valor alternativo no puede convertir `[{ booking: "K8" }]` en `["current"]`. Cambia los nombres de los campos dentro del controlador. Si se rechaza un lote antes de validarlo y una unión sin etiqueta contiene un objeto o una matriz cuyos campos no se pueden verificar, el agente pide aclaraciones. Para objetos abiertos de forma explícita, usa `z.looseObject()` o `.catchall()`.

Si una acción o propuesta incluye un campo no declarado, el agente puede solicitar aclaraciones al respecto. No puede volver a intentar la operación eliminando ese campo hasta que el usuario proporcione nuevas informaciones. Una búsqueda incorrecta o un valor incorrecto para un campo declarado puede aún ser corregido durante el proceso de consulta.

Los autores de adaptadores también pueden usar `operations` para acceder al nombre de cada operación, `kind`, la descripción, JSON Schema en `parameters` y `execute(args, { context, abortSignal })`. Si los argumentos no son válidos, se devuelve `undefined` sin llamar al manejador. Para distinguir ese caso de un manejador que devuelve `undefined`, pasa el parámetro opcional `onInvalidArguments(fields)` en las opciones de ejecución. La función de retorno solo recibe los nombres de campos de primer nivel declarados y puede recibir un array vacío si el error afecta al objeto completo. Las acciones exigen la aprobación y aplican [Misma política de salida.](conversations.md#actions-and-existing-tools). Cada adaptador debe autenticar a los solicitantes y seleccionar las herramientas autorizadas. Para Streamable HTTP, pasa el mismo mapa a [createMcpServer](../../sdk/typescript/mcp/README.md). El adaptador de MCP deja la ejecución del modelo y la contabilidad en manos del cliente externo.

Se utiliza `tool` de `@agent-inside/core` para definir todas las operaciones locales. El adaptador AI SDK se encarga de manejar las llamadas al modelo y la conversión de esquemas. Core valida los argumentos propuestos y mantiene la ejecución en el host. Se debe elegir un [acción](conversations.md#actions-and-existing-tools) para las escrituras.

Las herramientas alojadas por el proveedor, como las búsquedas en la web, pueden ejecutarse de forma remota. Solo se deben enviar a los proveedores las capacidades que el llamante pueda utilizar. Las herramientas que cumplen con los requisitos de aprobación del tipo SDK son rechazadas, ya que la aplicación no puede verificar ese requisito

La raíz `tool` acepta validadores de esquemas estándar que también exponen un esquema de entrada JSON. Funciona sin la presencia de Zod o AI SDK. La exportación `pageCursor` desde `@agent-inside/core/tools` sigue siendo un esquema Zod que se utiliza en los objetos Zod.

## Fechas en herramientas portables

Usa `z.iso.date()` para una fecha de reserva. Chat y MCP pasan el mismo valor ISO, por ejemplo `2026-12-20`. Muéstralo en la vista previa para que quien apruebe vea exactamente qué día se actualizará.

Para solicitudes relativas proporciona la fecha comercial del restaurante elegido desde el estado fiable de la aplicación. Por ejemplo, un restaurante que aún atiende a clientes del sábado pasada la medianoche puede usar este contexto.

```ts
await agent.run('How many bookings tomorrow?', {
  instructions: 'Business date: 2026-12-19 (Saturday). Weeks start Monday.',
});
```

Si la fecha comercial o la referencia no están claras, pide el dato antes de consultar reservas. El esquema verifica el formato de fecha. La aplicación debe comprobar disponibilidad y demás reglas de negocio.

### Verificar los valores aportados por el usuario

Describa cada campo y indique cuándo debe dejarlo vacío en el esquema del tool. Por ejemplo, haga una distinción entre el stock real y los cambios propuestos o objetivos. La revisión de las operaciones verifica los valores propuestos en comparación con lo que se discutió durante la conversación, antes de su ejecución. En el caso de datos sensibles, también se debe solicitar el fragmento de texto de origen. Se debe verificar que esto ocurra en la solicitud y que se cumplan las restricciones de registro, unidad y negocio establec

## Compartir herramientas entre solicitudes

Reutiliza el mapa `tools` para chat y MCP. Determina servicios y acceso a partir de la solicitud actual. Vincula el historial compartido a un ámbito de propietario derivado en el servidor. Cambia la revisión de pertenencia al cambiar permisos.

```ts
const agent = createAgent({ model, tools });
await agent.run(message, {
  context: services,
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

Para llamadas directas importa `bindTools` de `@agent-inside/core/tools`.

```ts
const [lookup] = bindTools({ stock });
const result = await lookup.execute({ sku: 'red' }, { context: services });
```

Comprueba los registros en el servicio. Una lectura paginada verifica acceso en cada página. Para cambios consulta [aprobación y recuperación](confirmation.md).

### Usar un modelo de AI SDK y una tabla de mensajes existentes

Use `aiSdkDecisions(model)` de `@agent-inside/core/ai-sdk` cuando el proveedor soporta la salida estructurada. La clasificación y la revisión de este modelo contribuyen al uso de la lengua en las conversaciones.

Para una aplicación que ya posee el registro de los chat, se deben cargar las filas autorizadas en orden cronológico. Se debe crear un adaptador por solicitud. Cada fila tiene un ID único, la función del usuario o asistente, y el contenido de texto.

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools }).threads({ conversations: history.conversations })
const turn = await agent.run(message, { threadId: history.threadId, scope: [session.tenantId, session.userId] })
if (turn.finishReason === 'completed') {
  await appendPair(message, turn.text, history.checkpoint())
}
```

El ID del hilo temporal pertenece a esta solicitud. Guarde el nuevo par de mensajes, así como cualquier nuevo punto de control, de forma atomica, con respecto a la versión que usted leyó. Mantenga el punto de control anterior, si no se devuelve ningún reemplazo. El punto de control referencia un ID de fila asistente. Cargue los pares completos, incluyendo esa fila. Utilice un ThreadStore duradero para manejar interrupciones o situaciones de recuperación.

### Leer un documento largo

Use `textPage(source, offset)` de `@agent-inside/core/context` en una herramienta de lectura. Acepte un offset entero opcional, comenzando desde cero. Indique al modelo que transmita el valor `nextOffset` sin cambiarlo en la página siguiente, manteniendo la misma versión del documento y los filtros. Un cursor nulo marca el final. Verifique nuevamente el acceso en cada lectura. El presupuesto predeterminado de 8 KiB incluye JSON para el escape y el cursor. Utilice el tercer argumento para dejar espacio para otras pruebas. Una página es solo un extracto; por lo tanto, no se pueden obtener datos totales sobre toda la fuente.

Cuando el router selecciona una ruta de lectura en el punto AI SDK, se mantiene esa ruta disponible para otra llamada, siempre y cuando haya datos en el punto `nextCursor` o si se trata de un número entero positivo en el punto `nextOffset`. El modelo puede responder desde la página actual. Cada llamada adicional requiere una revisión adicional, y esto cuenta a los límites de turno.

Para listas que cambian, usa `pageToolResult(await search(filters), cursor)` de `@agent-inside/core/tools`. Comprueba la autorización y recupera los datos en **cada llamada**. Los resultados pequeños en JSON se entregan sin cambios. Los mayores devuelven un fragmento de JSON en `text` y un valor opaco `nextCursor`. Indica al modelo que mantenga los mismos filtros, descarte los fragmentos anteriores si `restarted` es verdadero y se detenga cuando el cursor sea nulo. Usa un orden determinista. El cursor detecta cambios de contenido y no concede acceso.

Usa el nombre de entrada `cursor` para gestionar reinicios automáticos. Dentro del turno un reinicio sustituye las páginas anteriores de la misma herramienta y filtros en la entrada del modelo y las pruebas guardadas. El diario sigue registrando cada lectura. Cinco pasos permiten cuatro solicitudes de página y una respuesta sin reintentos. La cantidad de herramientas visibles no cambia el límite. Para comparaciones grandes devuelve una proyección compacta o un agregado. Si falta una página no se puede calcular el total completo.

Define `paginate: true` en las lecturas que devuelvan JSON grande. Las herramientas de chat y MCP aceptan entonces `cursor` opcional y devuelven las mismas páginas que una vinculación directa. Omite esta opción con cursores nativos. Para lecturas propias usa `pageCursor` de `@agent-inside/core/tools` como esquema del campo `cursor`. La paginación automática admite esquemas cerrados o que eliminan campos desconocidos, con controles por campo. Para validaciones del objeto completo, objetos abiertos o cursores propios usa `pageToolResult` explícitamente para que los campos de transporte no satisfagan reglas de negocio.

### Identidad de las acciones y notificaciones

Tras las transformaciones del esquema, mantén las entradas de las acciones aprobadas en formato JSON simple. Usa arrays para las colecciones y cadenas ISO para las fechas. El orden de las claves de un objeto puede variar entre la aprobación y el envío. El orden de los arrays sí importa. Cada comprobante se puede usar una sola vez. La función opcional `onActionStart` de una operación vinculada emite una notificación sin garantía de entrega. Sus excepciones y promesas rechazadas no interrumpen una escritura. Deja todas las decisiones de admisión en las funciones de autorización y aprobación.

## Validar el resultado público

Define `outputSchema` en una lectura portátil para validar o transformar el resultado antes de paginar, guardar en el historial o entregar a chat y MCP. Se admite cualquier validador Standard Schema, incluso asíncrono. Si falla la validación se retiene el resultado.

```ts
const stock = tool({
  kind: ToolKind.Read,
  description: 'Check warehouse stock',
  inputSchema: z.object({ sku: z.string() }),
  execute: ({ sku }) => inventory.find(sku),
  outputSchema: z.object({ quantity: z.number().int() }),
});
```

En las acciones, `outputSchema` valida únicamente los campos que están seleccionados explícitamente por `toModelOutput`. Si la proyección o la validación falla después de la escritura, las llamadas independientes y MCP recibirán únicamente `{ status: 'completed' }`. En el caso de chat, se debe utilizar un [Respuesta de acción](conversations.md#actions-and-existing-tools). Las propuestas no pueden tener un esquema de salida.

## Restringir una pantalla a la tienda actual

El personal de sala puede consultar existencias y el gerente también reservar botellas. Comparte un mapa de herramientas entre chat y MCP. Usa `enabled` para comprobar la pertenencia actual a la tienda. [¿Migras herramientas existentes?](tool-migration.md)

Define la operación una vez. Para escrituras consulta [aprobación y recuperación](confirmation.md).

Asigna a la herramienta un `title` opcional para las personas. Usa `event.title ?? event.name` en `tool.started` y `tool.completed`. Si existe, muestra `interrupt.title` sobre el resumen de aprobación, cambios y advertencias. Sigue usando la clave del mapa para llamadas. Los clientes MCP reciben el mismo título en `tools/list`.

Pasa servicios fiables en `context` en cada ejecución. Una pantalla puede usar lecturas portátiles si necesita esquema propio de solicitud, respuesta tipada o autorización por solicitud. El servidor proporciona una tienda fiable tras autenticar.

```ts
import { createAgent } from '@agent-inside/core';
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

type Shop = { name: string; canReadInventory: boolean; count(item: string): Promise<number> };
const stock = tool({
  enabled: (context: Shop) => context.canReadInventory,
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

// Resolve access from the trusted request context on every turn.
type CurrentAccess = () => Promise<{ shop: Shop } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  const agent = createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock },
  });
  return async (request: Request) => {
    const access = await currentAccess();
    if (!access) return new Response('Forbidden', { status: 403 });
    return agent.handle(request, { context: access.shop });
  };
}
```

El servicio de tienda autenticado gestiona la consulta. Regístrala solo si la tienda actual es el destino previsto. Si la solicitud puede indicar otra tienda usa la comprobación de destino existente antes de devolver existencias.

La pantalla usa el `{ stock: 12 }` validado como prueba para una respuesta revisada. La misma herramienta devuelve el registro directamente por MCP. Pasa contexto actualizado a `handle` en cada turno. Consulta [solicitudes personalizadas](screen.md#custom-requests).

### Revisar consultas relacionadas

Una lista de grupos puede devolver un `groupId` aceptado por la consulta de tiendas. Describe la función de las herramientas y declara las entradas y salidas públicas. Por ejemplo, el revisor puede ver estas firmas de las consultas disponibles en un paso.

```text
listGroups() -> { groupId, name }[]
listStores(groupId) -> { storeId, name }[]
getStock(storeId) -> number
listTags() -> string[]
```

Los agentes directos y AI SDK determinan este contexto cuando hay múltiples lecturas disponibles, y cuando al menos una de ellas declara un esquema de salida público. El resumen muestra los nombres de los campos, los tipos primitivos y los arreglos. Se omite la información sobre los valores de los registros. Un catálogo de solo lectura que cumpla con estas condiciones deja la primera opción para la generación; así, el modelo puede comenzar con un requisito previo. Los catálogos mixtos mantienen su clasificación habitual.

El revisor recibe el resumen solo cuando este se encuentra dentro de los 4,096 unidades de código UTF-16. Se cuenta así: cada firma codificada con JSON más un separador. Dejar de incluir un resumen largo no cambia ni la primera opción ni los límites de paso.

La coincidencia de los nombres de los campos no implica ningún tipo de permisos. Es necesario validar el registro solicitado en la aplicación. Si ninguna fuente autorizada puede establecer un hecho, el agente puede explicar esa limitación. Las rechazos repetidos de la misma consulta indican que se necesita una explicación más detallada. Una consulta obligatoria, con una generación restante, reserva ese paso para la explicación correspondiente.
