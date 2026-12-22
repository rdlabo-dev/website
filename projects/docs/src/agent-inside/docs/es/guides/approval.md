---
title: "Aprobación"
sourceRevision: 2469deb5969fb71c2ce235a9bd4d4dd7778d8b56a582d64f737ec777b62d43b6
---

Un cliente con reserva para dos pregunta cuánto costaría cenar cuatro personas. El [ejemplo de reserva](../../test/booking.ts) usa la misma función de precios para presupuestar y modificar.

| Qué ocurre | Qué ve el cliente | Comensales guardados |
| --- | --- | --- |
| «¿Cuánto costaría para cuatro?» | Presupuesto de 20.000 ¥ | 2 |
| «Cambia mi reserva a cuatro». | Una oferta para revisar | 2 |
| El cliente confirma y el servicio guarda el cambio | Comprobante del cambio | 4 |

## Qué aprueba el usuario

Muestra la vista previa completa con destino, cambios, advertencias y caducidad. El entorno da al cliente 15 minutos para decidir. El rechazo cierra la oferta sin ejecutarla.

El ID del hilo identifica la conversación. El ID de acción identifica **la oferta en pantalla**. Envía ese ID con la decisión. Consultar la oferta más reciente al hacer clic podría aplicar la decisión a condiciones distintas.

## Solicitudes condicionales

Ante «Cancela solo si me devuelven todo», comprueba el reembolso actual en la vista previa. Detente si es desconocido o parcial aunque el revisor acepte la solicitud. Repite la comprobación en la transacción de escritura por si las condiciones cambiaron desde la última vista previa.

## Si cambia el precio

Supón que sube el precio mientras está abierta la pantalla de confirmación. Al aprobar se repite la vista previa y se comparan revisión, resumen, cambios y advertencias. Si difieren las condiciones, muestra la oferta nueva y espera otra decisión.

## Garantías del host

- **Acceso.** Reconstruye el contexto autenticado en cada llamada. Limita servicio y almacén al propietario y la reserva originales aunque cambie la pantalla.
- **Almacenamiento.** Proporciona bloqueo exclusivo del hilo y almacenamiento persistente. Cada guardado debe confirmarse antes de volver, incluido el registro del derecho a ejecutar la operación antes del envío. Los ejemplos de SQLite separan el bloqueo de la transacción de datos.
- **Versionado.** Cambia la versión del contrato si cambia el significado de una operación guardada.
- **Confirmación de la transacción.** En una operación atómica comprueba los permisos actuales, verifica la revisión aprobada y garantiza que el ID de acción sea único. Indica éxito solo tras confirmar la transacción. El SDK valida el resultado con el esquema de salida.

Devuelve `{status: "version_conflict"}` solo si el servicio ha descartado cualquier efecto. Lanza un error ante un resultado incierto y [verifica el comprobante original](recovery.md).

[Implementación en TypeScript](../typescript/approval.md) · [Implementación en Python](../python/approval.md)

## MCP

Registra el ID del hilo antes de esperar una decisión. Muestra la oferta completa en una interfaz de confianza de la aplicación. Los argumentos de la herramienta y la recogida de datos por MCP por sí solos no acreditan la aprobación del usuario autenticado.

La confirmación no ejecuta ningún modelo. El rechazo devuelve un comprobante de rechazo. Para la decisión solo se transmiten por MCP el estado y el texto público del comprobante.

La versión del servidor identifica el contrato guardado. Si no coincide se devuelve `thread_conflict`. Resuelve los cambios pendientes con la versión original. Tras una desconexión **no repitas `tools/call`**. Otra llamada crea una oferta distinta. [Recupera el hilo original](recovery.md#restore-the-operation) con las mismas herramientas, propietario, almacenamiento y versión del contrato.

[Servidor TypeScript](../typescript/mcp.md#approve-a-change-in-the-host) · [Servidor Python](../python/mcp.md#approve-a-change-in-the-host)
