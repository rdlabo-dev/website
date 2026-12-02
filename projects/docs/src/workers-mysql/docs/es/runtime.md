---
title: "Entorno de ejecución"
sourceRevision: "160cf590542b74abc21b2ac98e581f3f0d4e69e403c4e77e6b9f67d07fd6a28e"
---
# Entorno de ejecución

Habilite `nodejs_compat` en su Worker y instale las dependencias descritas en el archivo [README](https://docs.rdlabo.dev/projects/workers-mysql/docs/readme). `mysql2` ya está incluido. La aplicación proporciona sus propias conexiones a Hyperdrive, el esquema de datos y la herramienta ORM.

## Ciclo de vida de una invocación

Cree la función `createHyperdriveDatabase` dentro de cada invocación, y no en el estado global del módulo. Las conexiones se abren de forma asincrónica y son reutilizadas por la instancia de la base de datos correspondiente. El tiempo de ejecución limpia las conexiones de las invocaciones; su método `dispose()` es una función vacía.

Este ejemplo completo de Worker utiliza una única conexión Hyperdrive para ambas funciones. Las aplicaciones que tienen una réplica pueden proporcionar una conexión separada para `replicaHyperdrive`.

```ts
import { createHyperdriveDatabase, type HyperdriveLike } from '@rdlabo/workers-mysql';
import { DRIZZLE_ORM_OPTIONS } from '@rdlabo/workers-mysql/drizzle';
import { drizzle } from 'drizzle-orm/mysql2';

interface Env {
  DB: HyperdriveLike;
}

export default {
  async fetch(_request: Request, env: Env): Promise<Response> {
    const db = createHyperdriveDatabase({
      primaryHyperdrive: env.DB,
      replicaHyperdrive: env.DB,
      createOrm: (connection) => drizzle(connection, DRIZZLE_ORM_OPTIONS),
    });
    const rows = await db.query<Array<{ value: number }>>('SELECT ? AS value', [1]);
    return Response.json(rows);
  },
};
```

## Rutas de lectura y escritura

| Operación                   | Destino                 | Parámetro de tipo del resultado             |
| --------------------------- | --------------------------- | --------------------------------- |
| `read<Row>(sql, params?)`   | Réplica                     | Una fila. Devuelve `Row[]`          |
| `query<Rows>(sql, params?)` | SELECT en la base primaria              | Resultado completo, por ejemplo `Row[]` |
| `readTransaction(fn)`       | Instantánea coherente de la base primaria | Resultado del callback                   |
| `write(fn)`                 | ORM de la base primaria                 | Resultado del callback tras await           |
| `transaction(fn)`           | Transacción en la base primaria         | Resultado del callback tras await           |

Use `query` para las consultas que no toleran retrasos en la replicación. El caché de consultas, si está habilitado en una conexión Hyperdrive, es una configuración separada. Utilice marcadores de parámetros, en lugar de SQL interpolado.

La función `readTransaction` pasa `{ orm, query }` en una instantánea de solo lectura. Sus llamadas se serializan en una conexión dedicada; no se debe llamar a esta función de forma recursiva dentro de su callback.

## Límites de los reintentos

Las operaciones en la base de datos pueden producir bloqueos. Es necesario devolver o esperar al resultado de la operación de escritura a través de los llamados a callback. Todo el callback de transacción puede ejecutarse nuevamente: mantenga los datos de correo electrónico, los pagos y otros efectos externos fuera de este proceso. No agregue otro envoltorio `retryWhenDeadlock` alrededor de una operación que ya esté siendo intentada.

Las transacciones de tipo Hyperdrive SELECTs y las transacciones de solo lectura pueden repetirse una vez en una conexión nueva, después de un error de conexión fatal. Las transacciones de escritura no se reproducen en caso de pérdida de conexión: el resultado puede ser desconocido. Es necesario manejar la idempotencia de la aplicación antes de intentar nuevamente tal solicitud.

`createMysqlDatabase({ orm, replica })` y `databaseFrom(orm, replica)` encapsulan los maneajadores existentes; el llamador es quien se encarga de limpiar la conexión. Estas funciones exponen `Database`, pero no los métodos adicionales de lectura primaria de Hyperdrive. Para contenedores Hono, utilice `@rdlabo/workers-hono-kit/mysql` (kit `0.12.0` o posterior).

Consulte [Drizzle y las fechas](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle) para obtener información sobre los valores predeterminados de conexión, y [API](https://docs.rdlabo.dev/projects/workers-mysql/docs/api) para información sobre las exportaciones.
