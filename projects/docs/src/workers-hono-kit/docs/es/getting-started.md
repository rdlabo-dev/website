---
title: "Primeros pasos"
sourceRevision: "8be3ec9d53ccfc01cd119064d7e4d732b1959f192b4fcdf92351ee72e5147d2c"
---
# @rdlabo/workers-hono-kit

Los componentes compartidos de Hono para las API de Cloudflare Workers incluyen ETags débiles, validación y cuerpos de errores basados en NestJS, middleware de autenticación de Firebase, ayudas de AWS, conexión con AI Gateway, Stripe, KV, colas, funcionalidades en tiempo real y contratos fuera de línea.

[Pruebe la API de Hono localmente](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/quickstart): envíe una solicitud de estado, verifique su ETag débil y observe la respuesta JSON de ruta faltante. No se necesita ningún cuenta de Cloudflare ni puertos abiertos para esta prueba.

## Instalación

```sh
npm install @rdlabo/workers-hono-kit
```

El paquete es ESM, con declaraciones en TypeScript. Requiere Node.js 20 o posterior para las herramientas necesarias. Stripe está incluido directamente. npm instala los componentes necesarios, como Hono, validación, autenticación, AWS y AI Gateway. Los gestores de paquetes que no configuran automáticamente la instalación de estos componentes deben añadirlos explícitamente.

```sh
npm install hono zod @hono/zod-validator jose aws4fetch ai-gateway-provider
```

Las siguientes dependencias de pares y paquetes opcionales se instalan por separado:

