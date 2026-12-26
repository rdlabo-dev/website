---
title: "Guardar hilos y mensajes en SQL (Python)"
sourceRevision: 3e6723f0a093445c1d8c53fe99959cec4f8fa13c0f7c8ec921656198f817706f
---

## Diseñar las tablas

Las dos tablas siguientes son un diseño posible. También puedes asignar los mismos campos a tablas existentes. En este ejemplo, las conversaciones de reservas e inventario comparten ambas tablas.

Cada hilo usa como clave primaria un `thread_id` único global generado por el SDK. Guarda el `user_id` del propietario solo en la fila del hilo. Cada mensaje hace referencia a su hilo mediante `thread_id`, por lo que cada conversación puede empezar con `message_id` 1.

Un usuario puede tener varias reservas. Comprueba en cada operación, incluidas la aprobación y la recuperación, que el hilo corresponda a la reserva. Si los ID de usuario solo son únicos dentro de un inquilino, guarda `tenant_id` en el hilo y verifica ambos ID en cada lectura y actualización.

| Tabla de ejemplo | Qué guarda la aplicación |
| --- | --- |
| `agent_inside_threads` | Clave primaria `thread_id`. Cada fila contiene `user_id`, `state`, `version` y un resumen opcional para comprimir el historial. |
| `agent_inside_messages` | Clave primaria `(thread_id, message_id)`. Cada fila contiene el rol, el texto y las versiones en que el mensaje entró y salió de la conversación. |

