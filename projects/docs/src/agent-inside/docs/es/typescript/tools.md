---
title: "Definir herramientas con un ámbito común"
sourceRevision: 4892036d0fdfeaa8c992d11a83de69583ac794308caf450fd9b9328c6473f843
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

Utilice el tipo de `Venue` de su aplicación. Pasar `tools` a ambos constructores. Para el acceso manual, utilice `agent.run(message, { context })` y `mcp.handle(request, { context, allowedTools: ['tables'] })`. En caso de autenticación, proporcione el contexto a través de la política de acceso existente.

Omita `enabled` para mantener el comportamiento habitual del tool; utiliza `false` para desactivar el tool. Un predicado sincrónico puede ejecutarse más de una vez. Asegúrate de que el tool no tenga efectos de I/O ni efectos secundarios. Los tools desactivados se ocultan del modelo y de la lista MCP. Las llamadas directas al tool también se bloquean. Asegúrate de mantener las verificaciones de autorización y de destino en tu servicio. La disponibilidad del tool solo puede restringir el acceso.

Con [Autorización manual](http.md#per-user-tool-permissions), al cambiar solo `enabled`, los resultados obtenidos con las herramientas utilizadas anteriormente se mantienen. Cuando cambia el acceso, es necesario actualizar `allowedTools`, ocultar el transcripción antiguo y iniciar un nuevo hilo de conversación. Si las mismas herramientas generan diferentes registros, es necesario cambiar la versión de permisos en `scope`. Los agentes autenticados distribuyen el historial de acceso según la lista de herramientas utilizadas.

Para un [pantalla personalizada](screen.md), se debe pasar el mismo contexto de host a `prepare`. En cuanto al plan de respuesta, se debe proporcionar el mismo `context` en cada llamada a `run` o `handle`. El alcance de los datos históricos debe estar limitado al mismo usuario autorizado. La disponibilidad de los datos se verifica antes de su clasificación y generación.

## Consultar el efecto de un cambio

Un invitado pregunta: “¿Cuánto costaría cuatro personas?” El servicio de reservas indica que el precio es de 19,500¥ por cuatro personas, lo que representa un aumento de 8,000¥ en comparación con el precio de dos personas, que es de 11,500¥. En el servidor, debes cambiar el valor de `BookingService` a `context.booking` para la reserva seleccionada por el invitado. El método `quote` lee la reserva actual y calcula el nuevo precio, sin necesidad de guardar ningún dato.

```ts
import { ToolKind, tool, createToolCatalog, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  approval: 'required',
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

const bookingTools = createToolCatalog({
  update: {
    tool: updateBooking,
    permissions: ['booking.change'],
    preview: { permissions: ['booking.view'] },
  },
});
```

Pasa `bookingTools` a `tools` con tu [Política de autenticación](../../sdk/typescript/auth/README.md#in-app-conversations). Para “Cambiarlo a tres”, utiliza [Pausa para confirmación.](confirmation.md) y muestra los cambios aplicados. Vincula la revisión con la reserva y el precio indicado. Una vez aprobado, `booking.change` debe volver a verificar el acceso, verificar esa revisión y aplicar el cambio una vez por clave de idempotencia en la misma transacción. El servicio devuelve el número de huéspedes confirmados y el total en yenes. Solo estos dos campos del recibo se consideran para la validación del resultado.

Para entradas que se pueden reutilizar, utilice `satisfies ToolRegistration` de `@agent-inside/core` para verificar ambas concesiones, manteniendo al mismo tiempo el nombre de la vista previa inferido. Las entradas en línea no necesitan anotaciones.

La función de retorno de la acción calcula sus efectos. La política `preview` del catálogo publica una lectura llamada `preview_update`. Omite la política para mantener privada la vista de aprobación. Si coinciden dos nombres, falla el registro. En un catálogo con ámbitos, asigna a la lectura sus propios ámbitos y comprueba el destino de ambos nombres en la función compartida `authorize`. Consulta [Acceso al proyecto](../../examples/typescript/access.mjs).

Dado que ambas operaciones están disponibles, el framework indica que un cambio explícito puede realizarse directamente, sin necesidad de una previsualización previa. Se menciona que es necesario realizar una confirmación cuando se conozca el resultado del cambio. Con solo la opción de lectura, no hay necesidad de invitar al usuario a ejecutar una acción oculta. No es necesario configurar ningún prompt. Estas descripciones guían la selección de las opciones. No pueden determinar la intención del usuario. Se deben retrasar los cambios inmediatos hasta que el host haya enviado una solicitud de ejecución. Los cambios que requieren aprobación deb

Para un nombre personalizado, una previsión independiente, o un valor leído que se pasa a `catalog.read`, es necesario derivar `quote: previewOf(updateBooking)` antes de registrar los permisos. Importa `previewOf` desde `@agent-inside/core/tools`. Los alias explícitos tienen descripciones independientes.

La función de lectura realiza la misma validación de datos, política de aprobación y vista previa. Solo devuelve resúmenes, cambios y advertencias. Nunca consume una aprobación ni llama a ninguna función de ejecución, incluso cuando la aprobación sea opcional. Se tratan los campos de visualización como algo público para cada destinatario. Se omite la función de lectura en aquellos casos en los que sea inseguro hacerlo. Se proporcionan servicios de solo lectura para la política y la vista previa. El código de la aplicación debe utilizar una función de llamada de retorno; la biblioteca no puede evitar que se env

Use `summary` como el objetivo. Incluya en `changes` los datos que afectan la decisión. Cada entrada contiene un `before`, un `after`, o ambos. Un valor anidado permite mantener información sobre los plazos de entrega, así como sobre la zona horaria y los costos relacionados. Use `warnings` para indicar situaciones de incertidumbre, como la entrega que no puede garantizarse. Omita los valores desconocidos, en lugar de considerarlos como cero. Incluya también cualquier efecto secundario que el huésped deba conocer antes de confirmar la reserva.

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

Compare los límites de gasto con el total de ¥19,500 indicado en el anuncio del host. Aunque el modelo indica un número diferente.

## Consultas integradas

Core resuelve las fechas relativas en los campos `z.iso.date()` de forma automática, utilizando el calendario configurado. No es necesario utilizar ningún herramienta para calcular las fechas. Los días de operación y los horarios de cierre dependen de las reglas comerciales de la aplicación.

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

Proporciona solo observaciones autorizadas para esta solicitud. Si el índice `readTurn` es desconocido o se indica un valor nulo explícito, se pasa `undefined` a `project`. Si omites el campo, falla la validación. No se sustituye por otro turno. Estas lecturas no tienen permisos declarados. Conserva el historial privado en el chat y usa `createToolCatalog` para las herramientas que requieran permisos declarados.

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

Para [Agent Inside Auth](../../sdk/typescript/auth/README.md), se deben registrar todas las herramientas protegidas con `createToolCatalog`, como se muestra en el ejemplo de la pantalla a continuación. Todas las permisos listados son necesarios. Múltiples herramientas pueden compartir estos permisos. Los valores simples `tool()` rechazan las declaraciones de permisos. Los adaptadores de tipo `bindTools` deben filtrarse utilizando `operation.permits(permissions)`, y se debe pasar el mismo `permissions` con `context` a `operation.execute`. La operación se verifica nuevamente antes de la validación, aprobación o ejecución.

Pase `tools` directamente a `createAgent({ model, tools })` o `createMcpServer({ name, version, tools })`. Un mapa compartido debe evitar los nombres reservados por el agente: `other`, `ask_user`, `answer_question` y `explain_blocker`. Los mapas de tipo MCP no reservan estos nombres.

Declara las dependencias de cada manejador con `ToolContext<Services>`. Si el mapa contiene manejadores de inventario y de precios, TypeScript exige ambos servicios en el contexto de ejecución y restringe `allowedTools` a las claves de ese mapa. Ambas vías describen la entrada antes de las transformaciones de Zod y la validan una vez por invocación. Los esquemas estrictos del modelo pueden exigir valores explícitos donde los clientes de MCP pueden usar valores predeterminados.

En las llamadas del modelo, un `z.object()` simple rechaza los campos sin declarar antes de que Zod pueda eliminarlos, incluidos los campos de objetos anidados y elementos de arrays. Usa `z.discriminatedUnion()` con una etiqueta literal o de enumeración para variantes de objeto que se solapen. En un `z.union()` normal, un validador puede convertir o sustituir incluso un valor literal. La llamada se rechaza si una rama candidata podría descartar un campo proporcionado. En las uniones sin etiqueta, el resultado del análisis también debe conservar los campos enviados. Por ejemplo, un valor alternativo no puede convertir `[{ booking: "K8" }]` en `["current"]`. Cambia los nombres de los campos dentro del controlador. Si se rechaza un lote antes de validarlo y una unión sin etiqueta contiene un objeto o una matriz cuyos campos no se pueden verificar, el agente pide aclaraciones. Para objetos abiertos de forma explícita, usa `z.looseObject()` o `.catchall()`.

Si una acción o propuesta incluye un campo no declarado, el agente puede solicitar aclaraciones al respecto. No puede volver a intentar la operación eliminando ese campo hasta que el usuario proporcione nuevas informaciones. Una búsqueda incorrecta o un valor incorrecto para un campo declarado puede aún ser corregido durante el proceso de consulta.

Los autores de adaptadores también pueden usar `operations` para acceder al nombre de cada operación, `kind`, la descripción, JSON Schema en `parameters` y `execute(args, { context, abortSignal })`. Si los argumentos no son válidos, se devuelve `undefined` sin llamar al manejador. Para distinguir ese caso de un manejador que devuelve `undefined`, pasa el parámetro opcional `onInvalidArguments(fields)` en las opciones de ejecución. La función de retorno solo recibe los nombres de campos de primer nivel declarados y puede recibir un array vacío si el error afecta al objeto completo. Las acciones exigen la aprobación y aplican [Misma política de salida.](conversations.md#actions-and-existing-tools). Cada adaptador debe autenticar a los solicitantes y seleccionar las herramientas autorizadas. Para Streamable HTTP, pasa el mismo mapa a [createMcpServer](../../sdk/typescript/mcp/README.md). El adaptador de MCP deja la ejecución del modelo y la contabilidad en manos del cliente externo.

Se utiliza `tool` de `@agent-inside/core` para definir todas las operaciones locales. El adaptador AI SDK se encarga de manejar las llamadas al modelo y la conversión de esquemas. Core valida los argumentos propuestos y mantiene la ejecución en el host. Se debe elegir un [acción](conversations.md#actions-and-existing-tools) para las escrituras.

Las herramientas alojadas por el proveedor, como las búsquedas en la web, pueden ejecutarse de forma remota. Solo se deben enviar a los proveedores las capacidades que el llamante pueda utilizar. Las herramientas que cumplen con los requisitos de aprobación del tipo SDK son rechazadas, ya que la aplicación no puede verificar ese requisito

La raíz `tool` acepta validadores de esquemas estándar que también exponen un esquema de entrada JSON. Funciona sin la presencia de Zod o AI SDK. La exportación `pageCursor` desde `@agent-inside/core/tools` sigue siendo un esquema Zod que se utiliza en los objetos Zod.

## Fechas en herramientas portables

Configura `timeZone: 'Asia/Tokyo'` en el agente o en el servidor de MCP. Sigue usando `z.iso.date()` en la herramienta. El solicitante puede enviar una fecha ISO, `today`, `yesterday`, `tomorrow`, `month_start`, `month_end`, un día como `{ dayOfMonth: 31, direction: 'next' }` o un límite de periodo como `{ period: 'last_week', edge: 'from' }`. La búsqueda en ambas direcciones incluye el día de hoy y omite los meses que no contienen ese día. Los manejadores y los controles de aprobación reciben fechas ISO. Usa `z.iso.date().meta({ relative: false })` para fechas literales como un cumpleaños. El esquema original de Zod fuera de la herramienta no cambia. Las fechas relativas funcionan en propiedades de objetos, incluidos objetos anidados, arrays, campos opcionales o que admiten nulos y uniones. En tuplas, registros y esquemas recursivos, proporciona fechas ISO literales.

El valor por defecto es UTC; las semanas comienzan en lunes. Para un día de negociación diferente, se debe pasar el valor `calendar: { today, timeZone, weekStartsOn: 0 }` desde el estado de la aplicación confiable durante la ejecución. La confirmación guardada conserva su fecha original. Los días de apertura y días festivos son asuntos relacionados con el negocio. Se debe actualizar la versión de ejecución cuando se cambia la fecha de las operaciones duraderas.

### Verificar los valores aportados por el usuario

Describa cada campo y indique cuándo debe dejarlo vacío en el esquema del tool. Por ejemplo, haga una distinción entre el stock real y los cambios propuestos o objetivos. La revisión de las operaciones verifica los valores propuestos en comparación con lo que se discutió durante la conversación, antes de su ejecución. En el caso de datos sensibles, también se debe solicitar el fragmento de texto de origen. Se debe verificar que esto ocurra en la solicitud y que se cumplan las restricciones de registro, unidad y negocio establec

## Compartir un catálogo entre solicitudes

Si `inventory.read` otorga el mismo acceso a todos los registros autorizados, utilice un mapa de permisos, como se indica en el [Ejemplo de autenticación](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp). Para los accesos que dependen del registro objetivo, proporcione un segundo argumento a `createToolCatalog`. Esta forma permite vincular las herramientas con el propietario autenticado. Conserve los datos y servicios del usuario en el contexto de la solicitud. La forma orientada al propietario acepta tanto operaciones de lectura como de escritura. Regístrese cada operación de lectura una sola vez, para que su invocación directa esté vinculada a una sola política de permisos.

```ts
import { ToolKind, createToolCatalog, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  permissions: readonly string[];
  canRead(sku: string): Promise<boolean>;
  count(sku: string): Promise<number>;
};
const stock = tool({
  kind: ToolKind.Read,
  description: 'Count stock by SKU',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.count(sku),
});
const entries = { stock: { tool: stock, permissions: ['inventory.read'] } } as const;
const catalog = createToolCatalog<typeof entries, Services>(entries, {
  visible: (rule, services) => rule.permissions.every(name => services.permissions.includes(name)),
  async authorize(rule, input, services) {
    if (typeof input.sku !== 'string' || !(await services.canRead(input.sku))) {
      throw new Error('Access denied');
    }
  },
});
```

Use `createMcpServer({ name, version, catalog })` como espacio de trabajo. Para el chat dentro de la aplicación, cree al agente una vez, utilizando `tools: catalog.tools`. Asocie la conversación con un propietario derivado del servidor, y genere una membresía única para cada solicitud.

```ts
await agent.run(message, {
  ...catalog.access(services, approve),
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

Los agentes de catálogo requieren que el alcance sea completo, incluyendo los datos de `startThread` y `resumeThread`. Se debe iniciar un nuevo hilo después de un cambio en la membresía. Los historiales de catálogo que no están organizados adecuadamente ya no son accesibles. No se deben copiarlos a un nuevo alcance sin tener pruebas de propiedad.

Sin una función de aprobación por solicitud, el catálogo es de solo lectura. Los permisos del catálogo son etiquetas de las políticas de la aplicación. El host autentica al solicitante y determina a qué registros puede acceder.

Si la conversación ya ha seleccionado una lectura, pasa su definición registrada a `await catalog.read(stock, { sku: 'red' }, services)`. Esto verifica el esquema, la visibilidad y los permisos en el mismo ámbito que MCP. Utiliza la definición original del objeto. Se rechazan las lecturas no registradas y las acciones no autorizadas. Solo muestra los campos necesarios para la respuesta antes de pasar el resultado a un modelo.

Para un calendario de negocios compartido, configure `calendar: services => ({ timeZone: services.timeZone })` en el catálogo. Tanto `catalog.read` como `catalog.access` lo utilizan, incluyendo el adaptador de catálogo MCP. Configure `today` solo cuando la fecha de negocios esté claramente definida.

Para un usuario que solo puede editar una de las varias tiendas, utilice estas comprobaciones.

1. `visible(rule, services)` verifica si alguna tienda permite la operación.
2. `authorize(rule, input, services)` verifica la información de la tienda específica y, en caso de rechazo, devuelve un valor negativo. En caso de éxito, no se devuelve ningún valor. Cualquier valor devuelto, incluso si se trata de un valor booleano, invalida la verificación. El parámetro opcional `scope(services, work)` puede utilizarse para redirigir esas
3. Para una acción, comprueba el destino en `authorize`. Usa `approval: 'not_required'` cuando el host gestione todo el flujo de confirmación. La función de retorno del catálogo no puede desbloquear una herramienta que exija su propia confirmación. El host debe proporcionar una función de aprobación mediante `catalog.access(services, approve)`. Devuelve una clave únicamente después de verificar que existe una aprobación de confianza para esta operación y sus argumentos validados. Si se configura una revisión de la vista previa, debe permitir la operación antes de que el catálogo consuma el comprobante. Un catálogo vinculado a un propietario rechaza las acciones envueltas en `approvedAction`, ya que el propio catálogo consume el comprobante.
4. Tras la aprobación, el entorno de ejecución vuelve a verificar el acceso antes de invocar la operación. Usa `execute(input, { context, idempotencyKey })` para aplicar el cambio aprobado.
5. Durante la recuperación, el catálogo vuelve a comprobar la visibilidad y las autorizaciones dentro de `scope`. Puede que la entrada original ya no esté disponible. La función `reconcile` del host debe buscar la clave en el ámbito del inquilino autenticado y comprobar si el usuario actual tiene acceso a ese comprobante. La comprobación inicial del destino en `authorize` no concede acceso al comprobante.

Se debe garantizar la propiedad, las revisiones y la idempotencia en las transacciones comerciales. Se deben seleccionar los campos públicos para las llamadas independientes y las llamadas de tipo MCP, utilizando `toModelOutput`.

### Usar un modelo de AI SDK y una tabla de mensajes existentes

Use `aiSdkDecisions(model)` de `@agent-inside/core/ai-sdk` cuando el proveedor soporta la salida estructurada. La clasificación y la revisión de este modelo contribuyen al uso de la lengua en las conversaciones.

Para una aplicación que ya posee el registro de los chat, se deben cargar las filas autorizadas en orden cronológico. Se debe crear un adaptador por solicitud. Cada fila tiene un ID único, la función del usuario o asistente, y el contenido de texto.

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools, storage: { conversations: history.conversations } })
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

Usa el nombre de entrada `cursor` para gestionar los reinicios automáticamente. Dentro de un turno, un reinicio sustituye las páginas anteriores de la misma herramienta con los mismos filtros, tanto en la entrada del modelo como en las evidencias guardadas de la conversación. El diario de ejecución sigue registrando cada lectura. El bucle gestionado predeterminado puede leer tres páginas de 8 KiB y responder en cuatro pasos. Un catálogo de AI SDK de solo lectura con varias lecturas y al menos un esquema de salida público dispone por defecto de cinco pasos, suficientes para cuatro lecturas y una respuesta. Se siguen aplicando los límites explícitos. Para comparaciones mayores, devuelve desde la herramienta una proyección compacta o un agregado. Si falta una página, no se puede justificar un total completo.

Si una lectura devuelve un valor JSON de gran tamaño, configura `paginate: true` en su definición. Las herramientas del chat y de MCP aceptarán entonces un parámetro opcional `cursor` y devolverán las mismas páginas. Las llamadas de confianza a `catalog.read` siguen validando y autorizando la entrada original y devuelven el resultado completo. Deja esta opción desactivada para los cursores nativos. Para una lectura personalizada, usa `pageCursor` de `@agent-inside/core/tools` como esquema del campo `cursor`. La paginación automática admite esquemas de objeto cerrados o que descartan campos desconocidos, con comprobaciones por campo. Si utilizas validaciones del objeto completo, objetos abiertos o cursores personalizados, usa `pageToolResult` explícitamente para que los campos de transporte no puedan satisfacer una regla de negocio.

Al agregar campos a través de `guardReads`, es necesario que el objeto sea cerrado y que haya validación a nivel de campo. Para las reglas que afectan a todo el objeto, es necesario declarar explícitamente todos los campos, seleccionar únicamente los campos relevantes para el negocio, y autorizar el objeto en función del contexto dentro de `execute`. Una protección que detecte campos vacíos solo mostrará un objeto vacío y

### Identidad de las acciones y notificaciones

Tras las transformaciones del esquema, mantén las entradas de las acciones aprobadas en formato JSON simple. Usa arrays para las colecciones y cadenas ISO para las fechas. El orden de las claves de un objeto puede variar entre la aprobación y el envío. El orden de los arrays sí importa. Cada comprobante se puede usar una sola vez. La función opcional `onActionStart` de una operación vinculada emite una notificación sin garantía de entrega. Sus excepciones y promesas rechazadas no interrumpen una escritura. Deja todas las decisiones de admisión en las funciones de autorización y aprobación.

## Validar el resultado público

Configura `outputSchema` en una lectura portátil para validar o transformar el resultado antes de paginarlo, guardarlo en el historial o entregarlo al chat y a MCP. El esquema puede ser cualquier validador compatible con Standard Schema, incluso uno asíncrono. Si la validación falla, no se entrega el resultado. Un `catalog.read` de confianza recibe el valor validado sin paginar.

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

Un camarero puede consultar el inventario y un encargado también puede reservar botellas. Usa un catálogo común para el chat y MCP y concede a cada persona solo las operaciones que puede realizar. [¿Migrar herramientas ya existentes?](tool-migration.md)

Define la operación una sola vez con Core. Para un catálogo protegido, registra `{ tool: operation, permissions: ['inventory.read'] }` con su nombre público. Todos los permisos enumerados deben estar vigentes. Una consulta se puede ejecutar sin aprobación. Una escritura debe declarar [Su política de aprobación](confirmation.md).

Asigna a la herramienta un `title` opcional para los usuarios. Usa `event.title ?? event.name` en `tool.started` y `tool.completed`. Si existe `interrupt.title`, muéstralo encima del resumen de aprobación, los cambios y las advertencias. Sigue usando la clave del mapa para las llamadas y los permisos. Los clientes de MCP reciben el mismo título en `tools/list`.

En una conversación normal con la herramienta protegida `stock`, se debe pasar `auth` a `createAgent` y `principal` a `run`. Consulte [Conversaciones dentro de la aplicación](../../sdk/typescript/auth/README.md#in-app-conversations). Un pantalla puede utilizar métodos de lectura portátiles cuando necesita un esquema de solicitud personalizado, una respuesta tipoada o autorización por solicitud. El servidor proporciona una herramienta confiable después de la autenticación.

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, draftReply, definePermissions, tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

const Permission = { InventoryRead: 'inventory.read' } as const;
const { isPermission } = definePermissions(Permission);
type Shop = { name: string; count(item: string): Promise<number> };
const countStock = tool({
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

const { stock } = createToolCatalog({
  stock: { tool: countStock, permissions: [Permission.InventoryRead] },
});

// Resuelve el acceso desde el contexto de solicitudes confiables en cada iteración.
type CurrentAccess = () => Promise<{ shop: Shop; permissions: readonly string[] } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  return createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock: draftReply(stock, { instructions: 'Explain the current stock.' }) },
    request: {
      schema: z.object({ message: z.string().trim().min(1) }),
      async prepare({ message }) {
        const access = await currentAccess();
        if (!access) return new Response('Forbidden', { status: 403 });
        return { message, context: access.shop, permissions: access.permissions.filter(isPermission) };
      },
      reply: (message, details) => ({ message, fields: [], action: null, ...details }),
      guard: {
        fields: { shop: z.string().nullable() },
        check({ shop: requested }, current: Shop) {
          if (requested !== null && requested !== current.name) return 'Select that shop first.';
        },
      },
    },
  });
}
```

La herramienta compartida `stock` solo devuelve datos públicos como `{ stock: 12 }`. Regístrala directamente con MCP o con un agente. En una pantalla, `draftReply` pasa esos datos a un borrador sujeto a revisión y da formato al texto aceptado con `reply`. Configura `includeQuestion: false` para excluir la última pregunta de la entrada del borrador. El control de la pantalla se ejecuta antes de la lectura. Si deniega el acceso, se omite el borrador. Usa `fromEvidence` directamente solo en manejadores específicos de una pantalla o en manejadores estructurados. Las evidencias no pueden serializarse como resultado de una herramienta.

Se necesita recuperar los permisos del servidor desde `prepare` para las lecturas portables protegidas. Todas las permisos declarados son necesarios antes de realizar el enrutamiento de datos. Al omitir los permisos, solo se seleccionarán las lecturas portables que no estén marcadas. Una lista vacía ocultará todas las lecturas portables. Las acciones y propuestas relacionadas con las lecturas portables no pueden ejecutarse en este cam

Registra otra herramienta en `tools` para que herede la misma comprobación. La opción `guard` amplía el objeto de Zod 4 de cada herramienta con campos compartidos, valida todas las entradas, comprueba el ámbito y después elimina los campos compartidos antes de ejecutar la herramienta. Devolver un mensaje o una respuesta interrumpe la llamada. El servidor sigue teniendo que autorizar cada operación. En la aplicación del restaurante, `policies` usa `scoped: false` para eximir explícitamente a las pocas herramientas que no aceptan un nombre de sucursal.

Registra aquí únicamente herramientas de servidor de solo lectura con entradas validadas. Se rechazan las herramientas del proveedor y los flujos de aprobación de SDK. Las cadenas pasan por `reply`, las respuestas estructuradas y los resultados `fromEvidence` se transmiten sin cambios y la ausencia de resultado solicita un reintento. Para la entrega mediante HTTP, consulta [Solicitudes personalizadas](screen.md#custom-requests).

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
