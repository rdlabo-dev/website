---
title: "Almacenamiento (Python)"
sourceRevision: 6d3ce1aa3f7f3f2a3d60c3948b51b0223dd1523b26a836b67a8ed001ff2342e5
---

Llama a `memory_storage()` para crear un almacén de conversaciones en memoria.

```python id=storage-memory
from agent_inside import memory_storage

storage = memory_storage()
```

Agent Inside guarda aquí el historial de conversación y el estado de ejecución del agente. Los mensajes del asistente también pueden incluir en `tools` las entradas y salidas de consultas recientes. Limita los resultados a los datos que sea seguro guardar y volver a enviar al modelo. Consulta [qué información se conserva](../reference/context.md#conversation-history).

Pregunta «¿Hay mesa para cuatro esta noche?» y «¿Y para seis?» en la misma conversación o hilo. En el [inicio rápido](README.md#2-use-the-tool-in-chat), busca `main()` y sustituye las líneas de `reply = await agent.run(...)` a `print(reply.output)` por este código. Déjalo dentro del bloque `async with` con la misma sangría que la definición de `agent`.

```python id=storage-conversation
messages = ["Can you seat four tonight?", "What about six?"]
thread_id: str | None = None

for message in messages:
    reply = await agent.run(message, storage=storage, thread_id=thread_id)
    thread_id = reply.thread_id
    if reply.status == "completed":
        print(reply.output)
```

El agente entiende que «¿Y para seis?» se refiere a la disponibilidad de esta noche porque el almacén conserva la primera pregunta y su respuesta.

Cada intercambio de pregunta y respuesta es un turno. Usaremos estos dos turnos para ver cómo funciona el almacenamiento y elegir un formato y un backend para tu aplicación.

## Recuperar la primera respuesta si se pierde

Por defecto, el SDK genera un ID de hilo. Si necesitas recuperar la primera respuesta, genera un UUID nuevo en la aplicación y guárdalo junto con la solicitud antes de enviarla. Usa un almacén con un ámbito definido que conserve los datos tras un reinicio.

```python id=storage-first-request
from uuid import uuid4

new_thread_id = str(uuid4())
# Persist new_thread_id in the user's session before calling the agent.
first = await agent.run("Can you seat four tonight?", storage=storage, new_thread_id=new_thread_id)
```

Usa `new_thread_id` solo para la primera pregunta con `run` o `stream`. Para continuar un chat existente, usa `thread_id`. Si se pierde la respuesta, [restaura la conversación](agent.md#retrieve-a-conversation) con el UUID guardado y el mismo ámbito de almacenamiento. Comprueba la solicitud guardada y su resultado antes de reintentarlo.

Si intentas crear otro hilo con un UUID ya guardado, se produce `thread_conflict`. Dos solicitudes simultáneas pueden llamar al modelo o ejecutar herramientas de lectura, pero solo una puede crear el hilo. Si falta el registro, es posible que la primera solicitud siga en curso. Comprueba la operación original antes de enviar otro cambio.

## Cómo funciona el almacenamiento

El objeto `storage` que pasas a `agent.run()` implementa [`ThreadStorage`](../reference/python-storage.md#threadstorage).

Puedes cambiar de formato y backend sin modificar las llamadas a `agent.run()` si el nuevo almacén implementa los mismos dos métodos.

| Método asíncrono | Función | Valor devuelto |
| --- | --- | --- |
| `load(thread_id)` | Lee el historial y estado de ejecución del hilo indicado | Un `Thread` o `None` si el hilo no existe |
| `save(thread_id, thread, added)` | Guarda juntos el estado del hilo y los mensajes nuevos | `True` si se guarda, `False` si hay conflicto de escritura |

El SDK llama a ambos métodos. Guarda la primera pregunta y respuesta con `save()`. Al recibir «¿Y para seis?», llama a `load()` para leer el mismo hilo y a `save()` para actualizarlo tras responder.

Cada guardado correcto incrementa en uno la versión del hilo. Vale 1 tras la primera respuesta y 2 tras la segunda.

Pasar un ID de usuario en `context` no restringe el acceso a los hilos. La aplicación debe verificar los permisos y limitar qué hilos puede leer y modificar el usuario.

## Elegir un formato de almacenamiento

Al crecer la conversación, el SDK puede [resumir intercambios anteriores para comprimir el historial enviado al modelo](../reference/context.md#long-conversations). Quizá la interfaz aún necesite mostrar la pregunta original «¿Hay mesa para cuatro esta noche?».

Elige el formato según necesites o no los mensajes originales tras comprimir.

| Formato | Unidad de almacenamiento | Tras la compresión |
| --- | --- | --- |
| [Instantánea](#save-thread-snapshots) | Un registro por hilo | Al sobrescribir la instantánea se pierde el texto original de los mensajes resumidos |
| [Registros normalizados](#normalize-threads-and-messages) | Registros separados para el estado del hilo y cada mensaje | Añadir mensajes conserva el texto original para búsquedas |

En ambos casos `load()` devuelve un `Thread`. En SQLite, por ejemplo, puedes guardar la instantánea en una fila o normalizar los datos en varias tablas.

### Guardar instantáneas de hilos

Para continuar una conversación, guarda juntos el estado y los mensajes tal como aparecen en el argumento `thread` de `save()`. Esta instantánea contiene todo el hilo de ese momento, incluidos los mensajes nuevos. No hace falta guardar `added` aparte.

Elige un almacén de instantáneas para tu entorno.

| Función | Backend | Uso típico |
| --- | --- | --- |
| [`memory_storage()`](#store-conversations-in-memory) | Memoria | Desarrollo local y pruebas |
| [`redis_storage()`](#store-conversations-in-redis-or-valkey) | Redis / Valkey | Compartir conversaciones entre servidores |

#### Guardar conversaciones en memoria

Cada llamada a `memory_storage()` crea un almacén nuevo. Para continuar una conversación, reutiliza la instancia en las preguntas siguientes.

Las conversaciones en memoria desaparecen al terminar el proceso. Si distintos procesos atienden solicitudes sucesivas, como en una aplicación sin servidor, usa almacenamiento compartido como Redis.

#### Guardar conversaciones en Redis o Valkey

Usa [`redis_storage()`](../../examples/storage/README.md#redis-and-valkey) para Redis y Valkey. Pasa un cliente asíncrono conectado (`redis.asyncio`) como `client` e incluye el ID de usuario autenticado en `prefix`.

```diff id=storage-redis
- from agent_inside import memory_storage
+ from agent_inside.redis import redis_storage

- storage = memory_storage()
+ user_id = "U1"  # Authenticated user ID
+ storage = redis_storage(client, prefix=f"user:{user_id}")
```

Para U1, la clave es `user:U1:<thread ID>`. Si el servidor A atiende la pregunta sobre la mesa para cuatro, B puede responder «¿Y para seis?» con el mismo prefijo e ID de hilo.

Cambiar de almacén no migra las conversaciones en memoria. Revisa la persistencia de Redis o Valkey si deben sobrevivir a un reinicio.

### Normalizar hilos y mensajes

Una aplicación que agrupa conversaciones por usuario necesita datos de hilo distintos de otra que las agrupa por reserva.

Las tablas y columnas dependen de tu aplicación y su modelo de datos. El SDK deja el diseño en tus manos. Implementa `ThreadStorage` con tus tablas.

Esto guarda el [ejemplo de SQLite](#sqlite-example) tras los dos turnos anteriores. Hemos abreviado el ID del hilo a `T1` y omitido algunas columnas para mayor claridad.

La tabla `agent_inside_threads` contiene una fila para U1. El SDK aún no ha comprimido el historial, así que `compression` es `NULL`.

| thread_id | user_id | version | compression |
| --- | --- | ---: | --- |
| T1 | U1 | 2 | `NULL` |

La tabla `agent_inside_messages` contiene cuatro filas con el mismo ID de hilo. La columna `added_version` indica en qué versión apareció cada mensaje por primera vez.

| thread_id | message_id | role | content | added_version |
| --- | ---: | --- | --- | ---: |
| T1 | 1 | user | ¿Hay mesa para cuatro esta noche? | 1 |
| T1 | 2 | assistant | Tenemos mesas a las 19:00 y a las 20:00. | 1 |
| T1 | 3 | user | ¿Y para seis? | 2 |
| T1 | 4 | assistant | Tenemos mesa para seis a las 20:00. | 2 |

#### Implementar `ThreadStorage`

Sigue las lecturas y escrituras de «¿Y para seis?».

`load()` lee el estado de ejecución del hilo T1 y los mensajes activos en la versión 1. En este punto, [`Thread`](../reference/python-storage.md#thread-fields) solo contiene los mensajes 1 y 2, la pregunta y respuesta originales.

Una vez obtenida la respuesta, el SDK llama a `save()` con estos argumentos.

| Argumento | Valor |
| --- | --- |
| `thread_id` | ID del hilo `T1` |
| `thread` | Estado actualizado y los cuatro mensajes. La clave `version` aún contiene la versión anterior, 1 |
| `added` | Mensajes 3 y 4, «¿Y para seis?» y su respuesta |

Insertar los cuatro mensajes de `thread["messages"]` duplicaría los dos primeros ID. Incrementa la versión a 2 e inserta solo los dos mensajes de `added` para obtener las filas anteriores.

Cuando la compresión elimine un mensaje de `thread["messages"]`, registra esa versión en `removed_version`. Así `load()` podrá excluirlo y tu aplicación seguirá pudiendo buscar su texto original.

#### Evitar actualizaciones en conflicto

Supón que dos solicitudes leen la versión 1 del mismo hilo. La primera en guardar avanza a la versión 2. La otra aún intenta actualizar a partir de la 1.

Para evitar escrituras obsoletas, `save()` debe verificar y actualizar la versión e insertar los mensajes en una transacción.

- Crea un hilo solo si la versión recibida es 0 y el hilo aún no existe.
- Actualiza un hilo existente solo si la versión almacenada coincide con la recibida.
- Si todo sale bien, incrementa la versión, confirma y devuelve `True`. Si hay conflicto, devuelve `False` sin escribir.

Aquí `agent.run()` genera una excepción `AgentError` con `reason` en `thread_conflict` para la segunda solicitud. [Comprueba el estado actual](agent.md#handle-a-stopped-turn) antes de decidir cómo seguir. Si falla el propio backend, propaga la excepción de `save()`.

#### Guardar incluso sin mensajes nuevos

El usuario inicia una conversación con «Cambia mi reserva a cuatro personas». El precio sube de 200 a 220 dólares antes de la primera aprobación y el usuario acepta la propuesta revisada. El SDK llama a `save()` cuatro veces.

| Cuándo guarda el SDK | Versión anterior | ID en `thread["messages"]` | ID en `added` | Versión posterior |
| --- | ---: | --- | --- | ---: |
| Presentar la propuesta de $200 | 0 | [1] | [1] | 1 |
| Presentar la propuesta revisada de $220 | 1 | [1] | [] | 2 |
| Tras aprobar, elegir una única solicitud para actualizar la reserva | 2 | [1] | [] | 3 |
| Registrar el resultado de la actualización | 3 | [1, 2] | [2] | 4 |

El segundo y tercer guardado actualizan el estado y la versión del hilo aunque `added` esté vacío. Saltarse uno perdería el precio revisado o la constancia de qué solicitud puede actualizar la reserva.

#### Ejemplo de SQLite

Los ejemplos de [MySQL](../../examples/storage/mysql_store.py) y [PostgreSQL](../../examples/storage/postgres_store.py) implementan `load()` y `save()` con tablas de la aplicación. Veamos cómo usar almacenamiento normalizado con SQLite.

Coloca [`sqlite_store.py`](../../examples/storage/sqlite_store.py) y [`messages.py`](../../examples/storage/messages.py) junto al código de tu aplicación e importa el almacén como se indica.

```diff id=storage-sqlite
- from agent_inside import memory_storage
+ import sqlite3
+ from sqlite_store import SQLiteStorage

- storage = memory_storage()
+ db = sqlite3.connect("chat.sqlite", autocommit=True)
+ user_id = "U1"  # Authenticated user ID
+ storage = SQLiteStorage(db, user_id)
```

La instancia de `SQLiteStorage` solo lee y escribe filas que coinciden tanto con el ID de usuario como con el del hilo.

Ejecuta el ejemplo inicial y llama a `db.close()`. Abre el mismo archivo, crea un almacén para el mismo usuario y pasa el ID de hilo original a `load()`. Recuperarás los cuatro mensajes.

[Cómo guarda los hilos y mensajes el ejemplo de SQLite](../examples/python-storage.md)

## Resumen

Usa un almacén de instantáneas integrado para continuar una conversación. Normaliza hilos y mensajes si necesitas buscar los mensajes originales tras la compresión.

El almacenamiento también conserva el estado de ejecución del agente. Cuando [solicitas aprobación para modificar una reserva](approval.md), el usuario puede cerrar la aplicación y volver más tarde para revisar la propuesta guardada.
