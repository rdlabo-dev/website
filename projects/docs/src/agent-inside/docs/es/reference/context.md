---
title: "Contexto y límites"
sourceRevision: fd00cc0b44d7e98fe8fde9db1237eea095f61e1139a2f2d8dfdfced2461d2053
---

| Campo | Qué pasar | ¿Visible para el modelo y el revisor? |
| --- | --- | --- |
| `context` | Servicios y permisos del solicitante actual | No, salvo que los devuelva tu herramienta |
| `timeZone` / `time_zone` | Zona horaria IANA opcional para la fecha, la hora y el día de la semana locales | Sí, para la generación y la revisión de herramientas |
| `ephemeral` | Datos públicos de este turno, como el restaurante elegido | Sí |
| `instructions` | Reglas de confianza como «Indica precios en JPY» | Sí |

Consulta el [ejemplo de TypeScript para compartir el estado de la pantalla](../typescript/agent.md#give-the-model-information-from-your-app) y el [ejemplo de Python para controlar el acceso](../python/tools.md#2-pass-app-data-through-context).

## Hora local

Para responder a «¿Hay mesa para mañana?», configura una sola vez la zona horaria del establecimiento con `createAgent({ model, timeZone: 'Asia/Tokyo' })` o `Agent(model, time_zone="Asia/Tokyo")`. Si omites la opción, no se envía la hora. Si cambia el establecimiento, pasa la misma opción a `run`, a `stream` o al método `handle` del servidor para aplicarla solo a esa pregunta.

El SDK consulta el reloj una vez por pregunta. La generación y la revisión de herramientas usan la misma fecha y hora locales, el mismo desfase respecto a UTC, el mismo día de la semana y la misma zona horaria. El SDK deja intactos los datos de la pantalla y no guarda la hora por separado en el historial. El modelo puede mencionarla en sus respuestas. Comprueba las fechas de reserva y los plazos en la aplicación antes de confirmar los cambios.

Si la zona es desconocida, se produce un error antes de la inferencia. Python usa `zoneinfo`. Instala `tzdata` si el sistema carece de una base de datos de zonas horarias de IANA, como ocurre en muchas instalaciones de Windows.

## Historial de conversación

Usa el mismo almacenamiento e ID de hilo para continuar una conversación en [TypeScript](../typescript/agent.md#run-the-agent), [Python](../python/agent.md#run-the-agent) o por [HTTP](http.md). Una consulta puntual sin almacenamiento no crea un hilo.

Define `context`, `instructions` y `ephemeral` en cada turno que los necesite. Para HTTP, hazlo en el servidor al llamar a `handle`. El SDK no guarda estos campos en el historial. La información visible para el modelo puede reaparecer en respuestas o llamadas propuestas.

El SDK guarda los mensajes nuevos completos aunque el último turno supere el límite del historial. Empezando por el último intercambio, `restore()` selecciona tantos pares completos como quepan en 16 KiB y los devuelve en orden cronológico. Mide el array JSON compacto en UTF-8 con los campos `role` y `content` de cada mensaje. Los mensajes breves dejan espacio para más turnos. El límite solo afecta a ese array, no al resto de la respuesta HTTP.

Con almacenamiento, el SDK guarda automáticamente las consultas que se completan con éxito en el campo `Message.tools` de los mensajes del asistente. Así, una pregunta de seguimiento puede referirse a un ID de reserva que no figuraba en la respuesta anterior. Tanto la generación como la revisión de herramientas tienen acceso a las entradas y salidas anteriores. Estos datos pueden aumentar el consumo de tokens de entrada. No demuestran que un dato siga vigente, que el usuario haya elegido una opción ni que haya permiso para actuar.

La instantánea conserva las consultas de los últimos cuatro turnos como máximo. Los turnos sin consultas también cuentan. De las consultas idénticas solo se conserva la más reciente. Los datos de consulta tienen un límite de almacenamiento independiente de 16 KiB y, al enviarlos, ocupan el espacio que queda para el diálogo. El SDK puede omitirlos para que quepa la solicitud. Los turnos con adjuntos o con `ephemeral` prescinden del historial de consultas. Si el valor absoluto de algún número es igual o superior a 2⁵³, o si la validación modifica los argumentos o añade valores predeterminados omitidos, el SDK no guarda las consultas de ese turno. Una acción pendiente o una escritura también pueden borrar el historial de consultas. Vuelve a comprobar los datos que puedan cambiar y conserva en la aplicación los cursores que necesites.

El último comprobante de un cambio se guarda por separado. El SDK puede conservarlo aunque el historial siga superando los 16 KiB tras quitar la pregunta. Las propuestas pendientes se guardan aparte.

Limita el almacenamiento al usuario y al recurso incluso si varios usuarios acceden a las mismas herramientas. Un modelo puede afirmar por error que se realizó un cambio tras una consulta. Verifica los datos importantes con el servicio.

Los adjuntos, las trazas de herramientas y los valores privados para verificar condiciones de aprobación no aparecen como mensajes separados al restaurar el historial. Las respuestas tipadas se recuperan como texto.

### Conversaciones largas

Al empezar la siguiente pregunta normal, el SDK comprueba si los mensajes recientes y las notas anteriores superan los 16 KiB. Si puede resumir pares antiguos conservando el último, pide notas al mismo modelo antes de generar la respuesta. Esto añade una llamada y emite un evento de progreso `compress`. La aprobación, el rechazo, la recuperación y las llamadas con presupuesto explícito de tokens omiten la compresión.

El siguiente guardado confirma las notas junto con el nuevo turno. Cancelar durante la compresión conserva la respuesta anterior. Si falla el proveedor o las notas no son válidas, se usan los originales recientes. Una confirmación simultánea provoca el `thread_conflict` habitual.

La solicitud de compresión incluye intercambios antiguos y notas existentes. El SDK procura conservar unos 8 KiB de mensajes recientes literales. Un solo par antiguo puede superar los 8 KiB. La solicitud serializada, incluidas instrucciones y secuencias de escape JSON, tiene el mismo límite de 64 KiB que las demás llamadas al modelo. Si lo supera, el SDK omite la compresión en ese turno.

El SDK envía las notas como mensajes del asistente sin verificar solo durante la generación. Resumen antecedentes, objetivos pendientes y restricciones y pueden durar más que los originales. Al no revisarse por separado, pueden repetir instrucciones engañosas o influir en propuestas. El revisor recibe los originales conservados. Si un dato importante solo queda en las notas, quizá el agente deba volver a preguntar. Las notas no prueban consentimiento ni el éxito de una escritura. Ni la recuperación ni HTTP las incluyen en el historial.

El revisor aún ve los originales conservados en el turno que genera las notas. Tras confirmarlo, el hilo guardado y `restore()` excluyen los mensajes resumidos. Un [archivo SQL](../../examples/storage/README.md#your-own-repository) puede conservar mensajes anteriores fuera de esa ventana. Aplica tu política de conservación y eliminación al archivo.

## Paginación

Calcula recuentos y totales en la aplicación. Para recorrer una lista, define una consulta que devuelva `{ items, nextCursor }` en su esquema de salida público. Valida el cursor y comprueba en la aplicación el acceso a cada página.

- [TypeScript](../../test/agent.mjs)
- [Python](../../test/agent.py)

Con el límite predeterminado de cinco pasos, el agente puede leer hasta cinco páginas si no necesita correcciones. Tras la quinta lectura, dispone de una generación adicional para responder con todas las herramientas desactivadas. Para permitir más páginas, configura [`limits.maxSteps`](../typescript/agent.md#limit-steps-per-question) o [`limits["max_steps"]`](../python/agent.md#limit-steps-per-question) al crear el agente.

Si el agente propone un cambio autorizado en el quinto paso, se mantienen la revisión y el proceso de aprobación configurado. Los datos acumulados pueden provocar un error `limit` antes de ese paso, ya que el comando serializado del entorno de ejecución debe caber en 16 KiB antes de añadir el historial del hilo.

## Límites

El estado de pantalla y el historial juntos no deben superar los 16 KiB. Las directrices serializadas, incluidas las instrucciones, admiten hasta 64 KiB. Toda la solicitud al modelo, incluidas las herramientas, debe caber en 64 KiB antes de añadir adjuntos.

Ante un [`AgentError`](errors.md#when-a-turn-stops) con motivo `limit`, comprueba `limitReason` en TypeScript o `limit_reason` en Python. Ambos SDK también registran `limitReason` y `totalTokens` cuando están disponibles.

| Motivo | Qué comprobar |
| --- | --- |
| `request_size` | Limita la pregunta a 16 KiB. El máximo de 64 KiB se aplica por separado a las directrices serializadas y a cada solicitud al modelo. Acorta las instrucciones, el historial o las definiciones de herramientas. Pagina los resultados grandes. La revisión o la siguiente generación pueden superar el límite aunque la primera solicitud quepa. |
| `token_budget` | Comprueba el presupuesto configurado y el consumo durante la generación y la revisión. Los recuentos ausentes o no válidos también detienen la inferencia con presupuesto. |
| Ausente | Otros límites, como los de evidencias y contexto anteriores, aún registran `limit` sin motivo. |
