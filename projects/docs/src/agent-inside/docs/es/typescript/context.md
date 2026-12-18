---
title: "Historial y mensajes recientes"
sourceRevision: 0dbd96761a6d606b382b7a4b9c6ea720131f248e67bc5c8e81577a9e05aef699
---

Para responder a «¿Por qué ayer dijiste 12 y hoy dices 14?» necesitas las dos observaciones con sus fechas. Una consulta nueva solo da la cifra actual. Es posible que la página más reciente del chat solo mencione la entrega.

| Vista | Comportamiento predeterminado |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `state.history` | Una entrada por mensaje. Se mantiene el inicio y el final del texto largo dentro de los 512 puntos de código Unicode. Las observaciones estructuradas se mantienen intactas. |
| `state.pending` | Mensajes textuales, después del punto de control aceptado y antes de la ventana reciente. |
| `state.recent` | Los últimos seis mensajes, en su forma original, incluyen confirmaciones y instrucciones para la recuperación. |
| `state.checkpoint` | Se presenta un resumen de las acciones realizadas hasta ahora, así como la última respuesta recibida. |
| Entrada del modelo | Restaure el texto original, seleccione las últimas transiciones y las observaciones fechadas. Luego, guarde toda la información en un archivo de menos de 16 KiB. |

Seleccione `recentCount` para determinar cuántos mensajes se conservarán en `state.recent`. Esto también afecta a qué mensajes recientes el modelo recibe en su forma original. Con `recentCount: 0`, el array queda vacío, pero el modelo aún puede recibir mensajes pendientes, resúmenes y observaciones relevantes del pasado. Inicie una nueva conversación cuando necesite un contexto sin que haya información previa sobre el tema.

Por defecto, [Compactación](../../sdk/typescript/core/src/context/compaction.ts) mantiene los tres turnos más recientes fuera del resumen. La compresión comienza cuando se alcanzan seis turnos más antiguos, o 4 KiB de texto serializado, lo que ocurra primero. Para cambiar cualquiera de estos umbrales, configure `compaction` en `createAgent` o `replies.compaction` para las conversaciones y hilos almacenados.

```ts
const agent = createAgent({
  model,
  tools,
  compaction: { turns: 12, bytes: 8192 },
});
```

Ambos campos son enteros positivos opcionales. Los campos omitidos conservan sus valores predeterminados. Si el cliente administra el historial, configura la misma opción en `transcriptFormat` o `openTranscript`, donde se planifique el lote. Las correcciones se contabilizan junto con la pregunta original. El recuento de bytes incluye la codificación UTF-8 de las cadenas JSON y un delimitador por entrada. Cambiar estos umbrales no modifica la ventana de mensajes recientes ni los límites de lote por solicitud.

El modelo rutinario integra un lote de hasta ocho entradas en el último punto de control. Si un turno supera el tamaño del lote, el entorno de ejecución lo divide sin cortar puntos de código Unicode. Cada parte requiere su propia generación y una revisión Jev frente al original. El punto de control solo avanza cuando todas las partes superan la revisión. Si falta un dictamen o es desfavorable, se conserva el punto de control anterior. La siguiente solicitud se reanuda en el mismo límite. Guarda el estado completo. El índice compacto por sí solo no permite reconstruir los originales. Los estados antiguos sin `pending` siguen siendo legibles, pero para recuperar el texto descartado se necesita la transcripción original.

### Separar el cliente y el servidor

