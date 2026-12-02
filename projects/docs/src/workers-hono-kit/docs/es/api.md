---
title: "API"
sourceRevision: "4a34d16b06a8bbf30748b57cf908d6f0167c55c183257849dad0cbb9fbc35c6d"
---
Mapa de punto de entrada público para `@rdlabo/workers-hono-kit` v0.13.1, así como los paquetes independientes de MySQL y timezone.

#### `module` @rdlabo/workers-hono-kit

Utilidades de Hono y de infraestructura compatibles con Workers. No requieren MySQL en tiempo de ejecución.

Las funciones de exportación de Social Auth incluyen `verifyGoogleIdentityToken`, `verifyAppleIdentityToken`, `hasFirebaseProviderIdentity` y `createAppleClientSecret`. También incluyen `AppleClientSecretConfig`, `APPLE_IDENTITY_ISSUER` y `GOOGLE_IDENTITY_ISSUERS`. La verificación del token de identidad devuelve el sujeto del proveedor, después de verificar la firma, el emisor, el público y la fecha de vencimiento. `hasFirebaseProviderIdentity` solo inspecciona un payload Firebase ya verificado; no verifica el JWT de Firebase. Para más información sobre la política de inicio de sesión, consulte [Social Auth](/docs/getting-started).

`FirebaseVerifier` permite consultar cuentas con `getUser`, `getUsers` y `getUserByEmail`. `IdentityToolkit` proporciona los métodos equivalentes `lookup`, `lookupMany` y `lookupByEmail`. `FirebaseUserRecord` contiene `uid` y los campos opcionales `email` y `disabled`. También se devuelven las cuentas deshabilitadas para que la aplicación decida cómo tratarlas. Si el usuario no existe, se devuelve `null` o se omite de los resultados por lotes. Los fallos del proveedor lanzan una excepción. Consulta [HTTP y autenticación](/docs/http-auth).

#### `module` @rdlabo/workers-mysql

Capa de datos principal de Workers para MySQL y Hyperdrive.

#### `module` @rdlabo/workers-mysql/drizzle

Configuración opcional de Drizzle y columnas JST.

#### `module` @rdlabo/workers-mysql/migrations

Utilidades de migración en Node.js y de creación de una base de referencia para proyectos existentes.

#### `module` @rdlabo/workers-mysql/testing

Base de datos MySQL/Drizzle local y dobles de prueba.

#### `module` @rdlabo/workers-timezone

Conversiones de fechas del calendario, fechas y horas conforme a IANA.

#### `module` @rdlabo/workers-hono-kit/mysql

Adaptador de contenedores Hono para el paquete MySQL.

#### `module` @rdlabo/workers-hono-kit/db

Reexportación del paquete MySQL para compatibilidad, actualmente obsoleta.

#### `module` @rdlabo/workers-hono-kit/business-time

Se ha descontinuado la compatibilidad con la exportación; se requiere `@rdlabo/workers-timezone`.

#### `module` @rdlabo/workers-hono-kit/offline

Conversores de métodos REST/DB independientes de la tabla y ayudantes de replicación de cables.

#### `module` @rdlabo/workers-hono-kit/realtime

Utilidades de WebSocket y reintentos para Durable Object.

#### `module` @rdlabo/workers-hono-kit/testing

Base de datos de prueba con Drizzle, implementaciones simuladas, datos y dobles de enlaces.

Consulte [Data Layer](/docs/data-layer), [Realtime and Offline](/docs/realtime-offline) y [Testing and Operations](/docs/testing-operations) para obtener información sobre cómo utilizar estos componentes.