Consulta los ejemplos para tu base de datos y las [instrucciones de configuración](../../examples/storage/README.md#your-own-repository).

| Base de datos | Implementación de ejemplo del repositorio | Esquema de ejemplo |
| --- | --- | --- |
| PostgreSQL | [asyncpg](../../examples/storage/postgres_store.py) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [aiomysql](../../examples/storage/mysql_store.py) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [sqlite3](../../examples/storage/sqlite_store.py) | Lo crea el ejemplo |

El [código de conversión de mensajes](../../examples/storage/messages.py) asigna el formato SQL compartido a campos de Python. También convierte `messageId` de un resumen guardado en `message_id`.

## Guardar un hilo en SQLite

El [adaptador SQLite](../../examples/storage/sqlite_store.py) asocia cada hilo al usuario autenticado. Configura `agent` con [la herramienta de disponibilidad](../python/agent.md). Ejecuta los siguientes ejemplos de Python en una misma función asíncrona con el cliente del modelo abierto. Este ejemplo guarda una conversación del usuario U1.

```python
import sqlite3
from sqlite_store import SQLiteStorage

db = sqlite3.connect(":memory:", autocommit=True)
user_id = "U1"  # Authenticated user ID
storage = SQLiteStorage(db, user_id)
first = await agent.run("Can you seat four tonight?", storage=storage)
```

## Guardar el hilo y los mensajes nuevos

Tras la primera respuesta, el SDK llama a `save` con la versión 0 y dos mensajes nuevos. El adaptador SQLite confirma estas filas en una transacción.

| Tabla | Filas tras la primera respuesta |
| --- | --- |
| `agent_inside_threads` | Una fila para el usuario y el hilo, con el `state` del SDK intacto, la versión 1 y `compression` con valor `NULL`. |
| `agent_inside_messages` | Dos filas con `added_version = 1` y `removed_version = NULL`. El mensaje 1 es la pregunta del usuario y el 2, la respuesta del asistente. |

En la versión 0, inicia una transacción y crea el hilo. Si el ID ya existe, revierte la transacción y comunica el conflicto.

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

Confirma solo si se completan todas las inserciones. En llamadas posteriores, usa también una transacción por guardado.

1. Comprueba que coincidan el usuario, el hilo y la [versión indicada](../reference/python-storage.md#load-and-save). Guarda el estado y el resumen nuevos e incrementa la versión. Si no hay resumen, borra el anterior.
2. Para cada mensaje antes activo que falte en `thread["messages"]`, asigna a `removed_version` la nueva versión. Conserva el texto original.
3. Inserta solo los mensajes de `added` y asigna a `added_version` la nueva versión. Confirma todos los cambios juntos o revierte la transacción.

Actualiza un hilo existente de SQLite solo si su versión sigue coincidiendo con la leída. Vincula el nuevo estado, el resumen (o `NULL`), el ID de usuario autenticado, el ID del hilo y la versión indicada.

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

Si no coincide ninguna fila, revierte la transacción y devuelve `False`. En caso contrario, marca los mensajes que salieron del historial activo. Vincula la nueva versión, el ID del hilo actualizado y un array JSON de los ID de mensajes restantes, como `[3,4]`.

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

Usa el `INSERT` anterior para añadir mensajes y confirma la transacción. Confirma la actualización del hilo aunque `added` esté vacío.

Por ejemplo, resumir los mensajes 1 y 2 en la versión 3 establece `removed_version = 3` en ambas filas. Quien ya obtuvo la versión 2 aún puede leer ambos mensajes. Quien abra la versión 3 recibirá el resumen y los mensajes originales restantes.

## Cargar mensajes activos y estado del hilo

Crea un adaptador nuevo para la misma conexión abierta a la base de datos. El SDK lee las filas guardadas sin llamar al modelo. Cerrar esta base de datos en memoria descarta los datos.

```python
if first.thread_id:
    reopened = SQLiteStorage(db, user_id)
    saved = await agent.restore(first.thread_id, storage=reopened)
    print(saved.history)
db.close()
```

El historial contiene la pregunta seguida de la respuesta. Así implementa `load` el ejemplo de SQLite.

Primero, busca el hilo por el ID del usuario autenticado y el ID del hilo solicitado. Si no coincide ninguna fila, devuelve `None`. En caso contrario, conserva el resultado como `row`.

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

Luego, recupera los mensajes activos en la versión leída. Vincula los mismos ID de usuario e hilo y usa la versión de `row` en ambas comprobaciones. Así, el hilo y los mensajes siguen siendo coherentes aunque otra solicitud guarde una versión entre las dos consultas.

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

Por último, combina `row` con los mensajes ordenados de la segunda consulta (`rows`) para reconstruir el hilo. El ejemplo muestra cómo [messages.py](../../examples/storage/messages.py) decodifica notas guardadas como objetos JSON sin interpretar el formato de compresión. Al cargar un turno, el entorno de ejecución valida el formato cerrado v1 e ignora las notas no admitidas.

```python
from messages import decode_notes

state, version, notes = row
thread = {
    "state": state,
    "version": version,
    "messages": [
        {"message_id": i, "role": role, "content": content}
        for i, role, content in rows
    ],
}
if notes is not None and (decoded := decode_notes(notes)) is not None:
    thread["compression"] = decoded
```

La consulta de disponibilidad anterior termina en la versión 1. Un [cambio de reserva](../python/storage.md#save-even-when-there-are-no-new-messages) también tiene dos mensajes, pero exige guardar cuatro veces. El hilo alcanza la versión 4 y conserva un comprobante. Nunca deduzcas la versión del número de mensajes ni reconstruyas el comprobante a partir del texto de confirmación.

Tras comprimir correctamente, `load` solo devuelve mensajes originales posteriores al último incluido en el resumen. También pueden salir mensajes antiguos sin resumirse, por lo que el ejemplo selecciona mensajes por versión guardada. Por ejemplo, el SDK puede acortar el historial si falla la compresión o una nueva solicitud puede sustituir una propuesta caducada.

La aplicación puede buscar por separado en todo el archivo. El método `agent.restore()` devuelve la conversación conservada y el resultado más reciente. Controla el acceso a ambas tablas.

## Leer el archivo por páginas

Para la pantalla del historial, consulta el archivo por separado de `load`. Comprueba el acceso a la reserva en cada solicitud. Vincula el ID de usuario autenticado, el ID del hilo y el menor ID de mensaje de la página actual. Omite la condición del cursor en la primera página.

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

Invierte el orden de cada página antes de mostrarla. El archivo incluye mensajes que salieron del hilo actual. Aplica las mismas reglas de conservación y eliminación a las dos tablas.

[API de almacenamiento](../reference/python-storage.md)
