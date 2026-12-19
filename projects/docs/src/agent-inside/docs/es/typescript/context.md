---
title: "Historial y mensajes recientes"
sourceRevision: 6ff3161c0aef7213bf40bf668d70b68df0be5ca08af5a39d10a8aff7eadd0fea
---

Para responder a «¿Por qué ayer dijiste 12 y hoy dices 14?» necesitas las dos observaciones con sus fechas. Una consulta nueva solo da la cifra actual. Es posible que la página más reciente del chat solo mencione la entrega.

| Vista | Comportamiento predeterminado |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `state.history` | Una entrada por mensaje. Se mantiene el inicio y el final del texto largo dentro de los 512 puntos de código Unicode. Las observaciones estructuradas se mantienen intactas. |
| `state.pending` | Mensajes textuales, después del punto de control aceptado y antes de la ventana reciente. |
| `state.recent` | Los últimos seis mensajes, en su forma original, incluyen confirmaciones y instrucciones para la recuperación. |
| `state.checkpoint` | Se presenta un resumen de las acciones realizadas hasta ahora, así como la última respuesta recibida. |
| Entrada del modelo | Restaure el texto original, seleccione las últimas transiciones y las observaciones fechadas. Luego, guarde toda la información en un archivo de menos de 16 KiB. |

Inicia otro hilo para conversar sin contexto previo.

La [compactación](../../sdk/typescript/core/src/context/compaction.ts) deja por defecto los tres turnos más recientes fuera del resumen. Empieza al alcanzar seis turnos anteriores o 4 KiB de texto anterior serializado, lo que ocurra antes. Con historial del cliente, fija umbrales en `transcriptFormat` o `openTranscript` al planificar el lote. Las correcciones cuentan con su pregunta original. El tamaño incluye cadenas JSON en UTF-8 y un delimitador por entrada. Cambiar umbrales conserva la ventana reciente y los límites de lote por solicitud.

El modelo rutinario integra un lote de hasta ocho entradas en el último punto de control. Si un turno supera el tamaño del lote, el entorno de ejecución lo divide sin cortar puntos de código Unicode. Cada parte requiere su propia generación y una revisión Jev frente al original. El punto de control solo avanza cuando todas las partes superan la revisión. Si falta un dictamen o es desfavorable, se conserva el punto de control anterior. La siguiente solicitud se reanuda en el mismo límite. Guarda el estado completo. El índice compacto por sí solo no permite reconstruir los originales. Los estados antiguos sin `pending` siguen siendo legibles, pero para recuperar el texto descartado se necesita la transcripción original.

### Separar el cliente y el servidor

