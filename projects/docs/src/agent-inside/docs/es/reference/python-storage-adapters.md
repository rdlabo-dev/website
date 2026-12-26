---
title: "Adaptadores de almacenamiento (Python)"
sourceRevision: c18532c4d554298842bab6e34a1049cf6a946ab0e115988fb93f26f878fd3c98
---

Cada función devuelve un objeto que implementa el protocolo [`ThreadStorage`](python-storage.md#threadstorage). Pásalo como `storage` a `agent.run()` para guardar la última instantánea de cada hilo.

| Almacenamiento | Llamada | Importar desde |
| --- | --- | --- |
| Memoria | [`memory_storage()`](#memory_storage) | `agent_inside` |
| Redis / Valkey | [`redis_storage(client, *, prefix="agent-inside")`](#redis_storage) | `agent_inside.redis` |

## `memory_storage()`

Esta función no acepta argumentos. Cada llamada crea un almacén independiente. Reutiliza la misma instancia para las conversaciones de un usuario en un mismo bucle de eventos. Los datos desaparecen al finalizar el proceso.

```python
from agent_inside import memory_storage

storage = memory_storage()
```

## `redis_storage()`

| Argumento | Tipo | Obligatorio | Valor predeterminado |
| --- | --- | --- | --- |
| `client` | Cliente con método `eval(script, numkeys, *keys_and_args)` asíncrono | Sí | — |
| `prefix` | `str`, solo por nombre | No | `"agent-inside"` |

Las lecturas y escrituras ejecutan scripts Lua. Conecta un cliente `redis.asyncio` a un nodo principal que admita escrituras y ejecución de scripts.

```python
from agent_inside.redis import redis_storage

storage = redis_storage(client, prefix="user:U1")
```

Para aislar los hilos de cada usuario, deriva el prefijo de la identidad autenticada en la aplicación. Usa el mismo prefijo al volver a cargar el hilo.

| Argumento `prefix` | Clave de almacenamiento |
| --- | --- |
| Omitido | `agent-inside:<thread ID>` |
| `"user:U1"` | `user:U1:<thread ID>` |
| Cadena vacía `""` | `<thread ID>` |

Consulta el [ejemplo de Redis y Valkey](../../examples/storage/README.md#redis-and-valkey) para crear el cliente y configurar el almacenamiento.
