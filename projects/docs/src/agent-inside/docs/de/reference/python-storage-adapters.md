---
title: "Speicheradapter (Python)"
sourceRevision: c18532c4d554298842bab6e34a1049cf6a946ab0e115988fb93f26f878fd3c98
---

Jede Funktion gibt ein Objekt zurück, das das Protokoll [`ThreadStorage`](python-storage.md#threadstorage) implementiert. Übergeben Sie es als `storage` an `agent.run()`, um den aktuellen Stand jedes Threads zu speichern.

| Speicher | Aufruf | Importieren aus |
| --- | --- | --- |
| Arbeitsspeicher | [`memory_storage()`](#memory_storage) | `agent_inside` |
| Redis / Valkey | [`redis_storage(client, *, prefix="agent-inside")`](#redis_storage) | `agent_inside.redis` |

## `memory_storage()`

Diese Funktion hat keine Argumente. Jeder Aufruf erstellt einen unabhängigen Speicher. Verwenden Sie für die Gespräche eines Nutzers innerhalb einer Ereignisschleife dieselbe Instanz. Beim Beenden des Prozesses gehen die Daten verloren.

```python
from agent_inside import memory_storage

storage = memory_storage()
```

## `redis_storage()`

| Argument | Typ | Erforderlich | Standardwert |
| --- | --- | --- | --- |
| `client` | Client mit einer asynchronen Methode `eval(script, numkeys, *keys_and_args)` | Ja | — |
| `prefix` | `str`, nur als Schlüsselwortargument | Nein | `"agent-inside"` |

Lese- und Schreibzugriffe führen Lua-Skripte aus. Verbinden Sie einen `redis.asyncio`-Client mit einem beschreibbaren Primärserver, der die Skriptausführung erlaubt.

```python
from agent_inside.redis import redis_storage

storage = redis_storage(client, prefix="user:U1")
```

Leiten Sie das Präfix aus der authentifizierten Identität in Ihrer App ab, um die Threads der einzelnen Nutzer zu trennen. Verwenden Sie beim erneuten Laden dasselbe Präfix.

| Argument `prefix` | Speicherschlüssel |
| --- | --- |
| Weggelassen | `agent-inside:<thread ID>` |
| `"user:U1"` | `user:U1:<thread ID>` |
| Leere Zeichenkette `""` | `<thread ID>` |

Wie Sie den Client erstellen und den Speicher konfigurieren, zeigt das [Beispiel für Redis und Valkey](../../examples/storage/README.md#redis-and-valkey).
