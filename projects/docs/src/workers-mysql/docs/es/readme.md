---
title: "Primeros pasos"
sourceRevision: "a18d5386321e910a8df1ad6289265c5584a2bb19ae89c7fac01797b9e50481a8"
---
# @rdlabo/workers-mysql

Infraestructura MySQL y Hyperdrive para Cloudflare Workers. Se debe compilar el acceso principal/replica, los intentos de reanudación en caso de deadlock, las ayudas opcionales de Drizzle, y las herramientas de migración y prueba de Node.js. Al mismo tiempo, la aplicación debe mantener sus esquemas y credenciales.

El Worker debe habilitar la compatibilidad con Node.js, ya que `mysql2` utiliza las API de red de Node.js.

```toml
# wrangler.toml
compatibility_flags = ["nodejs_compat"]
```

## Instalación

```bash
npm install @rdlabo/workers-mysql
```

`mysql2` está incluido como dependencia directa. Añada `drizzle-orm` cuando se utilice `/drizzle` o `/testing`.

```bash
npm install drizzle-orm
```

Mantener a Drizzle como un “peer” le da a la aplicación y a sus esquemas una identidad única.

Los tipos de conexión pública utilizan declaraciones de Node.js. `@types/node@>=20.19.43` es un requisito obligatorio para las conexiones peer (también al implementar en Workers). Las aplicaciones TypeScript deben agregar esta condición directamente, de modo que sus declaraciones globales sean visibles con diseños de paquetes estrictos, incluyendo pnpm.

```sh
npm install -D @types/node@20
# Para usuarios de pnpm:
pnpm add -D @types/node@20
```

Utilice el nombre del producto correspondiente a su herramienta. La instalación automática por parte del compilador TypeScript podría no exponer estas declaraciones globales a la compilación.

## Empieza con una consulta real

[Ejecuta tu primera consulta MySQL](https://docs.rdlabo.dev/projects/workers-mysql/docs/quickstart): inicia una base de datos local temporal, ejecuta un `SELECT` parametrizado y comprueba el resultado. La guía muestra después el controlador completo de Worker para un enlace Hyperdrive existente.

## Elige un punto de entrada

| Importación                             | Responsabilidad                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| `@rdlabo/workers-mysql`            | Workers MySQL y Hyperdrive runtime, retry, write-result y los ayudantes de conexión JST. |
| `@rdlabo/workers-mysql/drizzle`    | Configuración de Drizzle y utilidades para columnas JST                                    |
| `@rdlabo/workers-mysql/migrations` | Utilidades de migración en Node.js y de creación de una base de referencia para proyectos existentes                               |
| `@rdlabo/workers-mysql/testing`    | Base de datos MySQL/Drizzle local y dobles de prueba                                     |

## Inicio rápido

Cree la base de datos dentro de cada invocación de Worker. En este fragmento, `env` contiene las asociaciones de Hyperdrive de la aplicación, y `schema` es su propio esquema de Drizzle.

```ts
import { createHyperdriveDatabase } from '@rdlabo/workers-mysql';
import { DRIZZLE_ORM_OPTIONS } from '@rdlabo/workers-mysql/drizzle';
import { drizzle } from 'drizzle-orm/mysql2';

const db = createHyperdriveDatabase({
  primaryHyperdrive: env.PRIMARY,
  replicaHyperdrive: env.REPLICA,
  createOrm: (connection) => drizzle(connection, { schema, ...DRIZZLE_ORM_OPTIONS }),
});
```

Con `nodejs_compat` habilitado, la raíz del paquete es Workers-runtime-safe y no carga el código de migración de Drizzle o de Node.js.

Se han corregido los ayudantes de almacenamiento `+09:00`, que son un contrato de red de MySQL. Estos no siguen los husos horarios de IANA, según lo indicado en el archivo [`@rdlabo/workers-timezone`](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme).

## Integración con Hono

Los contenedores de solicitudes Hono deben utilizar el adaptador en `@rdlabo/workers-hono-kit/mysql`:

```ts
import { createContainerRuntime } from '@rdlabo/workers-hono-kit/mysql';
```

Este adaptador está disponible en el kit Hono `0.12.0`. Instale ambos paquetes.

```sh
npm install @rdlabo/workers-mysql @rdlabo/workers-hono-kit
```

## Documentación

- [Runtime](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime) — tiempo de vida de las solicitudes, lectura de datos en la versión principal/replicar, y seguridad en los intentos de recuperación.
- [Drizzle and dates](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle) — Propiedad del esquema, par de opcionales y almacenamiento fijo-JST.
- [Migración y pruebas](https://docs.rdlabo.dev/projects/workers-mysql/docs/tooling) — Herramientas de desarrollo de Node.js y ayudas para realizar pruebas destructivas.
- [API](https://docs.rdlabo.dev/projects/workers-mysql/docs/api) — exportaciones públicas por punto de acceso.
- [Miración](https://docs.rdlabo.dev/projects/workers-mysql/docs/migration) — compatibilidad con los kits de importación.

Estos guías describen esta revisión de la fuente. Utilice la etiqueta de lanzamiento correspondiente para obtener la versión instalada.

## Migración desde workers-hono-kit

El kit `0.12.0` cambia los límites de importación. Sus antiguas exportaciones `/db` y `/testing`, relacionadas con la base de datos, permanecen disponibles como caminos de compatibilidad, con notificaciones de `@deprecated`; no se planea su eliminación. Para obtener información sobre el mapa de importación, consulte [Migración](https://docs.rdlabo.dev/projects/workers-mysql/docs/migration).
