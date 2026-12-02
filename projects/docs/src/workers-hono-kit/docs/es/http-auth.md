---
title: "HTTP y autenticación"
sourceRevision: "cf585e3d9c0da2d81e5be748898922b3b7efd1e322683a5674f7aeb84b7f2d92"
---
# HTTP y autenticación

Validación, autenticación con Firebase, cuerpos de errores compartidos en NestJS, y finalización de las respuestas para las API de Hono Workers.

## Validación

`validate(target, schema, options?)` adapta un esquema Zod a Hono y devuelve una respuesta de tipo `400` en forma de `ValidationPipe` de NestJS. Utilice `createValidate({ sentry })` para vincular el informe opcional una vez.

```ts
import { createValidate, zNumOptional } from '@rdlabo/workers-hono-kit';
import { z } from 'zod';

const validate = createValidate({ sentry });
const querySchema = z.object({ page: zNumOptional() });

app.get('/items', validate('query', querySchema), async (c) => {
  const query = c.req.valid('query');
  return c.json(await listItems(query.page));
});
```

## Autenticación

`createAuthMiddleware()` lee la cabecera del token, verifica un token de ID de Firebase, resuelve opcionalmente el identificador de usuario de la aplicación y guarda el resultado en el contexto de Hono. Usa `createRemoteFirebaseVerifier(projectId)` para verificar con JWKS remoto en caché o `createServiceAccountVerifier()` si necesitas las operaciones de Identity Toolkit `getUser`, `getUsers`, `getUserByEmail` o `deleteUser`.

`getUser`, `getUsers` y `getUserByEmail` devuelven `FirebaseUserRecord` con `uid` y, opcionalmente, `email` y `disabled`. El kit devuelve también las cuentas deshabilitadas. La aplicación decide si las rechaza. No se recupera la fecha de creación. La búsqueda por correo utiliza la dirección principal y comparte la caché de tokens OAuth con las búsquedas por UID. Si el usuario no existe, se devuelve `null` o se omite del resultado por lotes. Si falla la solicitud HTTP al proveedor, se lanza una excepción, incluso en las búsquedas por UID que antes devolvían un resultado vacío en ese caso.

Se debe mantener la identidad, la reautenticación y los fallos en las credenciales de las características separadamente, utilizando los ayudantes correspondientes para el cuerpo de error “auth-failure”.

## Contratos de errores y enrutamiento

- La función `createAppErrorHandler()` compone la clasificación de fallos en las consultas, la clasificación genérica de mysql2, y el informe opcional.
- La función `createHttpErrorHandler()` asigna `HTTPException` al cuerpo de error en formato JSON compartido.
- `notFoundHandler()` devuelve `Cannot METHOD path` con estado 404.
- La función `normalizeTrailingSlash()` elimina los guiones al final de las cadenas, sin redirigir el contenido de la solicitud. De esta manera, se preserva la estructura original de los cuerpos de las solicitudes.
- La función `finalizeResponse()` añade ETags débiles y maneja las solicitudes que cumplen con la condición `If-None-Match`.

Instale la función `createMaintenanceMiddleware()` después de CORS y antes del middleware relacionado con el contenedor o la base de datos. De esta manera, las respuestas de mantenimiento no inicializarán una infraestructura costosa.

## Trabajo diferido y observabilidad

`createWaitUntilDefer(ctx)` registra tareas en segundo plano mediante `waitUntil` y deja constancia de las que se rechazan. `perfLog()` envía a Workers Logs y, opcionalmente, a Analytics Engine la latencia de la aplicación, el centro de datos (colo), si la instancia se había iniciado en frío o ya estaba activa, la ruta y el estado de cada solicitud.

## Siguiente paso

Continúe en [Data Layer](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer) para MySQL y Hyperdrive; o en [API](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/api) para obtener la lista completa de datos exportados.
