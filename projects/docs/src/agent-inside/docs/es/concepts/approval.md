---
title: "Aprobación"
sourceRevision: 67e244290b19c1ccc51ed8075fdea5dc8363521e4d470539e8dd2c82d64cd92b
---

Un cliente pide cambiar una reserva de dos a cuatro personas. Muestra el nuevo número de comensales, el precio total, la caducidad y las advertencias. Permite al cliente confirmar o rechazar la oferta mostrada.

El ID del hilo identifica la conversación. El ID de acción identifica esta oferta concreta. Vincula la decisión al ID mostrado. Nunca cargues uno más reciente al hacer clic el cliente.

## Garantías del host

- Usa un contexto autenticado actualizado en cada llamada. Limita almacén y servicio al cliente autorizado y al recurso. Un ID y una lista de herramientas coincidente no acreditan identidad.
- Una acción requiere bloqueo exclusivo del hilo, almacenamiento persistente y versión del contrato. Cámbiala cuando cambie el significado de una operación guardada. Cada guardado debe confirmarse antes de volver, aunque falle otro paso después. Las pruebas de SQLite separan bloqueo y transacción de datos. Antes de enviar la acción, deja constancia en el almacenamiento persistente de que ya se ha asumido su ejecución.
- Muestra la interrupción completa con advertencias y caducidad. El entorno fija un plazo de 15 minutos. Al aprobar se repite la vista previa y se comparan revisión, resumen, cambios y advertencias. Si cambian las condiciones se requiere otra interrupción. Rechazar cierra la oferta sin ejecutarla.
- El servicio de negocio debe comprobar autorización vigente y revisión esperada y garantizar la unicidad del ID de acción de forma atómica. Una devolución de llamada satisfactoria debe implicar un cambio confirmado. Devuelve `{status: "version_conflict"}` solo si el servicio ha descartado cualquier efecto. Otros fallos ambiguos deben lanzar una excepción. Los resultados correctos se validan con el esquema de salida de la acción.

## Si cambia el precio

Si sube el precio antes de confirmar, la decisión anterior no autoriza el nuevo importe. Muestra las condiciones actualizadas y espera otra decisión. El dictamen del modelo no puede aprobar la oferta.

Mantén el servicio limitado al cliente y reserva originales aunque cambie la pantalla. Si se pierde la respuesta, [recupera la operación original](recovery.md) antes de ofrecer otro cambio.

## MCP

El host guarda el ID del hilo antes de esperar, muestra la oferta completa en una interfaz de confianza y devuelve la decisión del usuario autenticado. Nunca aceptes como aprobación los argumentos de la herramienta ni la mera respuesta a una solicitud de datos del cliente. La confirmación no ejecuta ningún modelo. El rechazo devuelve un comprobante de rechazo. Por MCP solo se transmiten el estado y el texto público del comprobante.

La versión del servidor identifica el contrato guardado. Si no coincide, se devuelve `thread_conflict`. Resuelve los cambios pendientes con la versión original. Tras una desconexión **no repitas `tools/call`**. Otra llamada crea una oferta distinta. Vuelve a abrir el hilo registrado y [verifica el comprobante](recovery.md).

[Servidor TypeScript](../typescript/mcp.md#approve-a-change-in-the-host) · [Servidor Python](../python/mcp.md#approve-a-change-in-the-host)

[Guía de desarrollo](../README.md)
