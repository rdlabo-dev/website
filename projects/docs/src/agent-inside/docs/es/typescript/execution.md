---
title: "Recuperar una tarea entre llamadas a herramientas"
sourceRevision: 61a60cbc3713d7ba44a1ca55c00f65127cfa296c6ebfe442795310a26f3f78b1
---

La conexión se interrumpe justo después de que el servicio acepte una reserva. Antes de reintentar, comprueba si la escritura se hizo efectiva. El punto de control indica dónde reanudar la tarea. El servicio debe poder reconocer una escritura repetida.

Use el valor normal `agent.run()` para solicitudes breves. En el caso de trabajos que involucran múltiples pasos, habilite los puntos de control en un hilo confiable, con un almacén de datos persistente y capaz de bloquear el proceso.

```ts
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools })
  .threads({ conversations }, { version: 'inventory-v1', checkpoints: true });
const thread = agent.startThread({ scope });
const execution = thread.runStreamed('Analyze red wine inventory', { context });
for await (const event of execution.events) {
  if (event.type === 'run.started') await remember(thread.id, event.runId);
}
const turn = await execution.result;
```

Conserva los ID en el servidor. Para restaurar el último punto de control guardado en otro worker, deriva el ámbito actual y usa el ID de ejecución original.

```ts
const thread = agent.resumeThread(threadId, { scope });
const turn = await thread.recover(runId, { context });
```

Para fechas relativas guarda fecha comercial original y límite semanal con el ID de ejecución. Vuelve a pasarlos en `instructions` al llamar a `recover`. La fecha nueva puede cambiar el significado de «mañana». Si no recuperas la referencia original, descarta el punto de control de lectura y pide una fecha explícita antes de otra ejecución.

Cada ejecución en el lado del servidor incluye `turn.threadId` y `turn.runId`, incluyendo las ejecuciones fallidas y canceladas. Una ejecución única no tiene ID de hilo. Se debe mantener el evento inicial si el proceso puede terminar antes de que se produzca un siguiente turno de ejecución. La recuperación mantiene el ID de ejecución original en cada turno. Los eventos y las entradas de rastreo identifican cada segmento de inferencia de forma independiente. La respuesta pública HTTP excluye el ID de ejecución.

Cancelar detiene el trabajo y conserva las pruebas guardadas. Tras cancelar o desconectarte pasa el mismo contexto de confianza a `await thread.discard(turn.runId, { context })` para descartar un punto de lectura. Proporciona la cuenta original y contexto actualizado. Solo se devuelve true si se eliminó el punto coincidente. Se conservan historial y cargos liquidados. Un ID obsoleto, otro propietario, una aprobación o un comprobante de escritura impiden eliminarlo. Los fallos de almacenamiento rechazan la operación.

La recuperación después de una lectura inicia un nuevo segmento de procesamiento, que se cuenta por separado. Se utiliza el mismo cuenta de presupuesto, con saldos nuevos y límites adecuados para cada segmento. El número de tokens almacenados cubre el uso hasta el último límite de tiempo de almacenamiento. Se utiliza el almacenamiento compartido del presupuesto para la liquidación de las transacciones. Una interrupción en el funcionamiento del proceso puede causar que se manteng

