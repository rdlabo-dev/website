---
title: "Pruebas y operaciones"
sourceRevision: "39493fcf5bc68faf5f4d6309f9050b7749cf90ae34e620bb0d4381a0e61d689b"
---
# Pruebas y operaciones

Pruebe los ayudantes, el procesamiento en lotes, las CLI operativas y los límites de confianza en las aplicaciones Hono Workers.

## Punto de entrada para pruebas

`@rdlabo/workers-hono-kit/testing` nunca se carga en el código de producción. Sus ayudas de base de datos son versiones obsoletas de las funciones compatibles de `@rdlabo/workers-mysql/testing`. Por otro lado, los falsos de Firebase, HTTP, Stripe, KV y Queue permanecen en el kit Hono.

| Utilidad                                                          | Uso                                                                   |
| --------------------------------------------------------------- | --------------------------------------------------------------------- |
| `createTestDb()`                                                | Crea una base de datos de prueba a partir de migraciones de Drizzle.                       |
| `FakeFirebaseVerifier`                                          | Verifica tokens de Firebase registrados en memoria.                          |
| `createPoolDatabase()` / `createNoopDatabase()`                 | Proporciona implementaciones de bases de datos para pruebas.                           |
| `authHeaders()` / `registerFirebaseToken()` / `provisionUser()` | Prepara pruebas de rutas que requieren autenticación.                                    |
| `configurableFake()`                                            | Cree un falso parcial que fallen explícitamente en los miembros que no están configurados adecuadamente. |
| `fakeKv()` / `fakeQueue()`                                      | Utiliza implementaciones de prueba en memoria de los enlaces de Workers.                                  |
| Fábricas de datos de prueba para Stripe                                        | Cree eventos, sesiones, suscripciones, precios e intentos de tipo mecanografiado.    |

Dado que `/testing` reexporta estáticamente las ayudas de DB, todos los consumidores de `/testing` deben instalar `@rdlabo/workers-mysql` y `drizzle-orm`. Esto también se aplica a aquellos que consumen ayudas que no sean de DB.

## Colas

`sendInChunks()` limita el envío a colas para respetar el máximo de subsolicitudes de Workers. `processBatch()` procesa el lote de mensajes secuencialmente para que haya como máximo una subsolicitud en curso. Si un error está marcado expresamente con `queueDisposition: 'discard'`, se confirma la recepción del mensaje. Los demás fallos provocan un reintento. `createQueueErrorHandler()` añade registros y permite informar del último intento.

## CLI de operaciones

El Hono kit publica comandos para sincronizar las credenciales de desarrollo en AWS, verificar la distribución de subpeticiones, monitorear los paquetes en tiempo real y consultar las métricas de los objetos duraderos. El ajuste de base de datos está gestionado por el comando `workers-mysql-db-baseline`; el antiguo comando `workers-hono-kit-db-baseline` se delegó a este comando durante el período de compatibilidad. Es necesario ejecutar el comando CLI que viene con la versión instalada antes de cambiar la infraestructura.

## Límites de confianza

AWS, Firebase, AI Gateway, Stripe y los clientes de base de datos son configurados por la aplicación que los consume. No se deben colocar credenciales específicas del dominio, esquemas o políticas de autorización dentro del kit compartido. Se debe utilizar `createRolePolicy()` únicamente para la creación de roles y la asignación de permisos; la aplicación sigue teniendo el control sobre sus propios roles y permisos.

## Siguiente paso

Consulte [Testing APIs](./api-testing.md) para obtener información sobre las tablas de exportación, [CLI](./cli.md) para detalles de las órdenes, o [API](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/api) para conocer el mapa completo del paquete.
