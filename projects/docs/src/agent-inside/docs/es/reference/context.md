---
title: "Contexto y límites"
sourceRevision: 19165ec902bd6e9beeda22d98771090cafe2f867d6958fdf921fb8bcb9473017
---

| Campo | Qué pasar | ¿Visible para el modelo que responde? |
| --- | --- | --- |
| `context` | Servicios y permisos del solicitante actual | No, salvo que los devuelva tu herramienta |
| `timeZone` / `time_zone` | Zona horaria IANA opcional para la fecha, la hora y el día de la semana locales | Sí, para la generación |
| `ephemeral` | Datos públicos de este turno, como el restaurante elegido | Sí |
| `instructions` | Reglas de confianza como «Indica precios en JPY» | Sí |

Consulta el [ejemplo de TypeScript para compartir el estado de la pantalla](../typescript/agent.md#give-the-model-information-from-your-app) y el [ejemplo de Python para controlar el acceso](../python/tools.md#2-pass-app-data-through-context).

## Hora local

Para responder a «¿Hay mesa para mañana?», configura una sola vez la zona horaria del establecimiento con `createAgent({ model, timeZone: 'Asia/Tokyo' })` o `Agent(model, time_zone="Asia/Tokyo")`. Si omites la opción, no se envía la hora. Si cambia el establecimiento, pasa la misma opción a `run`, a `stream` o al método `handle` del servidor para aplicarla solo a esa pregunta.

El SDK consulta el reloj una vez por pregunta. Cada generación usa la misma fecha y hora locales, el mismo desfase respecto a UTC, el mismo día de la semana y la misma zona horaria. El SDK deja intactos los datos de la pantalla y no guarda la hora por separado en el historial. El modelo puede mencionarla en sus respuestas. Comprueba las fechas de reserva y los plazos en la aplicación antes de confirmar los cambios.

Si la zona es desconocida, se produce un error antes de la inferencia. Python usa `zoneinfo`. Instala `tzdata` si el sistema carece de una base de datos de zonas horarias de IANA, como ocurre en muchas instalaciones de Windows.

## Historial de conversación

Usa el mismo almacenamiento e ID de hilo para continuar una conversación en [TypeScript](../typescript/agent.md#run-the-agent), [Python](../python/agent.md#run-the-agent) o por [HTTP](http.md). Una consulta puntual sin almacenamiento no crea un hilo.

Define `context`, `instructions` y `ephemeral` en cada turno que los necesite. Para HTTP, hazlo en el servidor al llamar a `handle`. El SDK no guarda estos campos en el historial. La información visible para el modelo puede reaparecer en respuestas o llamadas propuestas.

El SDK guarda los mensajes nuevos completos aunque el último turno supere el límite del historial. Empezando por el último intercambio, `restore()` selecciona tantos pares completos como quepan en 16 KiB y los devuelve en orden cronológico. Mide el array JSON compacto en UTF-8 con los campos `role` y `content` de cada mensaje. Los mensajes breves dejan espacio para más turnos. El límite solo afecta a ese array, no al resto de la respuesta HTTP.

Con almacenamiento, el SDK guarda automáticamente las consultas que se completan con éxito en el campo `Message.tools` de los mensajes del asistente. Así, una pregunta de seguimiento puede referirse a un ID de reserva que no figuraba en la respuesta anterior. El modelo que responde tiene acceso a las entradas y salidas anteriores. Estos datos pueden aumentar el consumo de tokens de entrada. No demuestran que un dato siga vigente, que el usuario haya elegido una opción ni que haya permiso para actuar. Si el modelo repite una consulta en otro turno, la herramienta se ejecuta de nuevo. El SDK selecciona las consultas recientes que quepan y luego omite las copias anteriores que coincidan exactamente con una consulta actual. Deja ese espacio libre para evitar que un turno más antiguo desplace otro resultado reciente.

El proveedor de TypeScript y el adaptador de chat de Python encierran los resultados de tipo cadena entre comillas simples en las solicitudes al modelo. Así, en los transportes que envían ambos valores como texto, se distingue un identificador de asiento como `'12'` de una cantidad de `12`. Las comillas y los saltos de línea internos se conservan. Los valores almacenados mantienen el tipo y el contenido originales.

Usa cadenas para los identificadores grandes. TypeScript rechaza los enteros de valor absoluto igual o superior a 2⁵³ en los argumentos de herramientas que genera el modelo y en las respuestas estructuradas. Ambos SDK rechazan las claves de objeto duplicadas en los argumentos sin procesar del modelo y en las respuestas estructuradas. Si un proveedor ya ha descodificado el JSON, solo se pueden comprobar los valores que queden.

Usa números finitos para las mediciones. El SDK se detiene antes de la siguiente llamada al modelo si detecta un valor de consulta no finito o un resultado entero de Python que pierde precisión o cambia de tipo durante la transmisión. Python también rechaza `None` cuando lo devuelve un campo calculado o un serializador personalizado que declara un tipo de retorno numérico, incluso dentro de modelos anidados. Si `None` es válido, declara un tipo de retorno que lo admita. Comprueba en la aplicación las salidas dinámicas y las alternativas ambiguas de los tipos de unión. Python aplica una validación estricta de JSON a los argumentos del modelo, incluidos los campos anidados, las fechas y las enumeraciones. Si la aplicación modifica instancias de modelos de Pydantic existentes, usa `validate_assignment=True` o `revalidate_instances="always"` para hacer cumplir tus restricciones.

El SDK copia `ephemeral` y los adjuntos antes de cargar el hilo. En Python, lo hace cuando se inicia la corrutina `run` o `handle`, o cuando llamas a `stream`. Los cambios en la selección o en los adjuntos se aplican a una nueva solicitud. Mientras se procesa una solicitud, la aplicación aún puede revocar el acceso mediante `context`.

La instantánea conserva las consultas de los últimos cuatro turnos como máximo. Los turnos sin consultas también cuentan. De las consultas idénticas solo se conserva la más reciente. Los datos de consulta tienen un límite de almacenamiento independiente de 16 KiB y, al enviarlos, ocupan el espacio que queda para el diálogo. El SDK puede omitirlos para que quepa la solicitud. Python puede reutilizar un modelo de Pydantic de nivel superior guardado con alias de serialización de campos. Si el esquema o la plataforma actual no permiten validar y serializar una consulta guardada, la conversación puede continuar sin ese grupo de consultas. Los turnos con adjuntos o con `ephemeral` prescinden del historial de consultas. Si el valor absoluto de algún número es igual o superior a 2⁵³, o si la validación modifica los argumentos o añade valores predeterminados omitidos, el SDK no guarda las consultas de ese turno. Una acción pendiente o una escritura también pueden borrar el historial de consultas. Vuelve a comprobar los datos que puedan cambiar y conserva en la aplicación los cursores que necesites.

Si hay una propuesta pendiente o caducada o una escritura de resultado desconocido, `restore()` reserva espacio para la pregunta sin responder antes de seleccionar pares anteriores. Si esa pregunta por sí sola supera los 16 KiB como array JSON de mensajes, el historial devuelto queda vacío. Restaurar el hilo deja intactas la pregunta y la propuesta guardadas.

El SDK guarda por separado el último comprobante de un cambio. Puede conservarlo aunque el historial siga superando los 16 KiB tras quitar la pregunta.

Limita el almacenamiento al usuario y al recurso incluso si varios usuarios acceden a las mismas herramientas. Un modelo puede afirmar por error que se realizó un cambio tras una consulta. Verifica los datos importantes con el servicio.

Los adjuntos, las trazas de herramientas y los valores privados para verificar condiciones de aprobación no aparecen como mensajes separados al restaurar el historial. Las respuestas estructuradas aparecen como texto JSON en el historial. Pasa el esquema de salida original a `restore()` para leer la última respuesta estructurada como valor tipado en `output`.

### Conversaciones largas

Al empezar la siguiente pregunta normal, el SDK comprueba si los mensajes recientes y las notas anteriores superan los 16 KiB. Si puede resumir pares antiguos conservando el último, pide notas al único modelo o al modelo del nivel `routine` antes de generar la respuesta. Esto añade una llamada y emite un evento de progreso `compress`. La aprobación, el rechazo, la recuperación y las llamadas con presupuesto explícito de tokens omiten la compresión.

El siguiente guardado confirma las notas junto con el nuevo turno. Cancelar durante la compresión conserva la respuesta anterior. Si falla el proveedor o las notas no son válidas, se usan los originales recientes. Una confirmación simultánea provoca el `thread_conflict` habitual.

La solicitud de compresión incluye intercambios antiguos y notas existentes. El SDK procura conservar unos 8 KiB de mensajes recientes literales. Un solo par antiguo puede superar los 8 KiB. La solicitud serializada, incluidas instrucciones y secuencias de escape JSON, tiene el mismo límite de 64 KiB que las demás llamadas al modelo. Si lo supera, el SDK omite la compresión en ese turno.

El SDK envía las notas como mensajes del asistente sin verificar solo durante la generación. Resumen antecedentes, objetivos pendientes y restricciones y pueden durar más que los originales. Pueden repetir instrucciones engañosas o influir en propuestas. Si un dato importante solo queda en las notas, quizá el agente deba volver a preguntar. Las notas no prueban consentimiento ni el éxito de una escritura. Ni la recuperación ni HTTP las incluyen en el historial.

Cuando se confirma el turno que genera las notas, el hilo guardado y `restore()` excluyen los mensajes resumidos. Un [archivo SQL](../../examples/storage/README.md#your-own-repository) puede conservar mensajes anteriores fuera de esa ventana. Aplica tu política de conservación y eliminación al archivo.

## Paginación

Calcula recuentos y totales en la aplicación. Para recorrer una lista, define una consulta que devuelva `{ items, nextCursor }` en su esquema de salida público. Valida el cursor y comprueba en la aplicación el acceso a cada página.

- [TypeScript](../../test/agent.mjs)
- [Python](../../test/agent.py)

Con el límite predeterminado de cinco pasos, el agente puede leer hasta cinco páginas si no necesita correcciones. Tras la quinta lectura, dispone de una generación adicional para responder con todas las herramientas desactivadas. Para permitir más páginas, configura [`limits.maxSteps`](../typescript/agent.md#limit-steps-per-question) o [`limits["max_steps"]`](../python/agent.md#limit-steps-per-question) al crear el agente.

Si el agente propone un cambio autorizado en el quinto paso, se mantiene el proceso de aprobación configurado. Los datos acumulados pueden provocar un error `limit` antes de ese paso, ya que el comando serializado del entorno de ejecución debe caber en 16 KiB antes de añadir el historial del hilo.

## Límites

El estado de la pantalla y el diálogo anterior comparten un límite de 16 KiB. El SDK suma al tamaño del diálogo anterior el del objeto JSON compacto en UTF-8 que contiene `ephemeral` y, opcionalmente, la hora local. Las etiquetas del prompt solo cuentan para el límite de la solicitud completa. Si el conjunto supera los 16 KiB, el SDK omite primero las [notas](#long-conversations) y después los intercambios más antiguos. El hilo guardado no cambia. Si ni siquiera cabe el intercambio más reciente, el modelo no recibe la conversación anterior. Si el estado de la pantalla por sí solo supera los 16 KiB, el SDK detiene el turno con `limit`. Las directrices serializadas, incluidas las instrucciones, admiten hasta 64 KiB. Cada solicitud al modelo, incluidas las definiciones de las herramientas, también debe caber en 64 KiB. El SDK mide las opciones serializadas del proveedor o los argumentos del modelo personalizado antes de añadir los adjuntos. El cuerpo HTTP que codifique el proveedor puede ser mayor. Si la solicitud supera los 64 KiB, el SDK omite primero los resultados de consultas guardados. Si aún supera el límite, antes de enviarla puede omitir los esquemas de salida añadidos a las descripciones de las consultas. Conserva los esquemas de entrada, valida cada resultado de consulta y mantiene intactos los esquemas de MCP.

Ante un [`AgentError`](errors.md#when-a-turn-stops) con motivo `limit`, comprueba `limitReason` en TypeScript o `limit_reason` en Python. Ambos SDK también registran `limitReason` y `totalTokens` cuando están disponibles.

| Motivo | Qué comprobar |
| --- | --- |
| `request_size` | Limita la pregunta a 16 KiB. El máximo de 64 KiB se aplica por separado a las directrices serializadas y a cada solicitud al modelo. Acorta las instrucciones, el historial o las definiciones de herramientas. Pagina los resultados grandes. Una generación posterior puede superar el límite aunque la primera solicitud quepa. |
| `token_budget` | Comprueba el presupuesto configurado y el consumo durante la clasificación, la compresión y la generación. Si hay un presupuesto, un total desconocido o no válido también detiene la inferencia. |
| Ausente | Otros límites, como los de evidencias y contexto anteriores, aún registran `limit` sin motivo. |
