---
title: "Almacenamiento (TypeScript)"
sourceRevision: 58da7731391f0157eaf23248316952ea5f33e2f8418e515c58a23694cbacb5d5
---

Llama a `memoryStorage()` para crear un almacén de conversaciones en memoria.

```ts id=storage-memory
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
```

Agent Inside guarda aquí el historial de conversación y el estado de ejecución del agente. Los mensajes del asistente también pueden incluir en `tools` las entradas y salidas de consultas recientes. Limita los resultados a los datos que sea seguro guardar y volver a enviar al modelo. Consulta [qué información se conserva](../reference/context.md#conversation-history).

<!-- text=storage-conversation -->
Pregunta al [agente de disponibilidad](README.md#2-use-the-tool-in-chat) «¿Hay mesa para cuatro esta noche?» y después «¿Y para seis?» en la misma conversación o hilo.

```ts id=storage-conversation
const messages = ['Can you seat four tonight?', 'What about six?']

let threadId: string | undefined

for (const message of messages) {
  const reply = await agent.run(message, {
    storage,
    threadId,
  })
  threadId = reply.threadId

  if (reply.status === 'completed') {
    console.log(reply.output)
  }
}
```

El agente entiende que «¿Y para seis?» se refiere a la disponibilidad de esta noche porque el almacén conserva la primera pregunta y su respuesta.

Cada intercambio de pregunta y respuesta es un turno. Usaremos estos dos turnos para ver cómo funciona el almacenamiento y elegir un formato y un backend para tu aplicación.

## Recuperar la primera respuesta si se pierde

Por defecto, el SDK genera un ID de hilo. Si necesitas recuperar la primera respuesta, genera un UUID nuevo en la aplicación y guárdalo junto con la solicitud antes de enviarla. Usa un almacén con un ámbito definido que conserve los datos tras un reinicio.

```ts id=storage-first-request
const newThreadId = crypto.randomUUID()
// Guarda newThreadId en la sesión del usuario antes de llamar al agente.
const first = await agent.run('Can you seat four tonight?', { storage, newThreadId })
```

Usa `newThreadId` solo para la primera pregunta con `run` o `stream`. Para continuar un chat existente, usa `threadId`. Si se pierde la respuesta, [restaura la conversación](agent.md#retrieve-a-conversation) con el UUID guardado y el mismo ámbito de almacenamiento. Comprueba la solicitud guardada y su resultado antes de reintentarlo.

Si intentas crear otro hilo con un UUID ya guardado, se produce `thread_conflict`. Dos solicitudes simultáneas pueden llamar al modelo o ejecutar herramientas de lectura, pero solo una puede crear el hilo. Si falta el registro, es posible que la primera solicitud siga en curso. Comprueba la operación original antes de enviar otro cambio.

## Cómo funciona el almacenamiento

El objeto `storage` que pasas a `agent.run()` implementa [`ThreadStorage`](../reference/typescript-storage.md#threadstorage).

Puedes cambiar de formato y backend sin modificar las llamadas a `agent.run()` si el nuevo almacén implementa los mismos dos métodos.

| Método asíncrono | Función | Valor devuelto |
| --- | --- | --- |
| `load(id)` | Lee el historial y estado de ejecución del hilo indicado | Un `Thread` o `undefined` si el hilo no existe |
| `save(id, thread, added)` | Guarda juntos el estado del hilo y los mensajes nuevos | `true` si se guarda, `false` si hay conflicto de escritura |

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
| [`memoryStorage()`](#store-conversations-in-memory) | Memoria | Desarrollo local y pruebas |
| [`redisStorage()`](#store-conversations-in-redis-or-valkey) | Redis / Valkey | Compartir conversaciones entre servidores |
| [`durableStorage()`](#store-conversations-in-cloudflare-durable-objects) | Cloudflare Durable Objects | Ejecutar un agente dentro de un Durable Object <!-- feature=storage-durable-objects --> |
| [`webStorage()`](#store-conversations-in-the-browser-with-indexeddb) | IndexedDB | Demostraciones solo en el navegador <!-- feature=storage-indexeddb --> |

#### Guardar conversaciones en memoria

Cada llamada a `memoryStorage()` crea un almacén nuevo. Para continuar una conversación, reutiliza la instancia en las preguntas siguientes.

Las conversaciones en memoria desaparecen al terminar el proceso. Si distintos procesos atienden solicitudes sucesivas, como en una aplicación sin servidor, usa almacenamiento compartido como Redis.

#### Guardar conversaciones en Redis o Valkey

<!-- text=storage-redis -->
Usa [`redisStorage()`](../../examples/storage/README.md#redis-and-valkey) para Redis y Valkey. Pasa un cliente conectado como `client` e incluye el ID de usuario autenticado en `prefix`.

```diff id=storage-redis
- import { memoryStorage } from '@agent-inside/core'
+ import { redisStorage } from '@agent-inside/core/redis'

- const storage = memoryStorage()
+ const userId = 'U1' // Authenticated user ID
+ const storage = redisStorage(client, { prefix: `user:${userId}` })
```

Para U1, la clave es `user:U1:<thread ID>`. Si el servidor A atiende la pregunta sobre la mesa para cuatro, B puede responder «¿Y para seis?» con el mismo prefijo e ID de hilo.

Cambiar de almacén no migra las conversaciones en memoria. Revisa la persistencia de Redis o Valkey si deben sobrevivir a un reinicio.

#### Guardar conversaciones en Cloudflare Durable Objects

<!-- feature=storage-durable-objects -->

Si el agente se ejecuta dentro de un Durable Object, pasa el almacenamiento del objeto a [`durableStorage()`](../../examples/storage/README.md#cloudflare-durable-objects). El primer argumento del constructor del Durable Object es `ctx`.

```diff id=storage-durable-objects
- import { memoryStorage } from '@agent-inside/core'
+ import { durableStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = durableStorage(ctx.storage)
```

Por ejemplo, si asignas un Durable Object por usuario, envía tanto «¿Hay mesa para cuatro esta noche?» como «¿Y para seis?» al objeto de ese usuario.

`durableStorage()` comprueba y actualiza la versión del hilo en una transacción. Cloudflare Workers KV no garantiza la coherencia que requiere la operación.

#### Guardar conversaciones en el navegador con IndexedDB

<!-- feature=storage-indexeddb -->

Usa [`webStorage()`](../../examples/storage/README.md#browser-demos) para conservar conversaciones al recargar la página en una demostración en el navegador.

```diff id=storage-indexeddb
- import { memoryStorage } from '@agent-inside/core'
+ import { webStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = webStorage({ prefix: 'restaurant-demo' })
```

Para continuar en otra pestaña, abre una página del mismo origen en el mismo navegador y usa el mismo prefijo e ID de hilo.

Los usuarios pueden editar los datos del navegador. Usa reservas ficticias y simula las actualizaciones en las demostraciones.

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

`load()` lee el estado de ejecución del hilo T1 y los mensajes activos en la versión 1. En este punto, [`Thread`](../reference/typescript-storage.md#thread-fields) solo contiene los mensajes 1 y 2, la pregunta y respuesta originales.

Una vez obtenida la respuesta, el SDK llama a `save()` con estos argumentos.

<!-- text=storage-save -->
| Argumento | Valor |
| --- | --- |
| `id` | ID del hilo `T1` |
| `thread` | Estado actualizado y los cuatro mensajes. El campo `version` aún contiene la versión anterior, 1 |
| `added` | Mensajes 3 y 4, «¿Y para seis?» y su respuesta |

Insertar los cuatro mensajes de `thread.messages` duplicaría los dos primeros ID. Incrementa la versión a 2 e inserta solo los dos mensajes de `added` para obtener las filas anteriores.

Cuando la compresión elimine un mensaje de `thread.messages`, registra esa versión en `removed_version`. Así `load()` podrá excluirlo y tu aplicación seguirá pudiendo buscar su texto original.

#### Evitar actualizaciones en conflicto

Supón que dos solicitudes leen la versión 1 del mismo hilo. La primera en guardar avanza a la versión 2. La otra aún intenta actualizar a partir de la 1.

Para evitar escrituras obsoletas, `save()` debe verificar y actualizar la versión e insertar los mensajes en una transacción.

- Crea un hilo solo si la versión recibida es 0 y el hilo aún no existe.
- Actualiza un hilo existente solo si la versión almacenada coincide con la recibida.
- Si todo sale bien, incrementa la versión, confirma y devuelve `true`. Si hay conflicto, devuelve `false` sin escribir.

Aquí `agent.run()` genera una excepción `AgentError` con `reason` en `thread_conflict` para la segunda solicitud. [Comprueba el estado actual](agent.md#handle-a-stopped-turn) antes de decidir cómo seguir. Si falla el propio backend, propaga la excepción de `save()`.

#### Guardar incluso sin mensajes nuevos

El usuario inicia una conversación con «Cambia mi reserva a cuatro personas». El precio sube de 200 a 220 dólares antes de la primera aprobación y el usuario acepta la propuesta revisada. El SDK llama a `save()` cuatro veces.

| Cuándo guarda el SDK | Versión anterior | ID en `thread.messages` | ID en `added` | Versión posterior |
| --- | ---: | --- | --- | ---: |
| Presentar la propuesta de $200 | 0 | [1] | [1] | 1 |
| Presentar la propuesta revisada de $220 | 1 | [1] | [] | 2 |
| Tras aprobar, elegir una única solicitud para actualizar la reserva | 2 | [1] | [] | 3 |
| Registrar el resultado de la actualización | 3 | [1, 2] | [2] | 4 |

El segundo y tercer guardado actualizan el estado y la versión del hilo aunque `added` esté vacío. Saltarse uno perdería el precio revisado o la constancia de qué solicitud puede actualizar la reserva.

#### Ejemplo de SQLite

Los ejemplos de [MySQL](../../examples/storage/mysql.ts) y [PostgreSQL](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) implementan `load()` y `save()` con tablas de la aplicación. Veamos cómo usar almacenamiento normalizado con SQLite.

<!-- text=storage-sqlite -->
Coloca [`sqlite.ts`](../../examples/storage/sqlite.ts) junto al código de tu aplicación e impórtalo como se indica.

```diff id=storage-sqlite
- import { memoryStorage } from '@agent-inside/core'
+ import { DatabaseSync } from 'node:sqlite'
+ import { sqliteStorage } from './sqlite'

- const storage = memoryStorage()
+ const db = new DatabaseSync('chat.sqlite')
+ const userId = 'U1' // Authenticated user ID
+ const storage = sqliteStorage(db, userId)
```

<!-- text=storage-sqlite-owner -->
El almacén que devuelve `sqliteStorage()` solo lee y escribe filas que coinciden tanto con el ID de usuario como con el del hilo.

Ejecuta el ejemplo inicial y llama a `db.close()`. Abre el mismo archivo, crea un almacén para el mismo usuario y pasa el ID de hilo original a `load()`. Recuperarás los cuatro mensajes.

[Cómo guarda los hilos y mensajes el ejemplo de SQLite](../examples/typescript-storage.md)

## Resumen

Usa un almacén de instantáneas integrado para continuar una conversación. Normaliza hilos y mensajes si necesitas buscar los mensajes originales tras la compresión.

El almacenamiento también conserva el estado de ejecución del agente. Cuando [solicitas aprobación para modificar una reserva](approval.md), el usuario puede cerrar la aplicación y volver más tarde para revisar la propuesta guardada.
