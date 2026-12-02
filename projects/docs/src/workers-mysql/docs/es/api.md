---
title: "API"
sourceRevision: "7d9ef6a8d879caff5a8c4970ce625e6825a1c4c434e165ebd02b616b08608fda"
---
# API

Las exportaciones públicas están agrupadas según la ruta de importación. Las declaraciones de TypeScript instaladas proporcionan las firmas genéricas completas. Comience con [Runtime](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime) para el ciclo de vida y el comportamiento de reintento.

## `@rdlabo/workers-mysql`

#### `function` createHyperdriveDatabase

Acepta `{ primaryHyperdrive, replicaHyperdrive, createOrm, connectionOptions? }` y devuelve `HyperdriveDatabase<TDrizzle>`. `read<Row>` utiliza la réplica; `query<Rows>` y `readTransaction` utilizan la principal. `write` y `transaction` esperan a que se ejecuten las llamadas de callback del ORM. `dispose` es una función sin efecto real.

#### `function` createMysqlDatabase

Acepta `{ orm, replica }` y devuelve `Database<TDrizzle>`. El llamador posee los handle existentes. `databaseFrom(orm, replica)` es el equivalente posicional.

#### `function` hyperdriveConnectionOptions

`hyperdriveConnectionOptions(hyperdrive, extra?)` crea opciones para mysql2 a partir de una asociación estructural de tipo `HyperdriveLike`. Para conocer los valores por defecto, consulte [Drizzle and dates](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle).

#### `function` withMysqlConnections

`withMysqlConnections({ primary, replica }, ctx, fn, connectionOptions?)` abre ambas conexiones y espera a que termine `fn({ primary, replica })`. El parámetro `ctx` se conserva por compatibilidad y no sirve para cerrar las conexiones explícitamente.

#### `function` retryWhenDeadlock

`retryWhenDeadlock(fn, retries = 3, delay = 100)` Intenta repetir la ejecución de `ER_LOCK_DEADLOCK`, incluyendo las causas detalladas. `retries` es el número máximo de intentos; los tiempos de espera aumentan linealmente en `delay` milisegundos. Otros errores se vuelven a generar. La función de callback completa puede ejecutarse nuevamente.

#### Resultados de escritura y fechas

`insertIdOf`, `affectedRowsOf` y `insertedIdsOf` extraen los resultados de escritura de mysql2/Drizzle. `MYSQL_TIMEZONE`, `toJstDate`, `jstTimestampParams`, `jstDatetimeParams` y `jstDateParams` implementan el contrato de comunicación independiente con formato JST.

Los tipos exportados son: `Database`, `DisposableDatabase`, `HyperdriveDatabase`, `ReadTransaction`, `QueryRunner`, `TxOf`, `CreateMysqlDatabaseOptions`, `CreateHyperdriveDatabaseOptions`, `Connection`, `Pool`, `HyperdriveLike`, `ExecutionContextLike` y `DzWriteResult`.

## `@rdlabo/workers-mysql/drizzle`

Se requiere el componente opcional Drizzle peer. Se exportan las propiedades `jstTimestamp`, `jstDatetime`, `jstDate`, `jstOnUpdateNow`, `DRIZZLE_ORM_OPTIONS`, `workersDrizzleConfig` y `resolveDbSecret`. Los tipos son `WorkersDrizzleConfigOptions` y `ResolvedDbSecret`. `honoDrizzleConfig` y `HonoDrizzleConfigOptions` siguen siendo alias obsoletos. La resolución de configuraciones/secretos se realiza mediante herramientas de Node.js; los ayudantes de columnas se utilizan en los esquemas de Worker.

## `@rdlabo/workers-mysql/migrations`

Solo en Node.js: `baselineMigrations`, `readBaselineEntry` y `resolveDbSecret`. Tipos: `BaselineMigrationsOptions`, `BaselineResult`, `BaselineEntry` y `ResolvedDbSecret`. Consulte los requisitos de seguridad en [Migraciones y pruebas](https://docs.rdlabo.dev/projects/workers-mysql/docs/tooling).

## `@rdlabo/workers-mysql/testing`

Ayudas de prueba para Node.js: `createTestDb`, `createPoolDatabase` y `createNoopDatabase`. Tipos: `TestDb`, `CreateTestDbOptions`, `TestDbConnection`, `CreatePoolDatabaseOptions`, `Database`, `DisposableDatabase`, `QueryRunner` y `TxOf`.

## `@rdlabo/workers-mysql/baseline-cli`

`runBaselineCli(): Promise<void>` ejecuta la orden de línea base utilizando los argumentos del proceso y el entorno. Se recomienda utilizar el ejecutable instalado `workers-mysql-db-baseline` para su uso en la shell.
