---
title: "Recuperar una tarea entre llamadas a herramientas"
sourceRevision: 79ecc078b189d8a882dad41c3afe1b5bdb2aee6269c410eb88aea5da554074a6
---

La conexión se interrumpe justo después de que el servicio acepte una reserva. Antes de reintentar, comprueba si la escritura se hizo efectiva. El punto de control indica dónde reanudar la tarea. El servicio debe poder reconocer una escritura repetida.

Use el valor normal `agent.run()` para solicitudes breves. En el caso de trabajos que involucran múltiples pasos, habilite los puntos de control en un hilo confiable, con un almacén de datos persistente y capaz de bloquear el proceso.

```ts
const agent = createAgent({
  model, tools, auth,
  storage: { conversations },
  execution: { version: 'inventory-v1', checkpoints: true },
});
const thread = agent.startThread({ principal });
const execution = thread.runStreamed('Analyze red wine inventory');
for await (const event of execution.events) {
  if (event.type === 'run.started') await remember(thread.id, event.runId);
}
const turn = await execution.result;
```

Guarde las identificaciones en el servidor. Para restaurar el último punto de control guardado en otro trabajador, vuelva a utilizar la misma identificación y el mismo ID de ejecución original.

```ts
const thread = agent.resumeThread(threadId, { principal });
const turn = await thread.recover(runId);
```

Cada ejecución en el lado del servidor incluye `turn.threadId` y `turn.runId`, incluyendo las ejecuciones fallidas y canceladas. Una ejecución única no tiene ID de hilo. Se debe mantener el evento inicial si el proceso puede terminar antes de que se produzca un siguiente turno de ejecución. La recuperación mantiene el ID de ejecución original en cada turno. Los eventos y las entradas de rastreo identifican cada segmento de inferencia de forma independiente. La respuesta pública HTTP excluye el ID de ejecución.

La cancelación interrumpe el proceso, pero conserva las evidências guardadas. Después de la cancelación o desconexión, llame a `await thread.discard(turn.runId)` para abandonar un punto de control de solo lectura. Un presupuesto con nombre puede cambiar entre el agente y la configuración de ejecución, siempre que el ID de la cuenta, el tipo de período y el almacenamiento de datos permanezcan los mismos. El host debe mantener el almacenamiento de datos consistente. Se deben utilizar las mismas restricciones y el mismo presupuesto que para la recuperación. Devuelve true solo cuando el punto de control correspondiente fue eliminado. Conserva el historial de conversaciones y los cargos resueltos. Un ID obsoleto, un propietario diferente, aprobaciones o recibos de escritura impiden la elim

La recuperación después de una lectura inicia un nuevo segmento de procesamiento, que se cuenta por separado. Se utiliza el mismo cuenta de presupuesto, con saldos nuevos y límites adecuados para cada segmento. El número de tokens almacenados cubre el uso hasta el último límite de tiempo de almacenamiento. Se utiliza el almacenamiento compartido del presupuesto para la liquidación de las transacciones. Una interrupción en el funcionamiento del proceso puede causar que se manteng

