---
title: "Capa de datos"
sourceRevision: "2fb4d16d1612fd92be0715cf1e8798e50afe18e3d59cc5ede6828bbe5abfb776"
---
# Capa de datos

Acceso independiente a MySQL/Hyperdrive para Workers, además del adaptador del contenedor Hono. Se han corregido los ayudantes de almacenamiento que indican `+09:00`; estos ayudantes son independientes de los husos horarios de IANA.

Importa los ayudantes de la base de datos desde `@rdlabo/workers-mysql`. El paquete instala directamente `mysql2`. Añade `drizzle-orm` solo cuando se utilice el punto de entrada `/drizzle` o `/testing`. La antigua ruta `@rdlabo/workers-hono-kit/db` es una versión obsoleta de compatibilidad.

Los Workers que utilizan `mysql2` deben habilitar las API de red necesarias de Node.js.

```toml
# wrangler.toml
compatibility_flags = ["nodejs_compat"]
```

```sh
npm install @rdlabo/workers-mysql drizzle-orm
npm install -D @types/node@20
```

Para la instalación con tarball de candidatos, consulte [Desarrollo](./development.md).

## Base de datos con Hyperdrive

La función `createHyperdriveDatabase()` abre de forma asincrónica las conexiones principales y réplicas desde los enlaces de Hyperdrive. Para información sobre las rutas de lectura/escritura, los límites de reintentos y la vida útil de las invocaciones, consulte [Workers MySQL Runtime](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime).

```ts
import { createHyperdriveDatabase } from '@rdlabo/workers-mysql';
import { DRIZZLE_ORM_OPTIONS } from '@rdlabo/workers-mysql/drizzle';
import { drizzle } from 'drizzle-orm/mysql2';

const db = createHyperdriveDatabase({
  primaryHyperdrive: env.DB_PRIMARY,
  replicaHyperdrive: env.DB_REPLICA,
  createOrm: (primary) => drizzle(primary, { schema, ...DRIZZLE_ORM_OPTIONS }),
});

const rows = await db.read<Item>('SELECT * FROM items WHERE id = ?', [id]);
const freshRows = await db.query<Item[]>('SELECT * FROM items WHERE id = ?', [id]);
await db.write((dz) => dz.insert(items).values(input));
await db.transaction((tx) => tx.insert(items).values(input));

const snapshot = await db.readTransaction(async ({ orm, query }) => ({
  items: await orm.select().from(items),
  count: await query<{ count: number }[]>('SELECT COUNT(*) count FROM items'),
}));
```

MySQL aplica `READ ONLY` a cada intento de transacción. Drizzle no proporciona un tipo distinto para transacciones de solo lectura. Si necesitas comprobar esa restricción también al compilar, puedes envolver `orm` en una interfaz que exponga únicamente operaciones SELECT.

No llame a `readTransaction()` de forma recursiva desde su callback. Las llamadas comparten una misma vía de snapshot serializada; por lo tanto, una llamada anidada esperaría a que la transacción externa termine antes de poder continuar. Los consumidores que exponen ayudas de snapshot anidadas deben reutilizar el lector externo en lugar de hacerlo de forma recursiva.

Use `hyperdriveConnectionOptions()` al establecer conexiones MySQL de nivel inferior. La zona horaria de conversión de fechas en JavaScript por defecto es `+09:00`; esto no afecta a la zona horaria de la sesión MySQL.

Las aplicaciones Hono que desean utilizar el contenedor de solicitudes estándar deben utilizar el adaptador “thin” por separado.

```ts
import { createContainerRuntime } from '@rdlabo/workers-hono-kit/mysql';
```

## Escrituras y reintentos

- `retryWhenDeadlock()` reintenta los errores `ER_LOCK_DEADLOCK` y espera `delay × attempt` entre intentos.
- `insertIdOf()`, `affectedRowsOf()`, y `insertedIdsOf()` normalizan los resultados de escritura de mysql2.
- `withMysqlConnections()` abre conexiones principales y réplicas de forma paralela para realizar una operación en un área específica.

## Utilidades de Drizzle y JST

Utilice `jstTimestamp`, `jstDatetime` y `jstDate` para el manejo de fechas compartidas. Combina los timestamps de actualización con `jstOnUpdateNow()`, ya que los tipos de timestamps personalizados no exponen el método `.onUpdateNow()` de Drizzle. Para las columnas decimales, utilice directamente `decimal(name, { precision, scale, mode: 'number' })` de Drizzle.

La conversión genérica del tiempo de negocios es independiente del formato fijo de la base de datos, que es `+09:00`. Es necesario instalar directamente el paquete `@rdlabo/workers-timezone` y migrar el punto de compatibilidad `/business-time` del kit, que ya está descontinuado, al punto de entrada oficial.

```sh
npm install @rdlabo/workers-timezone
```

```ts
import { addBusinessDays, toBusinessDateTime } from '@rdlabo/workers-timezone';

toBusinessDateTime(new Date('2026-07-05T21:00:00Z'));
// '2026-07-06 06:00:00'

addBusinessDays('2026-07-06', 3);
// '2026-07-09'
```

## Migración desde workers-hono-kit

El límite del paquete representa un cambio drástico en `0.12.0`. Actualice estas importaciones antes de realizar la actualización.

| Importación actual                                          | Sustitución                                           |
| ------------------------------------------------------- | ----------------------------------------------------- |
| `createContainerRuntime` desde la raíz del kit              | `@rdlabo/workers-hono-kit/mysql`                      |
| `retryWhenDeadlock` desde la raíz del kit                   | `@rdlabo/workers-mysql`                               |
| Utilidades de base de datos de `@rdlabo/workers-hono-kit/db`           | `@rdlabo/workers-mysql`, `/drizzle` o `/migrations` |
| Utilidades de pruebas de base de datos de `@rdlabo/workers-hono-kit/testing` | `@rdlabo/workers-mysql/testing`                       |

Las antiguas exportaciones `/db` y `/testing` relacionadas con DB siguen disponibles para la compatibilidad con versiones anteriores. Sus funciones y tipos individuales llevan la etiqueta `@deprecated`, lo que indica que se trata de paquetes independientes. No se tiene previsto ningún lanzamiento de actualización para estas funciones. El adaptador `/mysql`, propiedad de Kit, no está descontinuado. Dado que `/testing` reexporta estáticamente ayudas relacionadas con DB, todos los consumidores de `/testing` deben instalar el paquete MySQL y `drizzle-orm`, incluyendo aquellos que consumen ayudas no relacionadas con DB, como Firebase o KV fakes.

## Siguiente paso

Continúe en [Realtime y Offline](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/realtime-offline), o consulte [`@rdlabo/workers-mysql`](https://docs.rdlabo.dev/projects/workers-mysql/docs/readme) para obtener guías sobre el paquete independiente.
