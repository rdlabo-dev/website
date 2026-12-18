---
title: "Iniciar una conversación estructurada"
sourceRevision: feeddd15425e84639d1f58b162eafcab48db6fbb6afa09ae1bbe48330aa14092
---

Al usar `createAgent({ model, replies: {}, tools })`, el host controla el acceso. Cambiar `context` restringe las herramientas actuales, pero conserva las observaciones anteriores. Al cambiar los permisos, inicia un nuevo `agent.thread({ scope: [tenant, user, accessVersion] })`. Nunca compartas memoria fija entre estos ámbitos. Para la inyección, usa `typeof agent` o `ReturnType<typeof buildAgent>` con tu propia función de fábrica. `AgentOptions` y `AgentOf` describen conversaciones normales.

Para obtener una lista tipada de horarios de reserva, pasa [`output` a `run`](invocation.md#get-a-typed-result). Usa `replies` con un modelo directo si la aplicación también controla cómo se solicitan los datos que faltan, se dirige una consulta o se termina el turno. Coloca esas opciones dentro de `replies`. Mantén `model`, `models`, `instructions` y `tools` en el nivel superior. Pasa los servicios privados en `{ context }` en cada llamada, incluidos los turnos del hilo.

Autoriza las herramientas en el host antes de construir el plan. Los planes estructurados y los esquemas de solicitud personalizados rechazan la configuración de `auth` a nivel de agente. Para una solicitud personalizada, devuelve desde `prepare` los permisos vigentes para las consultas protegidas.

Use `agent.thread({ scope })` para iniciar una conversación dentro de un área específica, y `agent.thread({ scope, id })` para reanudarla. El ámbito se determina en el servidor. Reserve `startThread()` y `resumeThread(id)` para un almacenamiento ya aislado por el host. Estos atajos rechazan cualquier argumento adicional.

El identificador de control devuelto es un `StructuredThread`. Su método `run()` devuelve un `StructuredTurn` con un `reply` tipado y un `text` para mostrar. `runStreamed()` emite valores `StructuredTurnEvent`. Gestiona las ejecuciones rechazadas con `StructuredThreadError`. El campo `usage` de `run()`, de los resultados de hilos y de los errores con consumo registrado usa el mismo tipo `Usage` que `agent.run()`. Impórtalo desde `@agent-inside/core`. Si el total está incompleto, su valor es `null`. Los recuentos de entrada y salida son independientes. Los detalles de las llamadas y las entradas permanecen en el servidor.

Para las solicitudes que requieren una explicación fija, se debe pasar el valor `constraints: { waitlist: { description: 'Live waitlist position', reply: { message: 'Please contact the host.' } } }`. Jev es la respuesta adecuada, junto con la pregunta sobre la dificultad. Una opción conocida, con una confianza mínima de 0.9, puede ser la respuesta correcta. Las opciones ambiguas continuarán generándose. Se debe mantener la autorización y la validación de los datos en el tool.

Se utiliza un mapa de herramientas portátiles para responder al texto revisado. Solo se incluyen las operaciones que están autorizadas para esta solicitud. El plan estructurado rechaza las herramientas que requieren un catálogo de permisos o un agente padre. Una lectura contribuye con evidencia visible para el modelo. Una propuesta o acción se completa con un recibo público. El tiempo de ejecución verifica la aprobación antes de despachar la acción, y mantiene los resultados de la acción sin procesar en el historial de respuestas

En el caso de historias propiedad del cliente, `conversationContext({ history, context, source, isolated })` separa el diálogo reciente del punto de control de resumen. Se debe establecer `isolated` para excluir ese punto de control cuando el llamante seleccione un alcance más limitado. El host aún debe autorizar cada mensaje y observación que se proporcione al modelo.

Con un proveedor estructurado, se puede omitir `tools` para obtener respuestas revisadas, así como aclaraciones sobre las preguntas y explicaciones relacionadas con las solicitudes bloqueadas. La clase de ejecución clasifica la solicitud, elige un modelo adecuado, valida la respuesta y solicita que Jev la revise antes de devolverla.

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, instructions, replies: {} });
return assistant.handle(request);
```

### Idioma y opciones de respuesta

Las conversaciones gestionadas, las respuestas de texto y pantalla integradas, así como los borradores de los datos recopilados, requieren que el modelo utilice el idioma solicitado o, por defecto, el idioma del usuario. Guarde las reglas de idioma específicas de cada producto en sus instrucciones. Su aplicación proporciona texto localizado, incluyendo los resultados de las herramientas que se muestran directamente a los usuarios. Además, la aplicación traduce los errores en el código

Para obtener una confirmación, el modelo utiliza el formato `ask_user` con un intent explícito, y también registra las opciones en el mismo idioma en el que se formuló la pregunta. Por ejemplo, la aplicación recibe esta respuesta, sin que se registre ningún vocabulario en francés.

```json
{
  "message": "Continuer ? Oui ou Non ?",
  "clarification": "yes_no",
  "replyOptions": ["Oui", "Non"]
}
```

Muestra `replyOptions` en el orden recibido. Core comprueba que el mensaje contenga entre dos y cuatro etiquetas distintas comparando sus formas canónicas Unicode. Si faltan opciones, se repiten o no son válidas, la pregunta queda abierta a una respuesta de texto libre. Solo se conserva la indicación `yes_no` si es explícita y hay dos etiquetas válidas. Las demás preguntas devuelven `none`, incluso cuando el modelo omite la indicación. Esta refleja la intención declarada por el modelo. Muestra siempre las etiquetas recibidas en lugar de un texto fijo «Sí/No», ya que el modelo puede indicar ese formato para cualquier pregunta con dos opciones. La indicación solo describe la presentación y no autoriza ninguna acción.

### Conectar consultas y respuestas personalizadas

Pasa un mapa no vacío de herramientas portátiles para conservar las tres respuestas integradas. Para consultar el inventario sin SDK, declara la lectura en este punto de entrada. El entorno de ejecución convierte el resultado de la consulta en un mensaje revisado. Nunca serializa el resultado sin procesar como respuesta HTTP.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const stock = tool({
  kind: ToolKind.Read, description: 'Read stock',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }) => inventory.count(sku),
});

const assistant = createAgent({ model: provider, models, tools: { stock }, replies: { memory: conversation } });
return assistant.handle(request);
```

