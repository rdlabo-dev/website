---
title: "Usar solicitudes personalizadas y proponer acciones en pantalla"
sourceRevision: dc60ec9b1a3bf50e259d042d0abb5cfda9cc19a1841a1d75e9c82477c47a250c
---

Al pedir «Pon cuatro en el formulario», el cliente debe permanecer en la pantalla de reservas con el número de comensales ya rellenado. Aún puede cambiarlo o salir sin guardar.

Use este camino cuando la aplicación necesita propuestas validadas para los controles visibles. Core propone un control o campos específicos. La aplicación es la responsable de la página, de su visibilidad, de las permisos, de la localización, de la confirmación y del envío de los datos. Las respuestas de tipo conversación simple y texto estructurado no requieren ninguna configuración en la pantalla.

Use `tool({ kind: ToolKind.Proposal, description, inputSchema })` para una propuesta que no tenga un controlador. Un valor de formulario propuesto no otorga ningún permiso para escribir. Para un [Acción confirmada](confirmation.md), muestre el resumen de las interrupciones, los cambios y las advertencias cada vez que su ID cambia. Mantenga el botón de aprobación separado de los controles generados por el modelo.

Comience con el [Pantalla de inventario](../../examples/typescript/screen.mjs) para reutilizar la autorización de lectura del MCP. Utilice el [Ejemplo de cheques compartidos](tools.md#define-tools-that-share-a-scope) junto con el `assistant.handle(request)`. La llamada de callback del `prepare` se ejecuta después de la validación de los datos y del limitación de la velocidad de respuesta. Genere el resultado a partir de los ajustes de confianza, y nunca distribuya la solicitud en partes separadas.

Si el middleware ya ha cargado la información relacionada con la tienda actual, se debe pasar ese valor como `{ context }` a `run(input, { context })`, `handle(request, { context })` o al lado del servidor, en el caso de `plan(input, { context })`. El controlador llama a `prepare(input, context)` o `prepare(input, question, context)`, junto con un registro de transacciones. El último argumento es `null`, si este se omite. Un campo en el cuerpo de la solicitud no puede proporcionar este valor.

Devuelva el contexto autorizado para que esta ronda pueda compartir las verificaciones existentes de la aplicación con `enabled`, la protección y la búsqueda. Por ejemplo, una pantalla destinada únicamente para el personal puede utilizar este callback.

```ts
prepare({ message }, context) {
  if (!context || !canViewStock(context)) return new Response(null, { status: 403 });
  return { message, context };
}
```

Todavía se pueden cargar servicios dentro de `prepare`. Solo se deben devolver indicaciones de enrutamiento públicas en `facts`. Nunca copie un contexto privado en los campos visibles para el modelo.

Para una respuesta que no requiere ninguna llamada a un modelo, importa `immediateReply` desde `@agent-inside/core` y devuelve `immediateReply(data)` desde `prepare`. Indica los campos de respuesta públicos que tu cliente espera. El controlador envía JSON, con `meta.threadId` establecido en `null` y cero tokens, incluso cuando el cliente acepte un flujo de progreso. Un `Response` bruto está reservado para los errores de tipo 4xx y 5xx.

- `prepare` devuelve un `context` privado para las herramientas. Devolver `context: null` desactiva todo el mapa de herramientas registrado. Para ofrecer componentes de presentación de solo lectura aunque no haya un registro seleccionado, devuelve un mapa de herramientas de lectura independiente desde `presentation(input, context)`. Estas herramientas se ejecutan fuera del control compartido y no reciben automáticamente contexto privado. Usa únicamente datos autorizados en sus clausuras. Las lecturas portátiles pueden comunicar información de progreso apta para mostrar mediante `await progress?.('inventory')` dentro de `execute(args, { context, progress })`.
- `facts` contiene indicaciones de enrutamiento públicas. Utilice `selection: { kind: "invoice" }` para un registro seleccionado, incluso en la primera iteración. El tiempo de ejecución no infiere la selección basándose en los nombres de los campos.
- Se establece el valor de `timeZone` una vez, para las solicitudes que reconocen el calendario. Un valor confiable de `calendar.today` o `calendar.timeZone` en `prepare` anula los valores predeterminados en esta ocasión. Las herramientas y los datos utilizados por el modelo usan la misma fecha como referencia. Evite utilizar `today` y `timeZone` en sus datos; utilice esos valores predeterminados en su lugar.
- Se necesita la evidencia pública que se requiere en cada búsqueda en `sharedData`. El clasificador aún recibe solo los datos de enrutamiento. Una búsqueda sin `data` hereda todos los datos de entrada relacionados con el turno. Establezca `lookup.data` para limitar los datos a esos campos y a la evidencia compartida. Utilice `data: {}` únicamente para la evidencia compartida. Los campos explícitos tienen prioridad sobre los valores predeterminados compartidos.
- La lectura directa hereda los valores de `readInstructions`; esto significa que se vuelve a utilizar los valores de `instructions`. Se utiliza `instructions: { append: 'Preserve quantities in their original units.' }` para agregar una regla adicional. Una cadena de texto reemplaza las instrucciones relacionadas con el dominio para esa lectura.
- Para un [Transcripción etiquetada](context.md), establezca `transcript: format`. Utilice `prepare(input, question) { return { context: authorizedServices, data: { events: question.events } } }` si los eventos son seguros para compartir. Core proporciona el mensaje y la historia relacionada con los eventos.
- Al proporcionar `history` de forma manual, incluye el mensaje del usuario más reciente al final del diálogo autorizado. Solo las informaciones relacionadas con el rol y el contenido llegan al clasificador y al modelo. Los manipuladores de herramientas reciben datos validados y el contexto del host. Utilice `isolated: true` para excluir la memoria de una conversación más amplia. El tiempo de ejecución utiliza controles validados, la memoria y los IDs de observación, si están disponibles. Autorice nuevamente las propuestas al enviarlas.
- Se necesita agregar `policies: { stock: { enabled: ctx => ctx.canRead, progress: 'inventory' } }` para una tienda que tenga la bandera `canRead`. Las claves de política desconocidas causan fallos en el registro. Se devuelven los errores de permisos en `onToolError`.
- De forma predeterminada, Jev puede seleccionar directamente una lectura de la pantalla. Para restringir la consulta, usa `policies: { stock: { lookup: { key: 'inventory' } } }`. La herramienta principal disponible aporta la descripción y activa la consulta. Las herramientas relacionadas pueden declarar `topic: 'inventory'`. Mantén desactivadas las herramientas auxiliares exclusivas de la consulta cuando su herramienta principal esté desactivada. El mecanismo alternativo excluye el material de referencia con `routing: 'reference'`, incluso en reintentos con una clasificación incompleta. Asigna claves distintas a las herramientas principales independientes. Si hay varios grupos activos, Jev elige una clave o `other` en una sola pregunta. Cada grupo conserva sus propios datos, instrucciones y herramientas auxiliares.
- Para una transcripción marcada, active `shareEvents: true` solo cuando cada evento de IU marcado sea seguro para ser enviado a todos los modelos. Solo se incluyen el texto del evento y el índice de turno. Los metadatos del lector personalizado permanecen privados por defecto.
- Se aplica el conjunto `instructions`, y, opcionalmente, también se aplica el conjunto más corto `readInstructions`, una vez en el agente. Un registro seleccionado hereda todas las instrucciones, además de `selection.instructions`. Las anulaciones por turno tienen prioridad.
- Por defecto, las respuestas de confirmación siguen las mismas instrucciones de lenguaje que las demás respuestas.
- Devuelva el texto localizado “`acknowledgement`” desde `prepare`, para responder de forma independiente a la petición de agradecimiento, sin necesidad de generar ningún texto adicional. El tiempo de ejecución reserva la capacidad para manejar la restricción `thanks`, y ofrece la misma respuesta después de realizar una búsqueda en las siguientes iteraciones.
- Indica `budget: { limitTokens, usedTokens }` en el asistente o devuélvelo desde `prepare` si conoces el saldo. Usa `budget: { store, scope, period, limitTokens }` para reservas atómicas. El servidor facilita esos valores. La aplicación del restaurante usa una única reserva para todo el turno.
- Para inspeccionar el enrutamiento sin inferencia, llama a `assistant.plan(validatedInput)` en una prueba de servidor. Se ejecuta la función de la aplicación, incluidas las lecturas de la base de datos. Se omiten la validación de HTTP y los límites de frecuencia. Mantén el plan en privado.

## Registrar el catálogo una sola vez

Selecciona las consultas que el host puede compartir con MCP. Registra los permisos una vez, aplica las validaciones de entrada comunes y adapta las mismas consultas a la pantalla. Conserva las herramientas exclusivas de la pantalla como `previousCount` en su mapa.

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, formatReply, formatToolError } from '@agent-inside/core';
import { guardReads } from '@agent-inside/core/tools';
import { screenReply } from '@agent-inside/core/structured';
import { createMcpServer } from '@agent-inside/mcp';