- Solo las lecturas y acciones que se realizan en modo portátil admiten el uso de puntos de control. Utilice los turnos de texto para ello.
- Cada lectura exitosa registra JSON argumentos y resultados. Es importante mantener estos registros en secreto. Para la recuperación, se utiliza el último resultado guardado, junto con el conjunto de argumentos validados. El orden de los objetos anidados no se tiene en cuenta; en cambio, el orden del array sí importa. La instantánea refleja el estado del proceso anterior y puede estar desactualizada. Es necesario verificar el estado actual en el negocio API antes de escribir algo.
- La escritura inmediata registra las reclamaciones antes de su envío. Es necesario aplicar la clave de idempotencia proporcionada en API. La recuperación de una escritura completada devuelve `Action completed.`, sin necesidad de inferencias adicionales. Las reclamaciones inciertas bloquean la recuperación y la recepción de nuevos mensajes, hasta que el host logre reconciliarlas bajo el bloqueo. Con `approvedAction`, se debe devolver una clave comercial única y no secreta a través del callback de aprobación. El diario de registros almacena esta clave para su posterior reconciliación. Si la clave del diario difiere de la clave comercial, se deben resolver manualmente las reclamaciones pendientes de
- El primer punto de control se encuentra en el límite entre las herramientas. La recuperación no puede reiniciar arbitrariamente JavaScript, ni reproducir el flujo de datos del modelo, ni recuperar datos antes de ese punto. Un punto de control que ya ha expirado o que no es compatible con las herramientas no puede ser utilizado para la recuperación de datos. Es necesario cambiar la versión cuando se modifican las herramientas o su visibilidad. Además
- Utilice el [Contrato de almacenamiento de confirmación](confirmation.md#storage-and-failure-recovery). Los escopos manuales deben incluir información sobre la identidad del usuario y las versiones de sus membresías actuales. Los clientes externos MCP son responsables de su propio ciclo de ejecución y no pueden reanudar una conversación.

## Continuar tras la confirmación

Los hilos exponen `resume` si se activan las interrupciones y `recover` y `discard` si se activan los puntos de control. TypeScript infiere los métodos a partir de la configuración.

Para utilizar ambos, establezca `execution: { version: "inventory-v1", checkpoints: true, interrupts: true }`. Proporcione el cuenta de presupuesto original en el resumen. La aprobación realiza una verificación adicional, ejecuta la orden una vez y devuelve el valor [Respuesta de acción](confirmation.md). Las operaciones de aprobación, rechazo y recepción no requieren el uso de ningún modelo.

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

El campo [Esquema con versiones](../../test/fixtures/thread-snapshot.v1.schema.json) describe la forma del cable. El campo [Casos de aceptación](../../sdk/typescript/core/test/snapshot-cases.v1.json) también asegura que se respeten las invariantes en todos los campos. El lector debe rechazar cualquier información incompleta, observaciones duplicadas, sufijos de historiales inconsistentes y registros de escritura inconsistentes. Una orden pendiente almacena su entrada original y los argumentos validados como cadenas de objetos de tipo JSON. Es necesario preservar esas cadenas de forma exacta. La ausencia de un campo opcional significa que no existe ningún registro de ese tipo. No se debe utilizar el valor nulo en su lugar. Se considera que la instantánea completa es privada, incluyendo cualquier declaración del usuario que se haya ingresado en el punto de control. Al eliminarla, se deben eliminar tanto la memoria derivada como las

Cuando se utilizan interrupciones sin puntos de control, es necesario mantener el alcance del presupuesto de despacho o el cuenta de tokens en estado de aprobación y sin que se realicen reclamaciones hasta que se complete la reconciliación de datos. Los lectores antiguos rechazan los registros que contienen el nuevo campo de tokens o reclamaciones de alcance específico. Es recomendable actualizar los lectores antes de realizar estas reclamaciones. Los escritores anteriores omitieron los cuentas de tokens y los alcances de las reclamaciones. Por lo tanto, es necesario liberar las escrituras pendientes bajo su configuración original antes de realizar la actualización. Si el alcance original no

## Actualizaciones graduales

Mantenga el contrato original de ejecución y herramientas para cada operación que aún no se ha completado. Guarde las versiones de dichas operaciones junto con la instantánea privada, bajo el mismo bloqueo. Enviar solicitudes de reanudación, búsqueda de información o cancelación a ese trabajador, incluso durante el proceso de rollback. Si el trabajador no está disponible, deje la grabación intacta y reconcilie los datos con el servicio empresarial. Nunca convierta un error en el enrutamiento en un h

Las nuevas aprobaciones pendientes implican `previewVersion: 1`. Los lectores más estrictos rechazan este campo. Implemente los lectores antes de enviar nuevas operaciones al nuevo escritor. Este lector acepta las vistas previas completas anteriores. Deja de procesar las operaciones cuando un registro heredado contiene solo una revisión. Una revisión es “opaca”; por lo tanto, sus contenidos por sí solos no permiten identificar al escritor. Mantenga la ruta original hasta que todas las aprobaciones y reclamaciones relacionadas con esa ruta hayan sido procesadas.

## Archivos adjuntos persistentes

Para reanudar una ejecución con adjuntos, activa los puntos de control y proporciona `storage.artifacts` junto al almacén de conversaciones protegido por bloqueo. Sus dos métodos son `put(key, parts, expiresAt)` y `get(key)`. Guarda las partes en orden con sus bytes `Uint8Array`, aplica la caducidad absoluta en milisegundos Unix y elimina automáticamente las entradas caducadas, incluidas las cargas abandonadas. Usa almacenamiento privado y trata la clave completa como un dato opaco y confidencial.

La ejecución almacena los datos de entrada por separado, antes de realizar la inferencia. El punto de control contiene un ID, un resumen SHA-256 y una fecha límite. En caso de recuperación o aprobación, el agente vuelve a autorizar al llamante, carga los datos de entrada bajo la misma clave de hilo autorizada, y verifica el resumen y las capacidades del modelo. Si los datos de entrada faltan o han cambiado, la operación se detiene. Rechazar una solicitud o reconciliar un intento de escritura no requiere los bytes originales. Después de completar la operación, solo se utiliza el texto de la conversación como datos de entrada
