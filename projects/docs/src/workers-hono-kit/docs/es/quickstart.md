---
title: "Prueba una API de Hono en local"
sourceRevision: "32d3ddaf71df1261aaef128a951517a788cfd94192f3b872e50348e01b742182"
---
Garantice un comportamiento HTTP consistente en la API Hono: una respuesta de estado con un ETag débil y una respuesta JSON predecible en caso de rutas inexistentes. Podrá ver ambos casos sin necesidad de abrir ninguna puerta o crear un cuenta en Cloudflare.

## 1. Crea un proyecto pequeño

Use Node.js 24 y npm para esta actividad. Los comandos utilizados para mantener el lanzamiento del kit están documentados. npm instala los pares necesarios; los gestores de paquetes configurados para omitir los pares deben seguir los [requisitos de instalación](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/getting-started).

```sh
mkdir hono-kit-demo
cd hono-kit-demo
npm init -y
npm pkg set type=module
npm install @rdlabo/workers-hono-kit@0.12.2 hono@4
npm install --save-dev tsx@4
```

## 2. Envía dos solicitudes

Guarde este archivo como `demo.ts`. La función `app.request()` prueba la aplicación Hono en el proceso actual.

```ts
import { Hono } from 'hono';
import { createAppErrorHandler, finalizeResponse, notFoundHandler } from '@rdlabo/workers-hono-kit';

const app = new Hono();
app.use('*', finalizeResponse());
app.onError(createAppErrorHandler());
app.notFound(notFoundHandler);
app.get('/health', (c) => c.json({ ok: true }));

const healthy = await app.request('/health');
console.log(healthy.status, await healthy.text());
console.log('weak etag:', healthy.headers.get('etag')?.startsWith('W/'));

const missing = await app.request('/missing');
console.log(missing.status, await missing.text());
```

```sh
npx tsx demo.ts
```

Salida esperada (el orden de las propiedades JSON es indiferente):

```text
200 {"ok":true}
weak etag: true
404 {"message":"Cannot GET /missing","error":"Not Found","statusCode":404}
```

Has verificado el comportamiento HTTP añadido por el kit. Esta práctica no proporciona conexiones a Workers, ni autentica los usuarios, ni prueba un servicio implementado.

## 3. Integra el ejemplo en tu aplicación

Conserva el middleware y el registro de las rutas, elimina las solicitudes de demostración y exporta `app` como controlador del Worker. Continúa con [HTTP y autenticación](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/http-auth). Añade el [adaptador de MySQL](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer) solo cuando la aplicación necesite una base de datos.

Los usuarios de los kits existentes deben consultar [la migración de la versión 0.12](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer) antes de actualizar. Los caminos antiguos `/db` y `/business-time` son exportaciones de compatibilidad; las nuevas integraciones utilizan los paquetes independientes.

## Próximos pasos

| Necesitas                                    | Empieza con                                                                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Comportamiento HTTP, autenticación o colas compartidos en Hono   | `@rdlabo/workers-hono-kit`                                                                     |
| Acceso a MySQL con o sin Hono          | [Workers MySQL](https://docs.rdlabo.dev/projects/workers-mysql/docs/quickstart)                |
| Conversiones de zona horaria y comprobaciones en el código nuevo | [Workers Timezone + ESLint](https://docs.rdlabo.dev/projects/workers-timezone/docs/quickstart) |
| Convenciones de código durante el desarrollo         | [ESLint Plugin Rules](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/quickstart)    |

El kit proporciona una infraestructura reutilizable. Tus rutas, reglas de dominio, credenciales y esquemas de base de datos permanecen en tu aplicación. Adopta primero un solo ayudante; no es necesario adoptar todos los puntos de entrada.
