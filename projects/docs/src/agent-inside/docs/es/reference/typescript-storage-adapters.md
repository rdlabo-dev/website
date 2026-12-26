---
title: "Adaptadores de almacenamiento (TypeScript)"
sourceRevision: 88255904c3414becd800c0ebca45124764d8ab9d0b6717d597d9bff3bb8ff981
---

Cada función devuelve un objeto que implementa la interfaz [`ThreadStorage`](typescript-storage.md#threadstorage). Pásalo como `storage` en el segundo argumento de `agent.run()` para guardar la última instantánea de cada hilo.

| Almacenamiento | Llamada | Importar desde |
| --- | --- | --- |
| Memoria | [`memoryStorage()`](#memorystorage) | `@agent-inside/core` |
| Redis / Valkey | [`redisStorage(client, options?)`](#redisstorage) | `@agent-inside/core/redis` |
| Cloudflare Durable Objects | [`durableStorage(store, options?)`](#durablestorage) | `@agent-inside/core` |
| IndexedDB | [`webStorage(options?)`](#webstorage) | `@agent-inside/core` |

## Claves de almacenamiento

Los tres adaptadores de almacenamiento externo aceptan un objeto opcional `options` de tipo `{ prefix?: string }`. Su valor predeterminado es `{}`.

| Propiedad `prefix` | Clave de almacenamiento |
| --- | --- |
| Omitida (valor predeterminado `'agent-inside'`) | `agent-inside:<thread ID>` |
| `'user:U1'` | `user:U1:<thread ID>` |
| Cadena vacía `''` | `<thread ID>` |

Para aislar los hilos de cada usuario, deriva el prefijo de la identidad autenticada en la aplicación. Usa el mismo prefijo al volver a cargar el hilo.

## `memoryStorage()`

Esta función no acepta argumentos. Cada llamada crea un `Map` nuevo. Reutiliza la misma instancia para las conversaciones de un usuario en un mismo proceso. Los datos desaparecen al finalizar el proceso.

## `redisStorage()`

El primer argumento, `client`, debe ser un cliente `node-redis` conectado con un método `eval(script, { keys, arguments })`. El segundo argumento opcional configura las [claves de almacenamiento](#storage-keys).

```ts
import { redisStorage } from '@agent-inside/core/redis'

const storage = redisStorage(client, { prefix: 'user:U1' })
```

Las lecturas y escrituras ejecutan scripts Lua. Conéctate a un nodo principal que admita escrituras y scripts. Consulta el [ejemplo de Redis y Valkey](../../examples/storage/README.md#redis-and-valkey).

## `durableStorage()`

El primer argumento, `store`, es obligatorio. Dentro de un Durable Object, pasa `ctx.storage` con sus métodos `get()` y `transaction()`. El segundo argumento opcional configura las [claves de almacenamiento](#storage-keys).

```ts
import { durableStorage } from '@agent-inside/core'

const storage = durableStorage(ctx.storage)
```

El adaptador comprueba la versión y aplica la actualización en una transacción. Dirige las solicitudes de un mismo hilo al [mismo Durable Object](../../examples/storage/README.md#cloudflare-durable-objects).

## `webStorage()`

El primer argumento opcional configura las [claves de almacenamiento](#storage-keys). El adaptador usa el almacén de objetos `threads` en la base de datos `agent-inside:threads` de IndexedDB. Si no hay IndexedDB, la llamada lanza `Error: IndexedDB is unavailable`.

Los usuarios del navegador pueden leer y modificar las instantáneas. Limita el uso de este adaptador a [demostraciones con datos sintéticos](../../examples/storage/README.md#browser-demos).