| Función              | Instalación                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Envoltorios de modelos de AI SDK   | `ai`                                                                                                               |
| MySQL y Hyperdrive    | [`@rdlabo/workers-mysql`](https://docs.rdlabo.dev/projects/workers-mysql/docs/readme) y, opcionalmente, `drizzle-orm` |
| Utilidades para zonas horarias de IANA | [`@rdlabo/workers-timezone`](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme)                        |

A partir de la versión `0.12.0`, `/testing` mantiene la compatibilidad con bases de datos estáticas. Todos los consumidores de `/testing`, incluyendo aquellos que utilizan únicamente Firebase o KV fakes, deben instalar `@rdlabo/workers-mysql` y `drizzle-orm`.

La versión `0.12.0` traslada las exportaciones de MySQL a un paquete independiente y al adaptador `/mysql`. Los usuarios existentes deben seguir la [guía de migración de MySQL](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer) antes de actualizar.

## Inicio rápido

Aplicación mínima de Hono con ETags débiles, el cuerpo de error compartido y la respuesta JSON para un error 404, `{ message: 'Cannot METHOD path', error: 'Not Found', statusCode: 404 }`:

```ts
import { Hono } from 'hono';
import { createAppErrorHandler, finalizeResponse, notFoundHandler } from '@rdlabo/workers-hono-kit';

const app = new Hono();

app.use('*', finalizeResponse());
app.onError(createAppErrorHandler());
app.notFound(notFoundHandler);

app.get('/health', (c) => c.json({ ok: true }));

export default app;
```

## Elige un punto de entrada

| Importación                                   | Responsabilidad                                                       |
| ---------------------------------------- | -------------------------------------------------------------------- |
| `@rdlabo/workers-hono-kit`               | Primitivas de HTTP, autenticación, Firebase, AWS, IA, Stripe, KV y colas      |
| `@rdlabo/workers-hono-kit/mysql`         | Adaptador de contenedores Hono para `@rdlabo/workers-mysql`                   |
| `@rdlabo/workers-hono-kit/offline`       | Replicas de cable, cursor, diario y contratos de compatibilidad fuera de línea   |
| `@rdlabo/workers-hono-kit/realtime`      | Utilidades de WebSocket y reintentos para Durable Object                           |
| `@rdlabo/workers-hono-kit/testing`       | Ayudas de autenticación, falsificaciones, configuraciones de Stripe y exportaciones de pruebas de compatibilidad |
| `@rdlabo/workers-hono-kit/db`            | Ruta de compatibilidad obsoleta para `@rdlabo/workers-mysql`            |
| `@rdlabo/workers-hono-kit/business-time` | Ruta de compatibilidad obsoleta para `@rdlabo/workers-timezone`         |

El punto de entrada raíz no carga MySQL, Drizzle ni los módulos de migración exclusivos de Node. Las aplicaciones que utilizan MySQL instalan el paquete independiente, que gestiona `mysql2`. La integración específica de Hono se encuentra en el adaptador `/mysql`.

### Importaciones de compatibilidad obsoletas

Los paquetes `/db`, `/business-time`, y los paquetes relacionados con la base de datos, como `/testing` (que incluyen funciones como `createTestDb`, fakes de base de datos y tipos compartidos de `Database`), tienen etiquetas `@deprecated` en el nivel de símbolo. Estas etiquetas apuntan a los repositorios `@rdlabo/workers-mysql` y `@rdlabo/workers-timezone`. Se recomienda utilizar estos paquetes en el código nuevo. Los alias de compatibilidad mantienen la misma identidad y firmas en tiempo de ejecución; no está previsto su eliminación. Los ayudantes propiedad de Kit, como `reopenGuardedPaymentFailedSet`, `/mysql` `createContainerRuntime`, y los ayudantes de prueba de Firebase/auth/KV/Stripe, no están descontinuados por esta migración.

### Autenticación con proveedores externos (Google y Apple)

Las funciones `verifyGoogleIdentityToken`, `verifyAppleIdentityToken`, `hasFirebaseProviderIdentity` y `createAppleClientSecret` de Root permiten la verificación reutilizable del sujeto OIDC, la comparación de identidades con Firebase y la firma del `client_secret` de Apple. Las aplicaciones conservan la responsabilidad de manejar las respuestas HTTP, la persistencia de datos y el intercambio o revocación de tokens de proveedores.

`hasFirebaseProviderIdentity` espera un payload de token de identificación de Firebase **verificado**. Se debe pasar `requireSignInProvider: true` cuando un endpoint requiera el inicio de sesión a través de ese proveedor (el sujeto está vinculado **y** `firebase.sign_in_provider` coincide con ese proveedor). Deje este valor en `false` (valor por defecto) para verificaciones de enlace/desenlace o endpoints de inicio de sesión combinados que también acepten sesiones establecidas a través de otro proveedor. Esta política pertenece a la aplicación.

```ts
import { hasFirebaseProviderIdentity, verifyGoogleIdentityToken } from '@rdlabo/workers-hono-kit';

// firebaseVerifier es el FirebaseVerifier configurado en la aplicación.
const verifiedFirebaseToken = await firebaseVerifier.verifyIdToken(firebaseIdToken);
const subject = await verifyGoogleIdentityToken(googleIdToken, GOOGLE_CLIENT_IDS);
// iniciar sesión: requiere una sesión activa de Google
if (!hasFirebaseProviderIdentity(verifiedFirebaseToken, 'google.com', subject, true)) {
  return c.json({ error: 'Google identity mismatch' }, 401);
}
// vincular o desvincular: basta con que subject esté presente
// hasFirebaseProviderIdentity(verifiedFirebaseToken, 'google.com', subject)
```

## Documentación

- [HTTP y autenticación](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/http-auth)
- [Capa de datos y migración de MySQL](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer)
- [Trabajo en tiempo real y sin conexión](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/realtime-offline)
- [Pruebas y operaciones](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/testing-operations)
- [Paquetes y referencia de la API](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/api)

<!-- rdlabo-docs-omit -->

**Documentación completa:** [https://docs.rdlabo.dev/projects/workers-hono-kit](https://docs.rdlabo.dev/projects/workers-hono-kit)

Los artefactos candidatos y los controles de publicación están documentados en [Desarrollo](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/development).

## Responsables del mantenimiento

- [rdlabo](https://rdlabo.dev/)

## Licencia

[MIT](./LICENSE) © rdlabo-dev

<!-- /rdlabo-docs-omit -->