const shared = guardReads(shopGuard, createToolCatalog({
  inventory: { tool: inventory, permissions: ['inventory.read'] },
}));
const agent = createAgent({
  model: provider,
  tools: {
    inventory: formatReply(shared.inventory, value =>
      screenReply(typeof value === 'string' ? value : value.sku + ' has ' + value.count + ' bottles left.')),
    previousCount,
  },
  request: {
    schema, prepare,
    policies: { previousCount: { enabled: ctx => !!ctx.previous } },
    onToolError: formatToolError<Services, Reply>({ inventory: ledgerError }),
  },
});
const mcp = createMcpServer({ name: 'shop', version: '1', tools: shared, auth });
```

Si una lectura devuelve `{ sku: 'red', count: 12 }`, MCP recibe esos dos campos. El chat muestra «Quedan 12 botellas de tinto». El formateador se ejecuta sin volver a llamar al modelo. Excluye los campos privados del resultado de la lectura aunque el formateador del chat los ignore.

Para MCP con autenticación, usa herramientas sujetas a permisos y proporciona las autorizaciones vigentes en el resultado de `prepare` de la solicitud del chat. Usa `guardReads` para las comprobaciones de entrada compartidas. Reserva `enabled` para las entradas exclusivas del chat. Los componentes de presentación, el progreso, el enrutamiento y `onToolError` solo se aplican al chat. El adaptador de MCP recibe el resultado portátil original después de pasar por el mismo control. Comprueba que sea seguro compartirlo.

Por favor, proporcione un mapa con los nombres de las herramientas a `formatToolError`. Cada valor puede ser una función de respuesta que recibe `(error, context)`, o una política con `{ when, report, message }`. Los fallos relacionados con las herramientas que no tienen un manejo de errores se propagan. Solo un `when(error)` sincrónico que devuelva true permite el uso de una estrategia de respaldo. Core llama al `report(error, context)` opcional una vez, y forma `message(context)`, incluso si la notificación falla. Deje que los fallos de autorización se propaguen. Evite enviar detalles de las excepciones al modelo.

En el caso de las tarjetas y los botones, devuelva [datos tipados](structured.md) y renderícelo en la aplicación. Seleccione los campos públicos y autorice los enlaces en el servidor, antes de enviarlos al cliente.

## Compartir consultas sin compartir la respuesta del chat

Envuelve una lectura portátil en `formatReply` para obtener texto determinista o en `draftReply` para generar un borrador revisado del modelo. Usa `guardReads` de `@agent-inside/core/tools` para validar un campo compartido en todas las vías. El control recibe el contexto autenticado. La operación solo recibe sus propios argumentos. Pasa el catálogo resultante a MCP. Usa `formatReply` de `@agent-inside/core` para mostrar el resultado en el chat.

```ts
const shared = guardReads({
  fields: { shop: z.string() },
  check: ({ shop }, context: Shop) => shop === context.name ? undefined : 'Select this shop first.',
}, { stock });

