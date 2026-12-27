---
title: "Errores y cancelación"
sourceRevision: 1badf9ce18e7575e173758543562d27bb55accc9e916a8d5d89755efb15c828f
---

Captura las excepciones de las herramientas donde tu aplicación llama al SDK. Las consultas, la vista previa inicial, su recálculo en el momento de la aprobación y las escrituras pueden lanzar excepciones. La aplicación decide si vuelve a intentarlo.

Usa `VersionConflictError` de `@agent-inside/core` o `agent_inside` solo si la revisión aprobada ha quedado obsoleta y la aplicación ha confirmado que no escribió nada. En una acción gestionada, el SDK convierte esta excepción del controlador de escritura en `not_executed`. Las llamadas directas con `preview: false` o `preview=False` propagan la excepción al código que las invoca. La validación de la salida puede fallar después de una escritura. Comprueba la operación original antes de reintentarla.

## Cuando se detiene un turno

Captura `AgentError` de `@agent-inside/core` o `agent_inside` y examina `reason`. Los mensajes de excepción orientan a los desarrolladores. Su redacción puede cambiar, así que basa las decisiones en los campos. Las excepciones de la aplicación y la cancelación se propagan por separado. Si recibes `outcome_unknown`, comprueba la escritura original.

| Campo de la excepción | Tipo | Disponibilidad |
| --- | --- | --- |
| `reason` | string | Siempre. Consulta la siguiente tabla. |
| `limitReason` (Python `limit_reason`) | string | Detalle opcional de `limit`, con el valor `request_size` o `token_budget`. |

| Motivo | Recuperación |
| --- | --- |
| `thread_conflict` | Comprueba el alcance del acceso de quien realiza la llamada y el ID del hilo. Los guardados simultáneos también pueden provocar conflictos. Para cambiar una reserva, restaura la última propuesta o el último comprobante antes de pedir otra decisión. |
| `limit` | Examina `limitReason` (en Python, `limit_reason`) si está presente. [Reduce la solicitud o ajusta el presupuesto](context.md#limits). |
| `max_steps` | Acota la pregunta o reduce el número de consultas. Repetir la misma solicitud puede volver a alcanzar el límite de pasos. |
| `error` | Examina el registro del turno, la respuesta del proveedor y el esquema de salida. Verifica cualquier posible escritura antes de volver a intentarlo. |

## Cancelación

Interrumpe la solicitud de TypeScript con un `AbortSignal` o cancela la tarea de Python. Las lecturas y las vistas previas asíncronas deben transmitir la señal o dejar que se propague `asyncio.CancelledError`. El trabajo síncrono no se puede interrumpir en mitad de una llamada.

El entorno de ejecución obtiene primero el control de las escrituras aprobadas y de las inmediatas que se realizan a través de un agente o de MCP. Cancelar antes de que el entorno obtenga el control impide la ejecución. Si la cancelación llega mientras se guarda la reserva de escritura, el entorno finaliza ese paso y registra `not_executed` si se detuvo la escritura. Una vez iniciada la escritura reservada, el entorno continúa la ejecución e intenta guardar el comprobante aunque se desconecte el cliente. Si tienes el ID del hilo, restáuralo para comprobar el resultado.

Al llamar directamente a una función de acción con `preview: false` o `preview=False` se omite la reserva de escritura. La cancelación puede interrumpir la llamada y el SDK no guarda ningún comprobante. Consulta el servicio con el ID de solicitud de tu aplicación antes de volver a intentarlo.

## Cuando se desconoce el resultado

El SDK devuelve el estado `outcome_unknown` cuando ha guardado el hilo antes de iniciar una escritura pero no puede confirmar su resultado. Trata este estado del resultado por separado de `AgentError.reason`.

Usa el ID recuperado, `actionId` (TypeScript) o `action_id` (Python), para buscar la escritura en el servicio original dentro del ámbito autenticado. El ID identifica una operación con ejecución reservada incluso si el agente o MCP omitió la vista previa. No demuestra que la operación se haya aprobado. Si falta el comprobante, el resultado sigue siendo incierto. Aunque el número de personas coincida con el solicitado, eso no demuestra que la escritura original se completara con éxito.

- Si el servicio confirma la escritura, muestra el comprobante y vuelve a cargar la reserva.
- Si el servicio garantiza que la escritura original nunca podrá hacerse efectiva, puedes volver a pedir la aprobación.
- Si el resultado sigue siendo incierto, espera antes de reenviar la solicitud y pide a un operador que investigue. Reenviarla en otro hilo crea un ID de propuesta nuevo y puede aplicar el cambio dos veces.

Al reenviar la misma decisión, es posible que recibas el último resultado. Las decisiones obsoletas o contradictorias no pueden provocar una escritura. Al guardar el siguiente turno se sustituye la última decisión, así que compara el ID recibido con el de la propuesta original.

Consulta las guías de aprobación para saber cómo gestionar cada estado restaurado.

- [TypeScript](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [Python](../python/approval.md#recover-when-no-response-arrives-after-approval)
