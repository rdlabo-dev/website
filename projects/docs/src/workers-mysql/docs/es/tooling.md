---
title: "Migraciones y pruebas"
sourceRevision: "ea35881385d08fa78a530a9c4bf6e5348e5d7291c9111fae03356f6b18733a53"
---
# Migraciones y pruebas

Estos ayudantes están diseñados para las herramientas de Node.js, no para los paquetes de solicitudes Workers. Importarlos desde sus puntos de entrada correspondientes. El consumidor es quien se encarga de las migraciones, las credenciales, los arreglos de prueba y el aprovisionamiento de la base de datos.

## Configuración de Drizzle

`workersDrizzleConfig` de `/drizzle` crea una configuración de MySQL para Drizzle Kit que utiliza snake_case. Indica expresamente `database` y las rutas `schema` y `out`. `workersDrizzleConfig` lee `DB_SECRET` automáticamente. Cuando está definido, sus datos de conexión tienen prioridad sobre `database`, el host, el puerto, el usuario y la contraseña, aunque se hayan indicado explícitamente, y también sobre las variables de entorno `DB_*`. Antes de ejecutar migraciones, comprueba a qué destino apunta el secreto: indicar una `database` local no restringe la conexión a esa base de datos. `resolveDbSecret()` lee `DB_SECRET` como JSON con `host`, `username`, `password`, `dbname` y, opcionalmente, `port`. Si no está definido, devuelve `undefined`. Si la entrada no es válida, lanza una excepción. No subas secretos de la base de datos al repositorio ni los escribas en registros.

## Punto de partida para una base de datos existente

`baselineMigrations({ db, migrationsFolder })` de `/migrations` registra la primera migración tal como se aplicó, **sin ejecutar su esquema SQL**. No se verifica si el esquema existente coincide con ese SQL. Se comparan los dos esquemas, se realiza una copia de seguridad del destino y se confirman las credenciales antes de invocar la migración.

Para una base de datos nueva, ejecute el migrador normal de Drizzle, no Baseline. Baseline rechaza una base de datos vacía o un historial de migración inesperado. Además, Baseline no hace nada si el marcador de baseline ya existe.

La herramienta CLI instalada es `workers-mysql-db-baseline --migrations ./drizzle`. Utiliza `DB_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`. Este comando escribe los metadatos de las migraciones; no se trata de una ejecución sin datos reales. `/baseline-cli` exporta `runBaselineCli` para la integración con herramientas de desarrollo.

## Pruebas locales

La función `createTestDb({ dbName, migrationsFolder, connection })` proviene de la ruta `/testing`. Esta función devuelve ayudas para la creación de pruebas. Se utiliza una base de datos independiente y configuraciones de conexión locales explícitas.

- `resetSchema()` **elimina y recrea la base de datos**, y luego aplica las migraciones necesarias.
- `truncateAll(pool)` elimina el contenido de la tabla, excluyendo la registración de migraciones.
- `seed(pool, table, row)` inserta datos de prueba.
- La función `createTestPool()` crea un grupo de procesos; se debe cerrarlo con `pool.end()` después de probarlo.
- `mysqlReachable()` comprueba la conectividad, sin validar el esquema.

Nunca ejecutes estas utilidades con datos compartidos o de producción. Cada ejecución de pruebas debe utilizar un nombre de base de datos distinto. `createPoolDatabase({ pool, orm })` usa un único pool para lecturas y escrituras y lo cierra al llamar a `dispose()`. `createNoopDatabase()` devuelve lecturas vacías y lanza una excepción ante escrituras o transacciones inesperadas. Es un doble de prueba y no sustituye las pruebas de aceptación con MySQL.

Consulte [API](https://docs.rdlabo.dev/projects/workers-mysql/docs/api) para conocer los tipos disponibles.