const chat = {
  stock: formatReply(shared.stock, result =>
    screenReply(typeof result === 'string' ? result : String(result.quantity))),
};
```

La explicación del control de acceso se envía directamente como respuesta del chat. Los resultados permitidos pasan por el formateador. Usa `screenReply` de `@agent-inside/core/structured` para generar un mensaje con campos vacíos y sin acciones propuestas. Usa `stepSchema` con un esquema `screenStep` para heredar el límite de longitud del mensaje. Declara los permisos en `createToolCatalog` y comprueba el acceso vigente en cada solicitud. El enrutamiento del chat (directo de forma predeterminada, aunque puede cambiarse con `reference` o `model`) y `enabled` solo controlan la detección de herramientas en el chat. Devuelve `context: null` para excluir las operaciones con ámbito y descartar de forma predeterminada la memoria del punto de control. El diálogo proporcionado permanece visible. Fíltralo según el ámbito autorizado antes de enviarlo.

## Solicitudes personalizadas

El punto de entrada `@agent-inside/core/context/schema` proporciona `readTurn` para indicar el índice de una observación y `choiceSelections(fields, { groups, items })` para posiciones acotadas que empiezan en uno. Usa `resolveChoices` para localizar las opciones correspondientes en la oferta original autorizada. Para avanzar un día natural, usa `nextCalendarDay` de `@agent-inside/core/tools`. La aplicación determina los días de apertura.

Usa `createAgent({ model, tools })` del punto de entrada raíz para texto e hilos gestionados. Si la aplicación dispone de su propia transcripción autorizada, pasa `request: { schema, prepare, transcript }` a `createAgent`. De forma predeterminada, Core usa `screenReply`. Proporciona `reply` si la respuesta necesita campos adicionales. Este modo usa un proveedor estructurado. Acepta un objeto de solicitud tipado y deja la autorización y el historial en manos del host. En este modo, no especifiques `auth`, almacenamiento de hilos en el servidor ni ejecución duradera.

```ts
const turn = await agent.run({ message: 'How much stock is left?' });
if (turn instanceof Response) return turn;
if (turn.finishReason === 'completed') console.log(turn.output);
return turn.toResponse();
```

La validación, el aceptamiento o la respuesta del host puede realizarse antes de la inferencia. En el caso de la entrega de JSON o SSE, se utiliza el valor `agent.handle(request)`. Ambas vías validan los mismos datos de entrada y utilizan los mismos herramientas autorizadas, presupuesto y respuestas revisadas. Una solicitud sin controles no requiere ninguna configuración en la interfaz del usuario.

## Controles opcionales

El segundo argumento de `reply` contiene propuestas validadas y opciones de aclaración. Conserva esos campos si tu aplicación los utiliza. El callback también forma el texto en formato simple, donde el segundo argumento está ausente.

```ts
reply: (message, details) => ({ message, fields: [], action: null, ...details }),
```


Proporciona los controles visibles con identificadores enteros únicos no negativos, un valor de `kind` (`input`, `open`, `press` o `manual`) y etiquetas seguras para el modelo. Así se añaden herramientas de respuesta, aclaración y bloqueo, además de `choose_control` y `fill_form` cuando corresponda. El modelo puede proponer una sola acción o cambios en distintos campos. La interfaz confirma las propuestas y aplica la autorización al enviar los datos. El esquema `screenStep()` de `@agent-inside/core/context/schema` describe la estructura de la respuesta.

`configure` puede devolver anticipadamente una respuesta HTTP. Incluye en el plan solo opciones seleccionadas por el servidor y herramientas autorizadas. El controlador acepta las mismas opciones de entrega `stream`, `defer` y `errorStatus` que `assistant.handle`.

## Respuestas estructuradas en la aplicación del restaurante

Se utiliza [El ejemplo estructurado](../../examples/typescript/structured.ts) junto con Zod 4, y se realiza un transporte directo. La entrada estructurada no carga ningún AI SDK, y no requiere ningún tipo de enlace con Workers.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';

const lookup = tool({
  kind: ToolKind.Read,
  description: 'Look up stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }) => ({ sku, count: await readStock(sku) }),
});

const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: { lookup },
  instructions: 'Check inventory using the requested SKU and report the exact count.',
});
const { reply, usage } = await assistant.run('How many bottles of R12 are left?');
```

