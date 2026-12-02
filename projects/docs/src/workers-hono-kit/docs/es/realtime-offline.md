---
title: "Trabajo en tiempo real y sin conexión"
sourceRevision: "ab96a23cfcd7d0663dd1f46c33da9392b5ff8b062c135aec0d095509a839fc4f"
---
# Trabajo en tiempo real y sin conexión

Utilidades WebSocket para Durable Objects y contratos para réplicas sin conexión que no dependen de ninguna tabla concreta. Los esquemas del producto, las estructuras de Zod y las reglas del dominio se definen en la aplicación.

## Tiempo real con Durable Object

Los puntos de entrada raíz y `/realtime` exponen las mismas primitivas de tiempo real:

- La función `configureHibernationAutoResponse()` configura el ping/pong en tiempo de ejecución, sin despertar al JavaScript.
- La función `upgradeHibernationWebSocket()` adjunta el estado antes de aceptar el socket.
- La función `broadcastHibernationWebSockets()` realiza transmisiones a través de los sockets restaurados por `getWebSockets()`.
- `acknowledgeHibernationWebSocketClose()` y `closeHibernationWebSocket()` normalizan el manejo de las conexiones WebSocket al cierre.
- `retryDurableObjectOperation()` solo reintenta los errores marcados como `retryable` que no estén marcados como `overloaded`. Crea un stub nuevo dentro de la operación en cada intento.
- La función `invokeDurableObjectFetch()` preserva el contrato estructurado de respuesta/error para las llamadas DO.

Los analizadores del protocolo WebSocket validan los subprotocolos ofrecidos antes de la actualización.

## Contratos de las réplicas sin conexión

`@rdlabo/workers-hono-kit/offline` no depende de las tablas. Los esquemas de productos, los objetos Zod, las listas de permitidos de columnas públicas, los hash de esquemas y las políticas del dominio permanecen dentro de la aplicación.

`defineRestDbMethodConverter()` es un convertidor que transforma métodos REST puros en tablas correspondientes. Es necesario indicar todas las tablas y columnas representadas, incluyendo las columnas que pueden ser nulas o predefinidas. Se debe omitir el campo `id` que se incrementa automáticamente de la tabla perteneciente al producto, cuando un método de creación no lo requiere intencionalmente.

Las utilidades de representación para el transporte normalizan los valores:

- `toReplicaIsoDatetime()` → UTC ISO-8601
- `toReplicaDateOnly()` → `YYYY-MM-DD` o `null`
- `toTinyIntFlag()` / `fromTinyIntFlag()` → Conversión de booleano a tipo tinyint
- `replicaNowIso(clock?)` → hora actual que se puede inyectar

Los ayudantes de Journal garantizan la cobertura del cursor, la retención de datos, las transacciones de mutación y el comportamiento de rebaseline. Los ayudantes de compatibilidad con Wire permiten que una aplicación acepte huellas dactilares previas explícitas, manteniendo al mismo tiempo una huella dactilar actual canónica.

## Siguiente paso

Continúe en [Pruebas y Operaciones](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/testing-operations), o [API Offline](./api-offline.md) para obtener detalles sobre el conversor y la exportación de datos.