El almacén de conversaciones opcional tiene las mismas interfaces `load` y `save` que el asistente gestionado. El tiempo de ejecución conserva seis mensajes recientes, archiva los mensajes más antiguos y almacena los puntos de control de forma privada. Carga la historia de las conversaciones antes de estimar la reserva estructurada, y omite el almacenamiento de los mensajes rechazados. Se debe utilizar un almacén separado para cada conversación autorizada. En el caso de un transcriptor encriptado que pertenece al cliente, se deben proporcionar el diálogo

Para personalizar las respuestas integradas, proporcione una lista explícita de herramientas para generar respuestas. Esta lista debe estar vacía, es decir, no debe incluir ningún elemento.

```ts
import { createAgent } from '@agent-inside/core';
import { replyTools, ReplyTool } from '@agent-inside/core/structured';

const replies = replyTools({
  descriptions: { [ReplyTool.Answer]: 'Answer using verified inventory data.' },
});
const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: replies.tools,
});
```

Use `replies.ask` únicamente para las rutas que requieren que se proporcionen los detalles faltantes antes de que se pueda realizar una búsqueda. Use `format` en `replyTools` para convertir el `TextReply` validado en el formato deseado por su aplicación. El valor y el tipo exportados por `ReplyTool` abarcan `Answer` (`answer_question`), `Ask` (`ask_user`) y `Blocker` (`explain_blocker`). Los nombres de las herramientas personalizadas siguen siendo opcionales.