Estos datos sirven como evidencia para una respuesta estructurada. Se mantiene el formato específico de la aplicación en el host, cuando la interfaz de usuario requiere una representación determinista de los datos.

La aplicación de restaurante incluye políticas relacionadas con el flujo de trabajo de su personal.

- **Lecturas directas.** Configura `directReads: { tools: authorizedReads }` para las consultas sin efectos secundarios. A partir de los nombres y las descripciones, el entorno de ejecución formula una única pregunta de `read` y la agrupa con la evaluación de dificultad. Una elección con suficiente confianza (0,8 de forma predeterminada) tiene prioridad sobre las rutas explícitas. Si la revisión la rechaza, el siguiente modelo puede volver a elegir, pero solo entre las lecturas de la lista. Si la confianza es insuficiente, se usan las rutas explícitas y las herramientas predeterminadas. Reserva `other` para la opción alternativa y omite `required` en el nivel superior al usar esta opción.
- **Selección.** `classification.questions` se envía junto con la evaluación de la dificultad. Configura `classification.minimumConfidence` para cada pregunta (por ejemplo, `{ read: 0.8 }`) si quieres ignorar la ausencia de una puntuación de confianza o una puntuación baja en esa decisión. La primera ruta que coincide con todas las entradas de `when` aporta sus herramientas y, si procede, la herramienta obligatoria. Puede sustituir las instrucciones, las instrucciones de reintento y los datos. Si la decisión falta o es desconocida, se usan las herramientas predeterminadas. Ofrece solo herramientas autorizadas en cada conjunto. La opción existente `prepare` API sigue disponible para consultas personalizadas.
- **Diálogo.** `renderDialogue` de `/context` proyectos se convierten en mensajes, y los índices originales se mantienen como prueba. Incluye el diálogo completo, incluyendo la pregunta actual, o puede omitarla si se trata de una sola pregunta. Jev recibe hasta seis mensajes previstos en `state.dialogue`. Utilice `classification.context.dialogue` para anular este proyecto.
- **Progreso.** `onProgress` se encarga de la interpretación y redacción de los textos. Las respuestas y herramientas incorporadas, marcadas con `presentation: true`, indican que se encuentra en la etapa de respuesta a las selecciones realizadas. Solo la rama activa contribuye al progreso en este proceso.
- **Presupuesto.** La función opcional `budget.reserve(estimatedTokens)` se ejecuta antes de llamar al modelo. La estimación usa la ruta inicial de mayor tamaño y `budget.maxOutputTokens`. Devuelve `{ reply }` para rechazar la solicitud o `{ settle }` para admitirla. El entorno de ejecución llama a `settle(usage)` una vez, tanto si la operación se completa como si se cancela o falla. El host determina la cuenta, la cuota, el almacenamiento y la respuesta en caso de rechazo.