Si el servidor ya guarda el estado de la conversación, configura `storage.conversations` en el agente. Si el cliente administra la transcripción cifrada, importa `openTranscript` desde `@agent-inside/core/context`. Este punto de entrada no carga ni AI SDK ni Zod durante la ejecución. Consulta [Los pares requeridos se determinan según el punto de entrada.](api.md#compatibility-before-10).

Se pasan las filas autorizadas, en orden cronológico. Una fila contiene un `id` y un `speaker` (`user` o `assistant`). Las respuestas pueden incluir un `replyTo` y un `checkpoint` guardado. Solo se muestran los campos del proyecto que el modelo puede ver.

Las respuestas con `replyTo` se asocian por identificador a una pregunta anterior. Sin ese campo, la respuesta corresponde a la última pregunta. Usa identificadores explícitos para las conversaciones intercaladas. Las respuestas a una misma pregunta se contabilizan juntas en la ventana de mensajes recientes. Cada una conserva su propio identificador para la deduplicación y la reanudación. `dialogueRows(rows)` agrupa las respuestas con las preguntas para reproducirlas. La compactación sigue el orden de las respuestas para que las correcciones tardías queden después del punto de control guardado. Un cliente con paginación puede usar `hasCheckpointBoundary(rows)` para comprobar si están presentes tanto el turno al que se hace referencia como la respuesta que contiene el punto de control. Si alguna respuesta posterior remite a una pregunta ausente, sigue cargando páginas anteriores. Mientras queden páginas y la comprobación devuelva false, pasa `canCompact: false`. Incluso después de cargar todas las páginas, una referencia explícita a una pregunta ausente después del punto de control mantiene la compactación en pausa. Antes de avanzar, recupera la pregunta que falta o corrige la referencia rota en el archivo de origen.

```ts
import { hasCheckpointBoundary, openTranscript } from '@agent-inside/core/context';

const transcript = openTranscript(rows, {
  canCompact: allEarlierPagesLoaded || hasCheckpointBoundary(rows),
  project: (question, reply) => JSON.stringify([question.safeText, reply.safeText]),
});
const result = await sendQuestion({ question, memory: transcript.memory });
const checkpoint = transcript.advance(result.checkpoint);
```

Guarda el punto de control devuelto junto con la respuesta. Para un paso posterior de la interfaz, vuelve a enviar `transcript.memory`. Si falta el punto de control o se rechaza, se restauran los turnos sin comprimir. Solo un punto de control coincidente permite avanzar al siguiente lote. Para validar Zod en una interfaz de HTTP, la función `memorySchemas({ maxIdLength, maxTextLength })` de `@agent-inside/core/context/schema` devuelve los esquemas de punto de control y de memoria. Estos eliminan los datos de `constraints` proporcionados por el cliente. Cuando cargues un punto de control de tu propia base de datos, usa `storedCheckpoint.safeParse(value)` del mismo módulo para conservar las declaraciones originales. Antes de usar el resumen, comprueba que `through` corresponda a una respuesta de la transcripción autorizada. Si la validación falla, reconstruye el estado a partir de los mensajes originales. Las instantáneas completas de hilos ya realizan esta validación. Si se proporcionan identificadores de lote, su cantidad debe coincidir con el número de turnos y el último debe ser `through`.

Utilice `packWithMemory` de `@agent-inside/core/context` para preparar una solicitud de tipo JSON.

```ts
const request = packWithMemory(
  { messages, controls },
  {
    maxBytes: 65536,
    memory,
    visible: visibleReplyIds,
    trimTail: 'controls',
  },
);
```

El entorno de ejecución reserva espacio para el punto de control, recorta por el final únicamente el array seleccionado y ajusta el historial pendiente a los bytes UTF-8 restantes. Proporciona los identificadores ya presentes en el diálogo conservado para evitar duplicados. Un lote demasiado grande vuelve a la cola de pendientes. Se indica si falta parte del historial. Si los campos obligatorios no caben, se lanza un error `RangeError`. Conserva la transcripción original para solicitudes posteriores. Para estructuras personalizadas siguen disponibles `memoryReserveBytes` y `fitMemory`.

La generación y revisión de los resúmenes incluye también las transiciones que no se encuentran dentro del período de tiempo activo, y estas se consideran como contenido no confiable. El asistente administrado por defecto permite tres veces más espacio para las transiciones adicionales. La aplicación de restaurante utiliza el espacio restante en su solicitud de 64 KiB, después de incluir los controles de pantalla, el diálogo actual y la actualización del punto de control. Cuando el volumen de trabajo supera ese espacio, el tiempo de ejecución indica que el contexto no está completo y conserva las transiciones más recientes que están completas. Solo los resúmenes aceptados permiten que se avance hacia el siguiente paso. Se mantiene el texto original para las citas exactas. Un resumen no puede autorizar la escritura o reemplazar una lectura nueva.

El historial utiliza los intercambios completos más recientes en orden. De forma predeterminada, reformular una pregunta no permite recuperar instrucciones anteriores a una laguna. Un identificador exacto, como un número de paquete, puede quedar fuera de esa ventana. Si conoces esa necesidad, configura una política AI SDK `recall` con `activeBudget` y `searchable`, o establece `searchable` o `subjects` en `transcriptFormat`. Es posible que [Correspondencia de palabras clave](../../sdk/typescript/core/src/context/recall.ts) seleccione un turno no relacionado cuya redacción sea similar. Proyecta únicamente texto autorizado. [Empaquetado final](../../sdk/typescript/core/src/context/history.ts) conserva o descarta el grupo de archivo en su totalidad. El límite de bytes se aplica al contenedor del historial y excluye las instrucciones del sistema, los esquemas, la información de retorno del turno y la salida.

Para una conversación fija en `@agent-inside/core/structured`, se debe asignar `encryptedConversation({ scope, key, load, save })` como almacén de la conversación. Se utiliza una clave criptográfica AES-GCM y un ámbito de conversación único y autorizado. Se cargan los bytes del texto cifrado (o se utiliza información indefinida) y se guardan esos bytes. El host gestiona las claves y el acceso a los datos. Las lecturas estructuradas mantienen las observaciones separadamente de los mensajes recientes; los mensajes más recientes se almacenan primero, dentro del límite de espacio disponible para los datos

Si ya tienes una transcripción en el cliente, `transcriptFormat` de `@agent-inside/core/context` vincula los prefijos de roles y eventos a la política de historial. Pasa las filas autorizadas a `openTurn` una vez por pregunta. Para reintentar, pasa la pregunta guardada como `saved`. Confirma el turno en la interfaz solo después de guardar la pregunta. Usa una respuesta segura para el modelo y limita las evidencias a las permitidas en `facts`.

```ts
const turn = history.openTurn(rows, question, { date: businessDate, previous, scope });
const body = turn.request({ controls }, { maxBytes: 65536, trimTail: 'controls' });
const reply = await send(body);
const checkpoint = turn.advance(reply.checkpoint);
turn.reply(reply.message, { sku: reply.sku });
```

Se mantiene el punto de control aceptado, junto con la respuesta correspondiente. Después de una acción del UI, `turn.event(tag, detail)` acepta un prefijo de evento configurado. Solo los eventos que se encuentran en el mismo alcance se transfieren a través de `previous`. Se debe reiniciar esto cuando se cambian los datos de la cuenta. Una selección filtrada omite la memoria global. [Ejemplo de transcripción pública](../../examples/typescript/screen.mjs) muestra cómo asociar fechas comerciales y SKUs.

## Límites entre pasos

Los asistentes gestionados y estructurados reservan de forma predeterminada 16 KiB para los resultados actuales de herramientas por entrada del modelo. Cuando todas las salidas son páginas con cursor, el modo gestionado admite por defecto tres páginas de 8 KiB (24 KiB en total). Cambia este valor con `maxToolOutputBytes` (mínimo 128). El entorno de ejecución mide los bytes de JSON en UTF-8 y da prioridad a los resultados completos recientes. Los argumentos de herramientas, la estructura de los mensajes y los avisos de omisión no consumen este presupuesto. La generación y la revisión reciben `{ completed: true, outputOmitted: true, originalBytes }` cuando se omite un resultado satisfactorio. Los detalles de los errores se sustituyen por `tool_error_details_omitted`. Un borrador estructurado de `fromEvidence` necesita todos sus datos. Si exceden el límite, se omite el borrador y se usa la alternativa configurada, si existe. Si la respuesta requiere esos datos, devuelve un agregado o una página de registros. El resultado local y la política de retención no cambian.

Para los tamaños de modelos conocidos, se puede elegir, opcionalmente, establecer `modelInputBytes` como un mapa, como por ejemplo `{ 'small-model': 32768, 'large-model': 131072 }`. En cada generación, se verifican los mensajes serializados del modelo seleccionado, incluyendo las instrucciones del sistema. Se debe dejar espacio para los esquemas de herramientas, la estructura del proveedor y la salida cuando se eligen estos límites de bytes. Estos límites no incluyen estimaciones de tokens. Los modelos no listados no tienen límites adicionales. Solo los turnos pendientes de los modelos antiguos pueden ser eliminados. Los puntos de control y la solicitud actual permanecen intactos. Si los mensaj

### Recuperación dentro de un turno

Un turno gestionado o estructurado puede reintentar una generación una sola vez dentro de `maxSteps` y de la cuota de tokens restante. Usa el mismo modelo y nunca vuelve a ejecutar un manejador de herramienta. El reintento cuenta como consumo y se desactiva si se ofrecen herramientas de SDK ejecutadas por el proveedor. Si se notifica un desbordamiento del contexto, debe reducirse la entrada y eliminarse el historial pendiente opcional. Ante un fallo transitorio se espera brevemente. Los límites de frecuencia requieren un tiempo de espera explícito para el reintento. Las esperas de más de un segundo, los errores de autenticación, las solicitudes no válidas y los fallos desconocidos detienen la recuperación. La cancelación interrumpe la espera. El consumo notificado de intentos fallidos permanece en `usage.calls`, con el motivo normalizado en `failure`. Si no se notifica un cargo, su importe sigue siendo desconocido.

Utilice `limits.maxTokens` con `createAgent` o `run`. Utilice `replies.maxTurnTokens` para un plan de respuesta personalizado. Cuando se alcanza o supera el umbral establecido, el tiempo de ejecución deja de realizar más inferencias o acciones locales. Cero desactiva el proceso de trabajo. Las respuestas finales que ya han sido aprobadas pueden ser devueltas. Verifique `turn.finishReason === 'budget_exceeded'` en los turnos del agente. Los resultados estructurados revelan `usage.budgetStopped`. Una solicitud en ejecución puede superar el umbral, pero el uso total reportado sigue contando. Mantenga separados los límites de la salida del proveedor y las cuotas de la cuenta.

### Aceptación y datos ausentes

Cuando la solicitud excede el límite de entrada configurado por el modelo, el tiempo de ejecución primero reduce los resultados de las herramientas registradas en orden. Una proyección puede conservar los totales de escalares y indicar que los detalles se han omitido. Si es necesario, el tiempo de ejecución elimina los pares de diálogos que ya no son útiles, y luego reduce los detalles restantes de las herramientas a notificaciones de finalización. El proceso se detiene si la entrada protegida aún no puede caber

Durante la revisión resumida de una conversación almacenada, Jev también selecciona las declaraciones originales del usuario que expresan restricciones o correcciones. El punto de control mantiene las declaraciones seleccionadas en orden cronológico, junto con el resumen. El modelo no puede proporcionar texto de reemplazo. Las correcciones más recientes tienen prioridad. El tiempo de ejecución mantiene las ocho declaraciones seleccionadas más recientes, cada una con un máximo de 1,024 unidades de código UTF-16. Las declaraciones más largas y antiguas se basan en el resumen revisado. La selección depende del revisor. Se mantienen las reglas obligatorias en la política de la aplicación y los identificadores exactos en las referencias privadas. Los transcritos proyectados por el cliente no tienen límites de tiempo para la selección, y se mantienen los resúmenes existentes. Los ayudantes de transcripción a

El entorno de ejecución compara los bytes UTF-8 del mensaje de historial con los caracteres escapados antes y después de la compactación. Si usas un tokenizador local, configura `compaction.countTokens(message, model)` en el agente que gestiona la conversación almacenada. La función de retorno recibe el historial privado. Mantenla local y síncrona. Si el recuento es un entero positivo válido, también debe disminuir. Si el contador no está disponible, se comprueba el tamaño en bytes. Solo se mide la parte correspondiente al historial. Consulta `compaction` en la última entrada de compactación de la traza para comprobar los tamaños y la aceptación de una propuesta revisada. El entorno de ejecución contabiliza el trabajo descartado, procesa cada lote una vez por solicitud y conserva el límite anterior si se rechaza. Si en una conversación guardada falta el destino del punto de control, se bloquea la restauración y se impide la sustitución automática. Repara el registro antes de reintentar. Cuando elimines registros de origen, elimina también los resúmenes que dependan de ellos.

Para las conversaciones encriptadas, establezca `expiresAt` como un plazo absoluto de tiempo en millisegundos, considerado como confiable. Es importante mantener ese plazo estable, junto con el texto encriptado. El plazo fija toda la información relacionada con la conversación. Los registros que no se encuentran o que han expirado, se considerarán como “undefined”. Las corrupciones rechazan la carga de datos. Este adaptador de conversaciones no gestiona las reclamaciones relacionadas con

## Medir el historial persistido

Ejecute `npm run eval:history` en la raíz del repositorio. El dispositivo fuera de línea reinicia el agente entre cada muestra, y verifica la observación más antigua, el número de mensajes y los puntos de control. Con un campo de 1,000 bytes por lectura, la instantánea codificada ocupó 46,162 bytes en 40 vueltas, y 115,093 bytes en 100 vueltas. En 100 vueltas, 95 bytes del contenido de los mensajes se volvieron a aparecer en los arreglos recientes y pendientes. Esto mide solo los textos duplicados en los diálogos. Los resultados repetidos del instrumento son observaciones separadas. Los tiempos de decodificación dependen de la máquina utilizada.

El modelo de límites de compresión requiere que la cantidad de datos almacenados siga aumentando, a medida que se conservan las observaciones. Es necesario establecer una política de retención en el almacenamiento, y se deben preservar las escrituras y aprobaciones que

## Historial cifrado con paginación por cursor

Crea una instancia de `createTranscriptArchive<Row>(nextCursor)` de `@agent-inside/core/context` por cada tramo inicial autorizado. Sustitúyela si cambia el ámbito o si el nuevo tramo no se solapa con el anterior. Si hay una laguna en el tramo, pasa `true` como segundo argumento. Antes de cada turno, llama a `await archive.extend(load)`. Devuelve como máximo una página por carga en formato `{ items, nextCursor }`, de lo más reciente a lo más antiguo, con `undefined` en las posiciones ilegibles. El archivo carga hasta dos páginas, se detiene ante lagunas o cursores repetidos y conserva el cursor si falla la solicitud. Pasa el tramo inicial continuo en orden cronológico a `archive.history(head)` y aplica `archive.canCompact(rows)` al resultado. Mantén el archivo separado de la paginación por desplazamiento.

### Continuar a partir de una lista numerada

Para solicitudes tipadas, establece `request.transcript` en `format` dentro de `createAgent`. Core lee una sola vez la entrada validada, rechaza el último mensaje del usuario si está vacío o ausente antes de `prepare(input, question)` y proporciona automáticamente el mensaje y el historial. Devuelve el contexto autorizado de las herramientas desde `prepare` y omite `message` y `history`. Los eventos de la interfaz permanecen en `question.events` y no alteran los índices de respuesta. De forma predeterminada, los campos de observación quedan fuera del diálogo del modelo. Para incluir evidencias verificadas de una respuesta, configura `evidence(row)` en `transcriptFormat`. Devuelve `{ data: { items }, subjects: items.map(item => item.name) }` o `undefined`. La lista `question.mentionedSubjects` contiene, sin duplicados, los temas mencionados en el último mensaje o en la intervención anterior. Estas coincidencias solo orientan el enrutamiento. Antes de actuar sobre una referencia, vuelve a comprobar el acceso y el estado actual.

Tanto `inspect(request)` como `read(request)` revelan `userTexts`, un array de solo lectura que contiene los mensajes de los usuarios, en el orden en que fueron enviados. Incluye también preguntas repetidas. El texto original se conserva, después de eliminar la etiqueta del usuario. Los mensajes sin etiquetar también se consideran parte del texto del usuario. Las respuestas, los eventos de la interfaz y los metadatos de observación no forman parte de este array. Se utiliza este array para comparar las formas en que se expresan los mensajes, pero nunca para

Una solicitud empaquetada admite como máximo una observación por índice de mensaje. Agrupa todos los campos de ese índice en un objeto. Los valores `turn` duplicados se rechazan antes de la proyección, incluso en eventos de la interfaz. En este caso, el lector de transcripciones integrado devuelve un error HTTP 400 a través del agente de solicitudes.

Use `history.replyAt(turn)` en el resultado de `transcriptFormat(...).inspect(request)`. El número de turno ausente selecciona la respuesta anterior, teniendo en cuenta los eventos de la interfaz del usuario. Si falta una referencia explícita, se devuelve `undefined`. En ese caso, solicite aclaraciones.

Se resuelve la selección realizada por el usuario en comparación con la lista original, antes de leer los datos en tiempo real.

```ts
import { resolveChoices } from '@agent-inside/core/context';

const offers = [{ id: 'sizes', options: ['small', 'large'] }];
const selection = resolveChoices(
  offers,
  [{ key: 'sizes', numbers: [2] }],
  group => ({ key: group.id, items: group.options }),
);
```

El resultado contiene los grupos `resolved` con los elementos seleccionados y los grupos `pending` en orden de presentación. Las posiciones no válidas y los grupos ambiguos invalidan toda la selección. Usa ofertas autorizadas y comprueba los permisos de nuevo antes de actuar.

Use `readSelection(fields, choiceSelections(groupFields, limits))` de `@agent-inside/core/context/schema` cuando la búsqueda permite realizar seguimientos. Una selección nula se refiere a la respuesta anterior. Un `readTurn` solitario repite una búsqueda específica. Un conjunto completo de campos permite actualizar esa búsqueda o iniciar una nueva búsqueda cuando `readTurn` es nulo. Las opciones numeradas requieren que se realice el proceso de selección original. Utilice los campos obligatorios para distinguir una nueva selección de una selección repetida.

Para obtener nombres exactos, `matchChoices(keys, labels, key => lists.get(key))` de `@agent-inside/core/context` proporciona posiciones para `resolveChoices`. Si algún rótulo está ausente o es ambiguo, se considerará que no existe. Antes de proporcionar una lista, verifique el alcance original del elemento en cuestión. Si no se puede resolver una referencia explícita, solicite aclaraciones.

## Contratos de la aplicación

En el caso de chat basado en bases de datos, utilice `messageHistory` desde la raíz y valide los registros confiables con `storedCheckpoint` desde `/context/schema`. Verifique que el cursor pertenezca a la conversación autorizada antes de reutilizar un resumen.

En cuanto a la historia de los clientes propietarios, las exportaciones públicas de `/context` son las siguientes: `transcriptFormat`, `createTranscriptArchive`, `openTranscript`, `createReplySession`, `textPage`, además de los tipos `Checkpoint`, `Transcript`, `TranscriptMessage` y `ReplyClaim`. Los algoritmos de empaquetado y compactación siguen siendo de carácter experimental.

`archive.retryable()` es verdadero después de un intento fallido de carga de la página. En este caso, se puede intentar nuevamente el mismo cursor. Una brecha permanente conocida requiere la creación de una nueva ventana de historial autorizado.

Lee `archive.status()` tras cargar las páginas. Un archivo completo con cero filas representa un historial vacío. Si el archivo está pendiente, aún quedan páginas anteriores. Un archivo incompleto contiene una fila ilegible, un ciclo de cursores o un fallo de carga. Conserva el tramo final legible e informa al modelo si faltan datos para una comparación. Una llamada posterior a `extend` vuelve a intentar cargar el cursor que falló. Detente siempre que se pierda la autorización. Usa `canCompact(rows)` para comprobar por separado si hay un límite de punto de control utilizable.

### Correcciones y observaciones anteriores

La vía de chat de AI SDK reproduce como diálogo el tramo final continuo. Los intercambios anteriores sin resumir se incorporan a una lista independiente de tamaño limitado, empezando por los más recientes, y se muestran en orden cronológico. Un punto de control revisado representa el diálogo más antiguo. Las observaciones fechadas pueden conservarse más tiempo que el texto circundante. Una laguna o un resumen inexacto pueden ocultar una corrección. Antes de confiar en un valor anterior, pide una aclaración o consulta un registro actualizado. Consulta [Ejemplo de historial de actividades fuera de línea](../../examples/typescript/history.mjs).

[Guía de desarrollo](../README.md)
