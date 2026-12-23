---
title: "Aprobación"
sourceRevision: 09933a43706dfe39813bcfaf3032ed0387dca4e5249da2f636b638bcb4bdd068
---

## ¿Quién pide la confirmación?

| Forma de invocar la acción | Qué ocurre |
| --- | --- |
| Función, formulario, chat o MCP | Por defecto, el SDK guarda una oferta y vuelve a comprobar las condiciones cuando el cliente la aprueba. |
| El anfitrión establece `preview: false` o `preview=False` | El manejador se ejecuta sin oferta, revisión aprobada ni ID de aprobación. El anfitrión se encarga de la confirmación y evita duplicados. |

Establece esta opción solo en código de confianza de la aplicación. Nunca la copies del cuerpo de la solicitud ni de la salida del modelo. Se aplica a todas las acciones disponibles en esa ejecución o registro MCP. Comprueba la identidad, los permisos y las condiciones de negocio que puedan cambiar dentro de la transacción de escritura.

Usa [TypeScript](../typescript/approval.md#request-approval-from-a-form) o [Python](../python/approval.md#request-approval-from-a-form) para solicitar aprobación desde un formulario existente sin modelo.

## Aprobación en el hilo

Un cliente tiene una reserva para dos. Una consulta de precio responde a su primera pregunta. La acción prepara la oferta con las mismas reglas de precios.

| Qué ocurre | Qué ve el cliente | Comensales guardados |
| --- | --- | --- |
| «¿Cuánto costaría para cuatro?» | Presupuesto de 20.000 ¥ | 2 |
| «Cambia mi reserva a cuatro». | Una oferta para revisar | 2 |
| El cliente confirma y el servicio guarda el cambio | Comprobante del cambio | 4 |

## Qué aprueba el usuario

En cada oferta del hilo, muestra el objeto del cambio, los cambios, las advertencias y la caducidad. Por defecto, las ofertas caducan a los 15 minutos. El anfitrión puede cambiar el plazo en cada ejecución en [TypeScript](../typescript/approval.md#set-the-approval-window) o [Python](../python/approval.md#set-the-approval-window). Rechazar una oferta la cierra sin enviar una escritura.

Actualiza todos los procesos que puedan reabrir un hilo antes de personalizar el plazo. Los entornos de ejecución anteriores rechazan las ofertas pendientes que incluyen el nuevo campo de duración. Deja la opción sin definir para mantener el formato de almacenamiento actual.

Usa el ID del hilo para volver a abrir la conversación. Envía la decisión con el ID de acción de **la oferta en pantalla**.

### Actualizar integraciones existentes

Los nuevos ID de acción son cadenas opacas (actualmente de 76 caracteres) que contienen el ID del hilo. Usa columnas de texto para las claves de idempotencia y los comprobantes, comprueba los límites de longitud de los sistemas posteriores y excluye los ID de los registros. Ningún ID de hilo o acción concede acceso. Antes de cargar una fila, limita el almacenamiento al propietario autenticado y al recurso. Pasa ese almacenamiento en cada solicitud. Para acciones MCP, configura una fábrica que lo derive del contexto de confianza del solicitante. Compartir un almacén sin delimitar entre usuarios puede exponer el historial y las aprobaciones.

<a id="when-a-request-is-conditional"></a>
<a id="when-the-price-changes"></a>

## Solicitudes condicionales y cambios de precio

Ante «Cancela solo si me devuelven todo», continúa únicamente si la vista previa confirma un reembolso íntegro. Vuelve a comprobarlo en la transacción de escritura.

Supón que el precio para cuatro sube de 200 a 220 dólares mientras el cliente decide.

El SDK repite la vista previa y compara la revisión, el resumen, los cambios y las advertencias. Muestra la nueva oferta y vuelve a pedir una decisión con el nuevo ID de acción.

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
- **Versionado.** Cambia la versión del contrato cuando cambie el significado de una operación almacenada. MCP usa la versión del servidor. Una discrepancia genera una excepción. Si hay un registrador de turnos configurado, indica `thread_conflict`. Resuelve los cambios pendientes con la versión original.
- **Aprobación en MCP.** Recoge la decisión del usuario autenticado en el host. Los argumentos de la herramienta y la solicitud de información por MCP no bastan para acreditar la aprobación.
- **Desconexiones de MCP.** Restaura el hilo con las mismas herramientas, el mismo titular, el mismo almacenamiento y la misma versión del contrato. Repetir `tools/call` crea una oferta independiente.