El [cliente](context.md#encrypted-history-with-cursor-pagination) descifra los mensajes autorizados, independientemente del modo en que se despliegue la pantalla. Puede cargar hasta dos páginas adicionales por pregunta, durante el proceso de actualización. La falta de un prefijo bloquea los nuevos puntos de control hasta que se restaure ese prefijo. La aplicación del restaurante utiliza texto seguro para la transmisión de datos, mantiene las pruebas de orden por separado y omite el uso de memoria general cuando se selecciona un evento. El punto de control se transmite dentro de la respuesta encriptada siguiente. El servidor almac

## Usar un transporte HTTP personalizado

Si usas XHR u otro transporte que gestione la autenticación, pasa el esquema de datos de la aplicación a `createReplyDecoder({ replySchema, onProgress })` de `@agent-inside/core/client`. Usa `isEventStream(contentType)` para elegir la vía de descodificación y `AgentClientError.fromResponse(status, body)` para los fallos de HTTP. Usa `await decoder.finish(jsonText)` para JSON. Para SSE, llama a `decoder.cumulative(textSoFar)` al recibir información de progreso y a `await decoder.finish()` al llegar al final del flujo. El cliente espera a que termine la validación de Standard Schema, incluidas las transformaciones asíncronas. Los esquemas del cliente no necesitan un conversor de JSON Schema. Lee el resultado validado en `data` y el uso, el presupuesto y el punto de control, validados por separado, en `meta`. Un almacén de cuotas transaccional puede importar `mergeOutcomes` y el tipo `Outcomes` desde `@agent-inside/core/structured`.


## Basar la respuesta en el registro seleccionado

Una aplicación puede requerir que se realice una lectura antes de tomar la primera decisión. Dentro de `prepare(input)`, se autoriza al usuario y se devuelve la selección realizada, junto con el contexto del servicio privado.

```ts
return {
  message: input.message,
  context: { invoices },
  selection: {
    kind: 'invoice',
    async load({ invoices }) {
      const row = await invoices.findVisible(input.id);
      return row && { invoice: { dueDate: row.dueDate, total: row.total } };
    },
  },
};
```

Core carga el registro una vez por plan. Si falta el contexto o el resultado es indefinido, se interrumpe la solicitud con un error HTTP 403. De forma predeterminada, al cargar una selección se conserva el diálogo autorizado y se descarta la memoria de mayor alcance. El clasificador recibe el tipo público como `selectedRecord`. La entrada del modelo incluye los campos devueltos por `load`. Nunca devuelvas una fila de la base de datos sin filtrar ni uses el tipo de selección para decidir si se autoriza el acceso.

Para lecturas opcionales, coloque las indicaciones públicas en `lookup.facts` en la política del herramienta principal. Core las fusiona con los datos solicitados, solo para las herramientas que cumplan con los requisitos. Se rechazan las claves duplicadas.

### Migrar el progreso y las consultas directas

Se debe eliminar los elementos `routing: 'direct'` de la pantalla normal. Estos ya participan en la selección directa cuando están habilitados y autorizados. Se debe mantener los elementos `reference` o `model` donde sean necesarios, ya que estos restringen la selección.

Quite `answerTools` de los planes de respuesta. Las respuestas integradas, las presentaciones y los borradores de pruebas informan automáticamente sobre el progreso del proceso de respuesta. Un nombre personalizado ya no indica automáticamente si se ha encontrado una respuesta. Para el texto de estado personalizado, utilice la función de callback de progreso del tool. Al marcar una prueba como presentación, se cambia qué herramientas son elegibles para búsqueda. Por lo tanto, mantenga esa marca para los generadores de result
