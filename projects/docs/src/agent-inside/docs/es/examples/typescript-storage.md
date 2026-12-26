---
title: "Guardar conversaciones en SQLite (TypeScript)"
sourceRevision: 350c76bf4a382e81507d09177d0be0ef11ec9d3ce3603a6353080d04c25bf609
---

Conserva la posibilidad de buscar mensajes originales incluso después de que el SDK resuma la conversación. Coloca [`sqlite.ts`](../../examples/storage/sqlite.ts) en el directorio de la aplicación y sustituye el almacenamiento en memoria por este código.

```ts
import { DatabaseSync } from 'node:sqlite'
import { sqliteStorage } from './sqlite'

const db = new DatabaseSync('chat.sqlite')
const userId = 'U1' // ID de usuario autenticado
const storage = sqliteStorage(db, userId)
```

La función `sqliteStorage()` crea las tablas y devuelve un objeto que implementa [`ThreadStorage`](../reference/typescript-storage.md#threadstorage). Veremos el SQL que ejecutan `save()` y `load()` para guardar y recuperar una [conversación de dos turnos](../typescript/storage.md).

## Diseñar las tablas

Las dos tablas siguientes son un diseño posible. También puedes asignar los mismos campos a tablas existentes.

Cada hilo usa como clave primaria un `thread_id` único global generado por el SDK. Guarda el `user_id` del propietario solo en la fila del hilo. Cada mensaje hace referencia a su hilo mediante `thread_id`, por lo que cada conversación puede empezar con `message_id` 1.

Un usuario puede tener varias reservas. Comprueba en cada operación, incluidas la aprobación y la recuperación, que el hilo corresponda a la reserva. Si los ID de usuario solo son únicos dentro de un inquilino, guarda `tenant_id` en el hilo y verifica ambos ID en cada lectura y actualización.

| Tabla de ejemplo | Qué guarda la aplicación |
| --- | --- |
| `agent_inside_threads` | Clave primaria `thread_id`. Cada fila contiene `user_id`, `state`, `version` y un resumen opcional para comprimir el historial. |
| `agent_inside_messages` | Clave primaria `(thread_id, message_id)`. Cada fila contiene el rol, el texto y las versiones en que el mensaje entró y salió de la conversación. |

Para otras bases de datos, consulta las implementaciones de ejemplo y las [instrucciones de configuración](../../examples/storage/README.md#your-own-repository).

| Base de datos | Implementación de ejemplo del repositorio | Esquema de ejemplo |
| --- | --- | --- |
| PostgreSQL | [pg](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [mysql2](../../examples/storage/mysql.ts) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [node:sqlite](../../examples/storage/sqlite.ts) | Lo crea el ejemplo |

## Guardar el hilo y los mensajes nuevos

Al guardar por primera vez, la versión del hilo es 0. El método `save()` inicia una transacción con `BEGIN IMMEDIATE` y crea el hilo en la versión 1. Si el ID ya existe, termina la transacción sin escribir y devuelve `false`.

```sql
INSERT INTO agent_inside_threads (user_id, thread_id, state, version, compression)
VALUES (?, ?, ?, 1, ?)
ON CONFLICT(thread_id) DO NOTHING;
```

En la misma transacción, ejecuta esta sentencia por cada mensaje de `added`. Vincula el ID del hilo, el ID del mensaje, el rol, el texto original y la versión nueva (1 al guardar por primera vez).

```sql
INSERT INTO agent_inside_messages
  (thread_id, message_id, role, content, added_version, removed_version)
VALUES (?, ?, ?, ?, ?, NULL);
```

Confirma solo cuando se completen todas las inserciones. Si hay una excepción, revierte la transacción y propaga la excepción al solicitante.

En los guardados posteriores, ejecuta esta sentencia dentro de la transacción. Vincula el estado nuevo, el resumen (o `NULL`), el ID de usuario autenticado, el ID del hilo y la versión leída.

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

Si no coincide ninguna fila, devuelve `false` sin modificar nada. En caso contrario, marca los mensajes que salieron del historial activo. Vincula la nueva versión, el ID del hilo actualizado y un array JSON de los ID de mensajes restantes, como `[3,4]`.

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

Usa el `INSERT` anterior para añadir mensajes y confirma la transacción. Confirma la actualización del hilo aunque `added` esté vacío.

Por ejemplo, resumir los mensajes 1 y 2 en la versión 3 establece `removed_version = 3` en ambas filas. Quien ya obtuvo la versión 2 aún puede leer ambos mensajes. Quien abra la versión 3 recibirá el resumen y los mensajes originales restantes.

## Cargar mensajes activos y estado del hilo

Cuando `agent.restore()` recupera la conversación, el método `load()` del adaptador SQLite lee las filas guardadas en dos pasos.

Primero, busca el hilo por el ID del usuario autenticado y el ID del hilo solicitado. Si no coincide ninguna fila, devuelve `undefined`. En caso contrario, conserva el resultado como `row`.

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

Luego, recupera los mensajes activos en la versión leída. Vincula los mismos ID de usuario e hilo y usa `row.version` para ambas comprobaciones de versión. Así, el hilo y sus mensajes mantienen la coherencia aunque otra solicitud guarde una versión entre las dos consultas.

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

La consulta usa `json_quote` para que Node.js lea el mensaje completo aunque contenga un carácter NUL. Decodifica el texto entrecomillado con `JSON.parse`.

Por último, combina `row` con los mensajes ordenados de la segunda consulta (`rows`) para reconstruir el hilo. Este ejemplo usa los nombres de columna anteriores. La implementación de [sqlite.ts](../../examples/storage/sqlite.ts) usa un alias SQL para `messageId` y omite resúmenes no válidos.

```ts
const thread = {
  state: row.state,
  version: row.version,
  messages: rows.map(m => ({
    messageId: Number(m.message_id),
    role: m.role,
    content: JSON.parse(m.content),
  })),
  ...(row.compression == null ? {} : { compression: JSON.parse(row.compression) }),
}
```

El número de mensajes puede diferir del de guardados. Usa siempre `row.version` como versión del hilo.

Los mensajes antiguos pueden salir del hilo sin resumirse. Usa la versión guardada para decidir qué mensajes devuelve `load()`.

## Leer el archivo por páginas

El método `agent.restore()` devuelve el historial conservado en el hilo actual y el último resultado. Para mostrar mensajes que salieron del hilo durante la compresión, consulta directamente la tabla de mensajes.

Comprueba el acceso a la reserva al solicitar cada página. En la primera, omite `message_id < ?` y vincula el ID del usuario autenticado y el ID del hilo. Para la siguiente, pasa como tercer argumento el menor ID de mensaje en pantalla.

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

Decodifica el texto entrecomillado con `JSON.parse`. Invierte el orden de cada página antes de mostrarla. Aplica las mismas reglas de conservación y eliminación a ambas tablas.
