---
title: "Contexto y límites"
sourceRevision: 3458775c6ccb8d0e4069ee5340a24693aa7e6b33545d08fb52f91ffb34c2d12d
---

| Campo | Qué pasar | ¿Visible para el modelo y el revisor? |
| --- | --- | --- |
| `context` | Servicios y permisos del solicitante actual | No, salvo que los devuelva tu herramienta |
| `ephemeral` | Datos públicos de este turno, como el restaurante elegido | Sí |
| `instructions` | Reglas de confianza como «Indica precios en JPY» | Sí |

Consulta el [ejemplo de TypeScript para compartir el estado de la pantalla](../typescript/agent.md#give-the-model-information-from-your-app) y el [ejemplo de Python para controlar el acceso](../python/tools.md#2-pass-app-data-through-context).

## Historial de conversación

Usa el mismo almacenamiento e ID de hilo para continuar una conversación en [TypeScript](../typescript/agent.md#run-the-agent), [Python](../python/agent.md#run-the-agent) o por [HTTP](http.md). Una consulta puntual sin almacenamiento no crea un hilo.

Define `context`, `instructions` y `ephemeral` en cada turno que los necesite. Para HTTP, hazlo en el servidor al llamar a `handle`. El SDK no guarda estos campos en el historial. La información visible para el modelo puede reaparecer en respuestas o llamadas propuestas.

El SDK guarda los mensajes nuevos completos aunque el último turno supere el límite del historial. Empezando por el último intercambio, `restore()` selecciona tantos pares completos como quepan en 16 KiB y los devuelve en orden cronológico. Mide el array JSON compacto en UTF-8 con los campos `role` y `content` de cada mensaje. Los mensajes breves dejan espacio para más turnos. El límite solo afecta a ese array, no al resto de la respuesta HTTP.

Los resultados de herramientas y cursores no se transfieren automáticamente, salvo el último comprobante de un cambio. El SDK puede conservarlo aunque el historial siga superando los 16 KiB tras quitar la pregunta. Las propuestas pendientes se guardan aparte.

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

Cada turno admite cinco generaciones. Tras cuatro lecturas de páginas queda una para responder si no hubo correcciones. La última solo ofrece cambios autorizados. Si el modelo insiste en leer, se detiene con `max_steps` antes de la revisión o ejecución. Un cambio propuesto aún puede revisarse y previsualizarse para su aprobación humana. Los datos acumulados pueden alcanzar `limit` antes porque el comando serializado debe caber en 16 KiB antes de adjuntar el historial del hilo.

## Límites

El estado de pantalla y el historial juntos no deben superar los 16 KiB. Las directrices serializadas, incluidas las instrucciones, admiten hasta 64 KiB. Toda la solicitud al modelo, incluidas las herramientas, debe caber en 64 KiB antes de añadir adjuntos.

Ante un [`AgentError`](errors.md#when-a-turn-stops) con motivo `limit`, comprueba `limitReason` en TypeScript o `limit_reason` en Python. Ambos SDK también registran `limitReason` y `totalTokens` cuando están disponibles.

| Motivo | Qué comprobar |
| --- | --- |
| `request_size` | Limita la pregunta a 16 KiB. El máximo de 64 KiB se aplica por separado a las directrices serializadas y a cada solicitud al modelo. Acorta las instrucciones, el historial o las definiciones de herramientas. Pagina los resultados grandes. La revisión o la siguiente generación pueden superar el límite aunque la primera solicitud quepa. |
| `token_budget` | Comprueba el presupuesto configurado y el consumo durante la generación y la revisión. Los recuentos ausentes o no válidos también detienen la inferencia con presupuesto. |
| Ausente | Otros límites, como los de evidencias y contexto anteriores, aún registran `limit` sin motivo. |