Si el servidor ya guarda el estado de conversación, usa `agent.threads({ conversations })`. Si el cliente gestiona la transcripción cifrada, importa `openTranscript` de `@agent-inside/core/context`. Esta entrada no carga AI SDK ni Zod al ejecutar. Consulta las [dependencias necesarias por punto de entrada](api.md#compatibility-before-10).

Se pasan las filas autorizadas, en orden cronológico. Una fila contiene un `id` y un `speaker` (`user` o `assistant`). Las respuestas pueden incluir un `replyTo` y un `checkpoint` guardado. Solo se muestran los campos del proyecto que el modelo puede ver.

Las respuestas con `replyTo` corresponden por ID a una pregunta anterior. Sin él pertenecen a la última. Usa ID explícitos para conversaciones intercaladas. Varias respuestas a una pregunta cuentan juntas en la ventana reciente. Cada una conserva su ID para deduplicación y reanudación. Usa un [archivo](#encrypted-history-with-cursor-pagination) para determinar si aún necesitas páginas anteriores. Pasa `canCompact: false` mientras falte cobertura.

```ts
import { createTranscriptArchive, openTranscript } from '@agent-inside/core/context';

const archive = createTranscriptArchive(nextCursor);
const transcript = openTranscript(rows, {
  canCompact: archive.canCompact(rows),
  project: (question, reply) => JSON.stringify([question.safeText, reply.safeText]),
});
const result = await sendQuestion({ question, memory: transcript.memory });
const checkpoint = transcript.advance(result.checkpoint);
```

Guarda el punto de control con la respuesta. Para otro paso de interfaz vuelve a enviar `transcript.memory`. Un punto ausente o rechazado restaura los turnos sin comprimir. Solo uno coincidente permite avanzar el lote. Para validar con Zod en la interfaz HTTP, `memorySchemas({ maxIdLength, maxTextLength })` de `@agent-inside/core/context/schema` devuelve los esquemas de punto de control y memoria. Estos eliminan el `constraints` del cliente. Al cargar desde tu base de datos usa `storedCheckpoint.safeParse(value)` del mismo módulo para conservar las declaraciones originales. Antes de usar el resumen coteja `through` con una respuesta de la transcripción autorizada. Si falla la validación reconstruye desde los mensajes originales. Las instantáneas completas del hilo ya lo validan. Cada lote exige un ID por turno. El último debe coincidir con `through`. Reconstruye los lotes antiguos sin ID desde la transcripción autorizada mediante `openTranscript()`.

Para una solicitud limitada usa `transcriptFormat` y llama a `openTurn().request()`. Conserva la transcripción completa en la aplicación para solicitudes posteriores.

La generación y revisión reciben como contexto no fiable el resumen y los turnos sin comprimir fuera de la ventana activa. El asistente gestionado permite por defecto el triple del presupuesto de bytes del diálogo para esos turnos. Si se supera, el entorno señala contexto incompleto y conserva los últimos turnos completos. Solo un resumen aceptado desplaza el límite. Guarda la transcripción original para citas exactas. Un resumen no autoriza escrituras ni sustituye consultas nuevas.

El historial usa los últimos intercambios completos en orden. Por defecto, reformular una pregunta no recupera instrucciones antiguas separadas por una laguna. Un identificador exacto como un número de envío puede quedar fuera. Busca registros conocidos en la aplicación. Pasa campos autorizados como `ephemeral` y evita repetir turnos ya presentes.

Si ya tienes una transcripción en el cliente, `transcriptFormat` de `@agent-inside/core/context` vincula los prefijos de roles y eventos a la política de historial. Pasa las filas autorizadas a `openTurn` una vez por pregunta. Para reintentar, pasa la pregunta guardada como `saved`. Confirma el turno en la interfaz solo después de guardar la pregunta. Usa una respuesta segura para el modelo y limita las evidencias a las permitidas en `facts`.

```ts
const turn = history.openTurn(rows, question, { date: businessDate, previous, scope });
const body = turn.request({ controls }, { maxBytes: 65536, trimTail: 'controls' });
const reply = await send(body);
if (reply.checkpoint) turn.advance(reply.checkpoint);
turn.reply(reply.message, { sku: reply.sku });
```

Se mantiene el punto de control aceptado, junto con la respuesta correspondiente. Después de una acción del UI, `turn.event(tag, detail)` acepta un prefijo de evento configurado. Solo los eventos que se encuentran en el mismo alcance se transfieren a través de `previous`. Se debe reiniciar esto cuando se cambian los datos de la cuenta. Una selección filtrada omite la memoria global. [Ejemplo de transcripción pública](../../examples/typescript/screen.mjs) muestra cómo asociar fechas comerciales y SKUs.

## Límites entre pasos

Los asistentes gestionados y estructurados admiten por defecto 16 KiB de resultados actuales por entrada del modelo. Si todas las salidas son páginas con cursor, el modo gestionado permite tres páginas de 8 KiB (24 KiB en total). Ajusta `limits.maxToolOutputBytes` (mínimo 128). El entorno mide bytes JSON UTF-8 y prioriza resultados completos recientes. No cuentan argumentos, envoltorios de mensajes ni avisos de omisión. Generación y revisión reciben `{ completed: true, outputOmitted: true, originalBytes }` por éxitos omitidos. Los detalles de errores pasan a `tool_error_details_omitted`. Si hacen falta esos datos devuelve un agregado o una página de registros. El resultado local y la retención no cambian.

Para tamaños de modelo conocidos puedes asignar a `model.modelInputBytes` un mapa como `{ 'small-model': 32768, 'large-model': 131072 }`. Cada generación comprueba los mensajes serializados del modelo elegido con las instrucciones del sistema. Reserva espacio en los límites de bytes para esquemas de herramientas, formato del proveedor y salida. No estiman tokens. Los modelos no indicados carecen de límite adicional. Solo se descartan turnos pendientes anteriores completos. Se conservan el punto de control y la solicitud actual. Si los mensajes obligatorios superan el límite, la solicitud se detiene antes de la inferencia.

### Recuperación dentro de un turno

Un turno gestionado o estructurado puede reintentar una generación una sola vez dentro de `maxSteps` y de la cuota de tokens restante. Usa el mismo modelo y nunca vuelve a ejecutar un manejador de herramienta. El reintento cuenta como consumo y se desactiva si se ofrecen herramientas de SDK ejecutadas por el proveedor. Si se notifica un desbordamiento del contexto, debe reducirse la entrada y eliminarse el historial pendiente opcional. Ante un fallo transitorio se espera brevemente. Los límites de frecuencia requieren un tiempo de espera explícito para el reintento. Las esperas de más de un segundo, los errores de autenticación, las solicitudes no válidas y los fallos desconocidos detienen la recuperación. La cancelación interrumpe la espera. El consumo notificado de intentos fallidos permanece en `usage.calls`, con el motivo normalizado en `failure`. Si no se notifica un cargo, su importe sigue siendo desconocido.

Usa `limits.maxTokens` con `run` o `runStreamed`. Al alcanzar el umbral el entorno deja de iniciar inferencias y acciones locales. Cero impide trabajar. Puede devolverse una respuesta final ya aprobada. Comprueba `turn.finishReason === 'budget_exceeded'` en turnos de Agent. Los resultados estructurados exponen `usage.budgetStopped`. Una solicitud en curso puede superar el umbral y se contabiliza todo el consumo declarado. Separa los límites de salida del proveedor de las cuotas de cuenta.

### Aceptación y datos ausentes

Cuando la solicitud excede el límite de entrada configurado por el modelo, el tiempo de ejecución primero reduce los resultados de las herramientas registradas en orden. Una proyección puede conservar los totales de escalares y indicar que los detalles se han omitido. Si es necesario, el tiempo de ejecución elimina los pares de diálogos que ya no son útiles, y luego reduce los detalles restantes de las herramientas a notificaciones de finalización. El proceso se detiene si la entrada protegida aún no puede caber

Durante la revisión resumida de una conversación almacenada, Jev también selecciona las declaraciones originales del usuario que expresan restricciones o correcciones. El punto de control mantiene las declaraciones seleccionadas en orden cronológico, junto con el resumen. El modelo no puede proporcionar texto de reemplazo. Las correcciones más recientes tienen prioridad. El tiempo de ejecución mantiene las ocho declaraciones seleccionadas más recientes, cada una con un máximo de 1,024 unidades de código UTF-16. Las declaraciones más largas y antiguas se basan en el resumen revisado. La selección depende del revisor. Se mantienen las reglas obligatorias en la política de la aplicación y los identificadores exactos en las referencias privadas. Los transcritos proyectados por el cliente no tienen límites de tiempo para la selección, y se mantienen los resúmenes existentes. Los ayudantes de transcripción a

El entorno compara los bytes UTF-8 del mensaje de historial escapado antes y después de compactar. Solo mide el historial. Consulta `compaction` en la última entrada compact de la traza para ver tamaños y aceptación del candidato revisado. El entorno mide trabajo descartado, intenta cada lote una vez por solicitud y conserva el límite anterior si se rechaza. Si falta el destino del punto de control en una conversación guardada, se bloquean restauración y sustitución automática. Repara el registro antes de reintentar. Al borrar registros fuente elimina también los resúmenes dependientes.

Para las conversaciones encriptadas, establezca `expiresAt` como un plazo absoluto de tiempo en millisegundos, considerado como confiable. Es importante mantener ese plazo estable, junto con el texto encriptado. El plazo fija toda la información relacionada con la conversación. Los registros que no se encuentran o que han expirado, se considerarán como “undefined”. Las corrupciones rechazan la carga de datos. Este adaptador de conversaciones no gestiona las reclamaciones relacionadas con

## Medir el historial persistido

Ejecute `npm run eval:history` en la raíz del repositorio. El dispositivo fuera de línea reinicia el agente entre cada muestra, y verifica la observación más antigua, el número de mensajes y los puntos de control. Con un campo de 1,000 bytes por lectura, la instantánea codificada ocupó 46,162 bytes en 40 vueltas, y 115,093 bytes en 100 vueltas. En 100 vueltas, 95 bytes del contenido de los mensajes se volvieron a aparecer en los arreglos recientes y pendientes. Esto mide solo los textos duplicados en los diálogos. Los resultados repetidos del instrumento son observaciones separadas. Los tiempos de decodificación dependen de la máquina utilizada.

El modelo de límites de compresión requiere que la cantidad de datos almacenados siga aumentando, a medida que se conservan las observaciones. Es necesario establecer una política de retención en el almacenamiento, y se deben preservar las escrituras y aprobaciones que

## Historial cifrado con paginación por cursor

Crea una instancia de `createTranscriptArchive<Row>(nextCursor)` de `@agent-inside/core/context` por cada tramo inicial autorizado. Sustitúyela si cambia el ámbito o si el nuevo tramo no se solapa con el anterior. Si hay una laguna en el tramo, pasa `true` como segundo argumento. Antes de cada turno, llama a `await archive.extend(load)`. Devuelve como máximo una página por carga en formato `{ items, nextCursor }`, de lo más reciente a lo más antiguo, con `undefined` en las posiciones ilegibles. El archivo carga hasta dos páginas, se detiene ante lagunas o cursores repetidos y conserva el cursor si falla la solicitud. Pasa el tramo inicial continuo en orden cronológico a `archive.history(head)` y aplica `archive.canCompact(rows)` al resultado. Mantén el archivo separado de la paginación por desplazamiento.

## Contratos de la aplicación

En el caso de chat basado en bases de datos, utilice `messageHistory` desde la raíz y valide los registros confiables con `storedCheckpoint` desde `/context/schema`. Verifique que el cursor pertenezca a la conversación autorizada antes de reutilizar un resumen.

`archive.retryable()` es verdadero después de un intento fallido de carga de la página. En este caso, se puede intentar nuevamente el mismo cursor. Una brecha permanente conocida requiere la creación de una nueva ventana de historial autorizado.

Lee `archive.status()` tras cargar las páginas. Un archivo completo con cero filas representa un historial vacío. Si el archivo está pendiente, aún quedan páginas anteriores. Un archivo incompleto contiene una fila ilegible, un ciclo de cursores o un fallo de carga. Conserva el tramo final legible e informa al modelo si faltan datos para una comparación. Una llamada posterior a `extend` vuelve a intentar cargar el cursor que falló. Detente siempre que se pierda la autorización. Usa `canCompact(rows)` para comprobar por separado si hay un límite de punto de control utilizable.

### Correcciones y observaciones anteriores

La vía de chat de AI SDK reproduce como diálogo el tramo final continuo. Los intercambios anteriores sin resumir se incorporan a una lista independiente de tamaño limitado, empezando por los más recientes, y se muestran en orden cronológico. Un punto de control revisado representa el diálogo más antiguo. Las observaciones fechadas pueden conservarse más tiempo que el texto circundante. Una laguna o un resumen inexacto pueden ocultar una corrección. Antes de confiar en un valor anterior, pide una aclaración o consulta un registro actualizado. Consulta [Ejemplo de historial de actividades fuera de línea](../../examples/typescript/history.mjs).

[Guía de desarrollo](../README.md)
