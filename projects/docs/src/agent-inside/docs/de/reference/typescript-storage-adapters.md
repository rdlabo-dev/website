---
title: "Speicheradapter (TypeScript)"
sourceRevision: 88255904c3414becd800c0ebca45124764d8ab9d0b6717d597d9bff3bb8ff981
---

Jede Funktion gibt ein Objekt zurück, das die Schnittstelle [`ThreadStorage`](typescript-storage.md#threadstorage) implementiert. Übergeben Sie es als `storage` im zweiten Argument von `agent.run()`, um den aktuellen Stand jedes Threads zu speichern.

| Speicher | Aufruf | Importieren aus |
| --- | --- | --- |
| Arbeitsspeicher | [`memoryStorage()`](#memorystorage) | `@agent-inside/core` |
| Redis / Valkey | [`redisStorage(client, options?)`](#redisstorage) | `@agent-inside/core/redis` |
| Cloudflare Durable Objects | [`durableStorage(store, options?)`](#durablestorage) | `@agent-inside/core` |
| IndexedDB | [`webStorage(options?)`](#webstorage) | `@agent-inside/core` |

## Speicherschlüssel

Die drei Adapter mit externem Speicher akzeptieren ein optionales Objekt `options` vom Typ `{ prefix?: string }`. Standardwert ist `{}`.

| Eigenschaft `prefix` | Speicherschlüssel |
| --- | --- |
| Weggelassen (Standardwert `'agent-inside'`) | `agent-inside:<thread ID>` |
| `'user:U1'` | `user:U1:<thread ID>` |
| Leere Zeichenkette `''` | `<thread ID>` |

Leiten Sie das Präfix aus der authentifizierten Identität in Ihrer App ab, um die Threads der einzelnen Nutzer zu trennen. Verwenden Sie beim erneuten Laden dasselbe Präfix.

## `memoryStorage()`

Diese Funktion hat keine Argumente. Jeder Aufruf erstellt eine neue Instanz von `Map`. Verwenden Sie für die Gespräche eines Nutzers innerhalb eines Prozesses dieselbe Instanz. Beim Beenden des Prozesses gehen die Daten verloren.

## `redisStorage()`

Das erste Argument `client` muss ein verbundener `node-redis`-Client mit einer Methode `eval(script, { keys, arguments })` sein. Das optionale zweite Argument konfiguriert die [Speicherschlüssel](#storage-keys).

```ts
import { redisStorage } from '@agent-inside/core/redis'

const storage = redisStorage(client, { prefix: 'user:U1' })
```

Lese- und Schreibzugriffe führen Lua-Skripte aus. Verbinden Sie sich mit einem beschreibbaren Primärserver, der Skripte erlaubt. Siehe [Beispiel für Redis und Valkey](../../examples/storage/README.md#redis-and-valkey).

## `durableStorage()`

Das erste Argument `store` ist erforderlich. Übergeben Sie innerhalb eines Durable Object `ctx.storage` mit den Methoden `get()` und `transaction()`. Das optionale zweite Argument konfiguriert die [Speicherschlüssel](#storage-keys).

```ts
import { durableStorage } from '@agent-inside/core'

const storage = durableStorage(ctx.storage)
```

Der Adapter prüft die Version und aktualisiert die Daten in einer Transaktion. Leiten Sie die Anfragen eines Threads an [dasselbe Durable Object](../../examples/storage/README.md#cloudflare-durable-objects).

## `webStorage()`

Das optionale erste Argument konfiguriert die [Speicherschlüssel](#storage-keys). Der Adapter nutzt den Objektspeicher `threads` in der IndexedDB-Datenbank `agent-inside:threads`. Fehlt IndexedDB, löst der Funktionsaufruf `Error: IndexedDB is unavailable` aus.

Browsernutzer können die Momentaufnahmen lesen und ändern. Verwenden Sie diesen Adapter nur für [Demos mit synthetischen Daten](../../examples/storage/README.md#browser-demos).