- Solo las lecturas y acciones que se realizan en modo portátil admiten el uso de puntos de control. Utilice los turnos de texto para ello.
- Cada lectura exitosa registra JSON argumentos y resultados. Es importante mantener estos registros en secreto. Para la recuperación, se utiliza el último resultado guardado, junto con el conjunto de argumentos validados. El orden de los objetos anidados no se tiene en cuenta; en cambio, el orden del array sí importa. La instantánea refleja el estado del proceso anterior y puede estar desactualizada. Es necesario verificar el estado actual en el negocio API antes de escribir algo.
- La escritura inmediata registra las reclamaciones antes de su envío. Es necesario aplicar la clave de idempotencia proporcionada en API. La recuperación de una escritura completada devuelve `Action completed.`, sin necesidad de inferencias adicionales. Las reclamaciones inciertas bloquean la recuperación y la recepción de nuevos mensajes, hasta que el host logre reconciliarlas bajo el bloqueo. Con `approvedAction`, se debe devolver una clave comercial única y no secreta a través del callback de aprobación. El diario de registros almacena esta clave para su posterior reconciliación. Si la clave del diario difiere de la clave comercial, se deben resolver manualmente las reclamaciones pendientes de
- El primer punto de control se encuentra en el límite entre las herramientas. La recuperación no puede reiniciar arbitrariamente JavaScript, ni reproducir el flujo de datos del modelo, ni recuperar datos antes de ese punto. Un punto de control que ya ha expirado o que no es compatible con las herramientas no puede ser utilizado para la recuperación de datos. Es necesario cambiar la versión cuando se modifican las herramientas o su visibilidad. Además
- Utilice el [Contrato de almacenamiento de confirmación](confirmation.md#storage-and-failure-recovery). Los escopos manuales deben incluir información sobre la identidad del usuario y las versiones de sus membresías actuales. Los clientes externos MCP son responsables de su propio ciclo de ejecución y no pueden reanudar una conversación.

## Continuar tras la confirmación

Los hilos versionados con acciones portátiles admiten `resume` automáticamente. Activa el guardado de resultados intermedios con `checkpoints: true` para `recover` y `discard`. Los hilos de lectura requieren este indicador para ejecución persistente. Para ambas funciones pasa `{ version: "inventory-v1", checkpoints: true }` como segundo argumento a `threads`. Al reanudar pasa la cuenta original. La aprobación vuelve a verificar el comando, lo ejecuta una vez y devuelve la [respuesta de acción](confirmation.md). Aprobar, rechazar y reproducir comprobantes no requieren llamadas al modelo.

Después de realizar el desvío, un punto de control puede contener `execution.replayFrom`. Este es el primer índice en `facts` que está disponible para ser reproducido (por defecto, cero). Los lectores de previsualización más antiguos rechazan este campo. Actualice todos los lectores antes de realizar las ejecuciones con puntos de control. Termine las ejecuciones afectadas antes de realizar el restable

## Ajustar un turno largo a la ventana de contexto

Antes de finalizar el diálogo, el tiempo de ejecución puede comprimir los resultados de lectura de gran tamaño, ordenándolos de forma secuencial, comenzando por los más antiguos. Los datos que no son relevantes para la proyección se omiten; en cambio, los campos de escalar pequeños se mantienen intactos, siempre que estén dentro de los límites permitidos. El proveedor de recursos puede utilizar la misma técnica para realizar intentos de ejecución limitados. Las llamadas, los argumentos, los resultados de las acciones y el punto de control original permanecen intactos. La revisión también

## Corregir una tarea en curso

```ts
const execution = thread.runStreamed('Analyze wine sales');
const accepted = execution.steer('Only French wines');
const turn = await execution.result;
```

El identificador de control pertenece a una única invocación dentro del proceso. Una corrección se convierte en entrada del usuario en el siguiente punto de inferencia. Invalida cualquier propuesta de escritura o respuesta que haya quedado obsoleta y su revisión. Las lecturas anteriores siguen siendo válidas como evidencia. Tras una corrección, el modelo puede repetir una lectura con los mismos argumentos. La recuperación solo reutiliza resultados obtenidos desde la última corrección aplicada. Todos los intentos consumen los mismos límites. Si `steer` tiene éxito, pone la instrucción en cola. Una vez iniciado el envío de una escritura o de la respuesta final, la operación de redirección devuelve false. Una solicitud posterior puede usar otro turno. Usa `execution.cancel()` para la cancelación cooperativa. Cancelar no permite revertir una operación ya enviada. Autentica al propietario antes de transmitir controles en tiempo real. Nunca compartas el identificador de control entre usuarios.

## Consultas en paralelo

Se establece que el conjunto `limits: { maxParallelReads: 3 }` permite hasta tres llamadas de lectura independientes en un único paso del modelo. El valor predeterminado es uno. Se puede activar esta opción solo si los servicios en el contexto del modelo admiten el acceso concurrente. El modelo decide si realizar o no el procesamiento en lotes. La validación y revisión se realizan antes de que se emita cualquier solicitud de lectura. Una solicitud de lectura duplicada, rechazada o mezclada no puede iniciar una operación de escritura, ni siquiera una lectura parcial. Las operaciones de E/S pueden terminar en orden incorrecto. La siguiente entrada del modelo y el punto de control mantienen el orden de las solicitudes. Una solicitud de lectura fallida no cancela las solicitudes que ya están en proceso. El proceso de turno

Con una lectura por paso, los adaptadores de Chat y Responses SDK de OpenAI solicitan una sola llamada a la vez para las herramientas locales. El entorno de ejecución sigue comprobando cada propuesta. Una lectura puede aportar un solo dato de apoyo. El revisor recibe las descripciones de los argumentos de primer nivel proporcionados cuyos valores JSON no hayan cambiado durante la validación. Describe en esos campos las unidades, los desplazamientos y las exclusiones.

## Almacenamiento JSON

Almacene la cadena de texto que se pasa a `save(key, snapshot)` y devuelva esa cadena sin cambios, desde `load(key)`. Devuelva `undefined` solo en el caso de que falte alguna clave. Core valida la versión y los enlaces entre registros antes de la ejecución. Los datos almacenados se autentican y se cifran por separado. Se mantiene la atomicidad del proceso entre los diferentes trabajadores.

La versión 1 utiliza camelCase JSON, números finitos, contadores enteros seguros y milisegundos de Unix para los plazos de ejecución. Los UUID generados deben considerarse como cadenas de texto opacas y sensibles a las letras mayúsculas. El índice de los mensajes se basa en un sistema decimal, con inicio en cero. Se debe mantener el orden de los elementos. Se utiliza [El dispositivo portátil](../../sdk/typescript/core/test/snapshot.v1.json) para otros tiempos de ejecución. Se rechazan las versiones desconocidas. Se debe migrar una copia bajo control, utilizando un lector explícito para obtener la versión original antes de reemplazar el registro. Nunca se debe restablecer una reclamación

Los puntos vinculan los nombres disponibles y la versión de acceso a la instantánea guardada. Tras cambios de acceso solo el propietario original puede descartar una lectura pendiente coincidente. Descartar no restaura mensajes ni reintenta operaciones. Los lectores antiguos rechazan el campo opcional `access`. Actualízalos juntos e inicia conversaciones nuevas al cambiar de claves de almacenamiento.

El campo [Esquema con versiones](../../test/fixtures/thread-snapshot.v1.schema.json) describe la forma del cable. El campo [Casos de aceptación](../../sdk/typescript/core/test/snapshot-cases.v1.json) también asegura que se respeten las invariantes en todos los campos. El lector debe rechazar cualquier información incompleta, observaciones duplicadas, sufijos de historiales inconsistentes y registros de escritura inconsistentes. Una orden pendiente almacena su entrada original y los argumentos validados como cadenas de objetos de tipo JSON. Es necesario preservar esas cadenas de forma exacta. La ausencia de un campo opcional significa que no existe ningún registro de ese tipo. No se debe utilizar el valor nulo en su lugar. Se considera que la instantánea completa es privada, incluyendo cualquier declaración del usuario que se haya ingresado en el punto de control. Al eliminarla, se deben eliminar tanto la memoria derivada como las

Cuando se utilizan interrupciones sin puntos de control, es necesario mantener el alcance del presupuesto de despacho o el cuenta de tokens en estado de aprobación y sin que se realicen reclamaciones hasta que se complete la reconciliación de datos. Los lectores antiguos rechazan los registros que contienen el nuevo campo de tokens o reclamaciones de alcance específico. Es recomendable actualizar los lectores antes de realizar estas reclamaciones. Los escritores anteriores omitieron los cuentas de tokens y los alcances de las reclamaciones. Por lo tanto, es necesario liberar las escrituras pendientes bajo su configuración original antes de realizar la actualización. Si el alcance original no

## Actualizaciones graduales

Mantenga el contrato original de ejecución y herramientas para cada operación que aún no se ha completado. Guarde las versiones de dichas operaciones junto con la instantánea privada, bajo el mismo bloqueo. Enviar solicitudes de reanudación, búsqueda de información o cancelación a ese trabajador, incluso durante el proceso de rollback. Si el trabajador no está disponible, deje la grabación intacta y reconcilie los datos con el servicio empresarial. Nunca convierta un error en el enrutamiento en un h

Las aprobaciones pendientes guardan la vista previa completa en `previewJson`. La clave de acceso contiene los nombres habilitados. Termina las operaciones anteriores en su worker original antes de cambiar de formato.

## Archivos adjuntos persistentes

Para reanudar una ejecución con adjuntos, activa los puntos de control y proporciona `storage.artifacts` junto al almacén de conversaciones protegido por bloqueo. Sus dos métodos son `put(key, parts, expiresAt)` y `get(key)`. Guarda las partes en orden con sus bytes `Uint8Array`, aplica la caducidad absoluta en milisegundos Unix y elimina automáticamente las entradas caducadas, incluidas las cargas abandonadas. Usa almacenamiento privado y trata la clave completa como un dato opaco y confidencial.

La ejecución almacena los datos de entrada por separado, antes de realizar la inferencia. El punto de control contiene un ID, un resumen SHA-256 y una fecha límite. En caso de recuperación o aprobación, el agente vuelve a autorizar al llamante, carga los datos de entrada bajo la misma clave de hilo autorizada, y verifica el resumen y las capacidades del modelo. Si los datos de entrada faltan o han cambiado, la operación se detiene. Rechazar una solicitud o reconciliar un intento de escritura no requiere los bytes originales. Después de completar la operación, solo se utiliza el texto de la conversación como datos de entrada
