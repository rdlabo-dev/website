---
title: "Gespräche in SQLite speichern (TypeScript)"
sourceRevision: 350c76bf4a382e81507d09177d0be0ef11ec9d3ce3603a6353080d04c25bf609
---

Machen Sie Originalnachrichten auch nach der Zusammenfassung durch das SDK durchsuchbar. Legen Sie [`sqlite.ts`](../../examples/storage/sqlite.ts) im App-Verzeichnis ab und ersetzen Sie den Arbeitsspeicher durch diesen Code.

```ts
import { DatabaseSync } from 'node:sqlite'
import { sqliteStorage } from './sqlite'

const db = new DatabaseSync('chat.sqlite')
const userId = 'U1' // ID des authentifizierten Nutzers
const storage = sqliteStorage(db, userId)
```

Die Funktion `sqliteStorage()` erstellt die Tabellen und liefert ein Objekt, das [`ThreadStorage`](../reference/typescript-storage.md#threadstorage) implementiert. Betrachten wir die SQL-Anweisungen von `save()` und `load()` zum Speichern und Abrufen eines [Gesprächs mit zwei Runden](../typescript/storage.md).

## Tabellen entwerfen

Die beiden folgenden Tabellen zeigen einen möglichen Aufbau. Sie können die Felder auch vorhandenen Tabellen zuordnen.

Jeder Thread nutzt einen vom SDK erzeugten, global eindeutigen `thread_id` als Primärschlüssel. Speichern Sie die `user_id` des Inhabers nur in der Thread-Zeile. Jede Nachricht verweist per `thread_id` auf ihren Thread, sodass jedes Gespräch mit `message_id` 1 beginnen kann.

Ein Nutzer kann mehrere Buchungen haben. Prüfen Sie bei jedem Vorgang einschließlich Freigabe und Wiederherstellung die Zuordnung des Threads zur Zielbuchung. Sind Nutzer-IDs nur innerhalb eines Mandanten eindeutig, speichern Sie `tenant_id` am Thread und prüfen Sie beide IDs bei jedem Lesen und Aktualisieren.

| Beispieltabelle | Von der App gespeicherte Daten |
| --- | --- |
| `agent_inside_threads` | Primärschlüssel `thread_id`. Jede Zeile enthält `user_id`, `state`, `version` und eine optionale Zusammenfassung zur Verlaufskomprimierung. |
| `agent_inside_messages` | Primärschlüssel `(thread_id, message_id)`. Jede Zeile enthält Rolle, Text und die Versionen, in denen die Nachricht zum Gespräch hinzukam und es verließ. |

Für andere Datenbanken siehe Beispielimplementierungen und [Einrichtungsanleitung](../../examples/storage/README.md#your-own-repository).

| Datenbank | Repository-Beispielimplementierung | Beispielschema |
| --- | --- | --- |
| PostgreSQL | [pg](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [mysql2](../../examples/storage/mysql.ts) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [node:sqlite](../../examples/storage/sqlite.ts) | Vom Beispiel erstellt |

## Thread und neue Nachrichten speichern

Beim ersten Speichern hat der Thread Version 0. Die Methode `save()` startet mit `BEGIN IMMEDIATE` eine Transaktion und erstellt den Thread mit Version 1. Bei vorhandener ID beendet sie die Transaktion ohne Schreibzugriff und liefert `false`.

```sql
INSERT INTO agent_inside_threads (user_id, thread_id, state, version, compression)
VALUES (?, ?, ?, 1, ?)
ON CONFLICT(thread_id) DO NOTHING;
```

Führen Sie diese Anweisung in derselben Transaktion für jede Nachricht in `added` einmal aus. Binden Sie Thread-ID, Nachrichten-ID, Rolle, Originaltext und neue Version (beim ersten Speichern 1).

```sql
INSERT INTO agent_inside_messages
  (thread_id, message_id, role, content, added_version, removed_version)
VALUES (?, ?, ?, ?, ?, NULL);
```

Schreiben Sie erst nach allen erfolgreichen Einfügungen fest. Rollen Sie bei einer Ausnahme die Transaktion zurück und reichen Sie die Ausnahme an den Aufrufer weiter.

Führen Sie beim weiteren Speichern diese Anweisung innerhalb der Transaktion aus. Binden Sie neuen Zustand, Zusammenfassung (oder `NULL`), authentifizierte Nutzer-ID, Thread-ID und gelesene Version.

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

Bei fehlender Zeile liefern Sie `false` ohne Änderungen. Markieren Sie sonst die aus dem aktiven Verlauf entfernten Nachrichten. Binden Sie neue Version, ID des aktualisierten Threads und ein JSON-Array der verbleibenden Nachrichten-IDs wie `[3,4]`.

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

Fügen Sie mit dem vorigen `INSERT` neue Nachrichten hinzu und führen Sie den Commit aus. Schreiben Sie das Thread-Update auch bei leerem `added` fest.

Eine Zusammenfassung der Nachrichten 1 und 2 in Version 3 setzt etwa `removed_version = 3` in beiden Zeilen. Wer bereits Version 2 abgerufen hat, kann beide Nachrichten noch lesen. Version 3 liefert die Zusammenfassung und die übrigen Originalnachrichten.

## Aktive Nachrichten und Thread-Zustand laden

Beim Gesprächsabruf durch `agent.restore()` liest die Methode `load()` des SQLite-Adapters die gespeicherten Zeilen in zwei Schritten.

Suchen Sie den Thread anhand der authentifizierten Nutzer-ID und der angeforderten Thread-ID. Liefern Sie bei fehlender Zeile `undefined` und speichern Sie sonst das Ergebnis als `row`.

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

Lesen Sie anschließend die in der gelesenen Version aktiven Nachrichten. Binden Sie dieselbe Nutzer- und Thread-ID und verwenden Sie `row.version` für beide Versionsprüfungen. So bleiben Thread und Nachrichten auch bei einer neuen Speicherung zwischen beiden Abfragen konsistent.

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

Die Abfrage nutzt `json_quote`, damit Node.js auch Nachrichten mit NUL-Zeichen vollständig lesen kann. Dekodieren Sie den Text in Anführungszeichen mit `JSON.parse`.

Kombinieren Sie zuletzt `row` und die geordneten Nachrichten der zweiten Abfrage (`rows`) zum Thread. Das Beispiel nutzt die obigen Spaltennamen. [sqlite.ts](../../examples/storage/sqlite.ts) nutzt einen SQL-Alias für `messageId` und lässt ungültige Zusammenfassungen weg.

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

Die Zahl der Nachrichten kann von der Zahl der Speichervorgänge abweichen. Nutzen Sie für die Thread-Version immer `row.version`.

Ältere Nachrichten können ohne Zusammenfassung entfallen. Bestimmen Sie anhand der gespeicherten Version, welche Nachrichten `load()` liefert.

## Archiv seitenweise lesen

Die Methode `agent.restore()` liefert den im aktuellen Thread erhaltenen Verlauf und das letzte Ergebnis. Fragen Sie für bei der Komprimierung entfernte Nachrichten direkt die Nachrichtentabelle ab.

Prüfen Sie den Buchungszugriff pro Seitenanfrage. Lassen Sie für die erste Seite `message_id < ?` weg und binden Sie authentifizierte Nutzer-ID und Thread-ID. Übergeben Sie für die nächste Seite die kleinste sichtbare Nachrichten-ID als drittes Argument.

```sql
SELECT message_id, role, json_quote(content) AS content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

Dekodieren Sie den Text in Anführungszeichen mit `JSON.parse`. Kehren Sie jede Seite vor der Anzeige um. Nutzen Sie für beide Tabellen dieselben Aufbewahrungs- und Löschregeln.
