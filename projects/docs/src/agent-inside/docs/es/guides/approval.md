---
title: "Aprobación"
sourceRevision: bb1caeee648a44abd4712f17a32611d1be68ec4be70332ce19d175fdfeb8b6ef
---

## ¿Quién pide la confirmación?

| Forma de invocar la acción | Qué ocurre |
| --- | --- |
| Llamada directa | El manejador se ejecuta de inmediato. Tu aplicación obtiene antes las aprobaciones necesarias. |
| Llamada directa en modo de vista previa | Si falta el hash o no coincide, se devuelve una vista previa. Si coincide, el manejador se ejecuta sin generar otra vista previa. |
| Agente o MCP | El SDK guarda una oferta. Tu aplicación pide al cliente que decida. Al aprobar, el SDK vuelve a comprobar las condiciones. |

Tras validar la entrada, el SDK calcula `hash` aplicando SHA-256 al array JSON `[toolId, normalizedInput]`.

Un formulario que llama a `agent.run(proposal)` usa la aprobación en el hilo incluso sin modelo.

## Aprobación en el hilo

Un cliente tiene una reserva para dos.

| Qué ocurre | Qué ve el cliente | Comensales guardados |
| --- | --- | --- |
| «¿Cuánto costaría para cuatro?» | Presupuesto de 20.000 ¥ | 2 |
| «Cambia mi reserva a cuatro». | Una oferta para revisar | 2 |
| El cliente confirma y el servicio guarda el cambio | Comprobante del cambio | 4 |

## Qué aprueba el usuario

Muestra el destino, los cambios, las advertencias y el vencimiento de cada oferta del hilo. Las ofertas caducan a los 15 minutos. Rechazar una oferta la cierra sin enviar una solicitud de escritura.

Usa el ID del hilo para volver a abrir la conversación. Envía la decisión con el ID de acción de **la oferta en pantalla**.

<a id="when-a-request-is-conditional"></a>
<a id="when-the-price-changes"></a>

## Solicitudes condicionales y cambios de precio

Ante «Cancela solo si me devuelven todo», continúa únicamente si la vista previa confirma un reembolso íntegro. Vuelve a comprobarlo en la transacción de escritura.

Supón que el precio para cuatro sube de 20 000 ¥ a 22 000 ¥ mientras el cliente decide.

- **Aprobación en el hilo.** El SDK vuelve a generar la vista previa y compara la revisión, el resumen, los cambios y las advertencias. Muestra la nueva oferta y solicita de nuevo la aprobación con el nuevo ID de acción.
- **Vista previa directa.** Tu servicio comprueba la revisión aprobada al confirmar la escritura. Si cambiaron las condiciones, muestra el nuevo presupuesto y vuelve a pedir la aprobación.

[Implementación en TypeScript](../typescript/approval.md) · [Implementación en Python](../python/approval.md)

## MCP

Guarda el ID del hilo antes de pedir una decisión. Muestra la oferta completa en una interfaz de confianza de la aplicación. Si cambian las condiciones, restaura el hilo original en tu aplicación para mostrar la nueva oferta y obtener otra decisión.

Durante la confirmación no se ejecuta ningún modelo. Un rechazo devuelve un comprobante de rechazo. MCP solo recibe el estado y el texto público del comprobante de la decisión.

[Servidor TypeScript](../typescript/mcp.md#approve-a-change-in-the-host) · [Servidor Python](../python/mcp.md#approve-a-change-in-the-host)

<a id="what-the-host-guarantees"></a>

## Lista de comprobación para producción

### Todos los cambios

- **Acceso.** Reconstruye el contexto autenticado en cada llamada. Limita el servicio y los datos almacenados al titular y al recurso originales.
- **Confirmación de la escritura.** En una sola transacción, vuelve a comprobar los permisos y la revisión aprobada y evita escrituras duplicadas mediante el ID de acción o el ID de envío de tu aplicación. Indica el éxito solo tras confirmar la transacción. El SDK valida el resultado con el esquema de salida.
- **Recuperación.** Devuelve `{"status":"version_conflict"}` solo si no se escribió nada. Si el resultado es incierto, lanza un error. Para llamadas directas, verifica el comprobante del servicio por ID de envío. Para agentes y MCP, [restaura el hilo original](recovery.md#restore-the-operation).

### Agentes y MCP

- **Almacenamiento.** Usa almacenamiento persistente con un bloqueo exclusivo por hilo compartido entre todos los procesos de trabajo. Cada escritura debe confirmarse antes de devolver el control, incluido el registro del derecho a ejecutar la operación antes del envío. Los ejemplos de SQLite separan el bloqueo de la transacción de datos.
- **Versionado.** Cambia la versión del contrato si cambia el significado de una operación guardada. MCP usa la versión del servidor. Si no coincide, se devuelve `thread_conflict`. Resuelve los cambios pendientes con la versión original.
- **Aprobación en MCP.** Recoge la decisión del usuario autenticado en el host. Los argumentos de la herramienta y la solicitud de información por MCP no bastan para acreditar la aprobación.
- **Desconexiones de MCP.** Restaura el hilo con las mismas herramientas, el mismo titular, el mismo almacenamiento y la misma versión del contrato. Repetir `tools/call` crea una oferta independiente.
