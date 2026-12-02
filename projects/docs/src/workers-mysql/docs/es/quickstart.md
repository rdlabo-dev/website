---
title: "Ejecuta tu primera consulta MySQL"
sourceRevision: "9696e6e17e37926bb3ea5a7681970ca9543a7135bfc9f0ea93490d9cd43c8771"
---
Lea un resultado real de MySQL a través del paquete, sin necesidad de crear tablas ni un esquema de aplicación. Luego, vea exactamente qué cambios ocurren al pasar de una conexión local a Node.js a una conexión con Workers Hyperdrive.

## 1. Prepara el ejercicio local

Se necesita Node.js 24, npm, Docker, y una puerta de conexión local inutilizada, 3307. Estos comandos crean una base de datos local desechable. La contraseña a continuación es solo para esta demostración en localhost.

```sh
mkdir workers-mysql-demo
cd workers-mysql-demo
npm init -y
npm pkg set type=module
npm install @rdlabo/workers-mysql@0.12.2 mysql2@3 drizzle-orm@0.45
npm install --save-dev tsx@4 @types/node@24
```

El paquete incluye internamente mysql2. Este ejemplo también importa mysql2 y Drizzle directamente para crear un grupo de dependencias propio de la aplicación; por lo tanto, los declara como dependencias directas.

```sh
docker run --name workers-mysql-docs-demo --rm -d \
  -p 127.0.0.1:3307:3306 \
  -e MYSQL_ROOT_PASSWORD=local-demo \
  -e MYSQL_DATABASE=demo \
  mysql:8.4
```

Espera a que termine el arranque. Ejecuta este comando hasta que indique `mysqld is alive`:

```sh
docker exec workers-mysql-docs-demo mysqladmin ping -h 127.0.0.1 -uroot -plocal-demo
```

## 2. Ejecuta la consulta y cierra la conexión

Guarde este archivo como `demo.ts`. En esta práctica, ambas roles utilizan el mismo conjunto local; esto no demuestra el enrutamiento de réplicas.

```ts
import { createPool } from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { createMysqlDatabase } from '@rdlabo/workers-mysql';

const pool = createPool({
  host: '127.0.0.1',
  port: 3307,
  user: 'root',
  password: 'local-demo',
  database: 'demo',
});
const db = createMysqlDatabase({ orm: drizzle(pool), replica: pool });

try {
  const rows = await db.read<{ value: number }>('SELECT ? AS value', [42]);
  console.log(rows[0]?.value);
} finally {
  await pool.end();
}
```

```sh
npx tsx demo.ts
```

Salida esperada:

```text
42
```

El valor provino de una consulta `SELECT` parametrizada, a través de `db.read()`. No se crearon ni modificaron ninguna tabla. Si ocurre un error de conexión, verifique que el contenedor esté listo y que el puerto 3307 esté disponible.

Detenga la base de datos desechable cuando termine. Dado que se inició con `--rm`, al detenerla, se eliminará el contenedor y los datos que contiene.

```sh
docker stop workers-mysql-docs-demo
```

## 3. Pasa a Workers y Hyperdrive

En Node.js, la aplicación es la que posee el pool y lo cierra. En Workers, habilite `nodejs_compat`, configure una conexión a Hyperdrive llamada `DB` para conectarse a la base de datos, y cree la base de datos dentro de cada invocación.

Una vez que existe la vinculación, el Worker completo devuelve `[{"value":42}]`. Se utiliza una sola vinculación para ambas roles; no es necesario esquema, ya que el ejemplo utiliza SQL bruto.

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
    const rows = await db.query<Array<{ value: number }>>('SELECT ? AS value', [42]);
    return Response.json(rows);
  },
};
```

Utilice `query()` para las consultas SELECT principales y `read()` para las consultas de réplica. Añada un esquema ORM solo cuando sea necesario realizar consultas a tablas con tipos de datos específicos. [Runtime](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime) explica el ciclo de vida de las consultas, las lecturas de instantáneas y los intentos de consulta; [Drizzle y fechas](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle) aborda el comportamiento de las columnas y el almacenamiento de datos.

Para los contenedores de solicitudes Hono, añada el [kit `/mysql` adapter](https://docs.rdlabo.dev/projects/workers-hono-kit/docs/data-layer). No envolver las métodos de base de datos que ya están siendo intentados en otro bucle de reintento. Una llamada de retorno de transacción puede ejecutarse nuevamente, por lo que mantenga los datos de correo electrónico, pagos y otros efectos externos fuera de ella.
