---
title: "Threads und Nachrichten in SQL speichern (Python)"
sourceRevision: 3e6723f0a093445c1d8c53fe99959cec4f8fa13c0f7c8ec921656198f817706f
---

## Tabellen entwerfen

Die beiden folgenden Tabellen zeigen einen möglichen Aufbau. Sie können dieselben Felder auch vorhandenen Tabellen zuordnen. Hier nutzen Buchungs- und Bestandsdialoge beide Tabellen gemeinsam.

Jeder Thread nutzt einen vom SDK erzeugten, global eindeutigen `thread_id` als Primärschlüssel. Speichern Sie die `user_id` des Inhabers nur in der Thread-Zeile. Jede Nachricht verweist per `thread_id` auf ihren Thread, sodass jedes Gespräch mit `message_id` 1 beginnen kann.

Ein Nutzer kann mehrere Buchungen haben. Prüfen Sie bei jedem Vorgang einschließlich Freigabe und Wiederherstellung die Zuordnung des Threads zur Zielbuchung. Sind Nutzer-IDs nur innerhalb eines Mandanten eindeutig, speichern Sie `tenant_id` am Thread und prüfen Sie beide IDs bei jedem Lesen und Aktualisieren.

| Beispieltabelle | Von der App gespeicherte Daten |
| --- | --- |
| `agent_inside_threads` | Primärschlüssel `thread_id`. Jede Zeile enthält `user_id`, `state`, `version` und eine optionale Zusammenfassung zur Verlaufskomprimierung. |
| `agent_inside_messages` | Primärschlüssel `(thread_id, message_id)`. Jede Zeile enthält Rolle, Text und die Versionen, in denen die Nachricht zum Gespräch hinzukam und es verließ. |

Siehe Beispiele für Ihre Datenbank und [Einrichtungsanleitung](../../examples/storage/README.md#your-own-repository).

| Datenbank | Repository-Beispielimplementierung | Beispielschema |
| --- | --- | --- |
| PostgreSQL | [asyncpg](../../examples/storage/postgres_store.py) | [threads.sql](../../examples/typescript/serverless-nestjs/threads.sql) |
| MySQL | [aiomysql](../../examples/storage/mysql_store.py) | [mysql.sql](../../examples/storage/mysql.sql) |
| SQLite | [sqlite3](../../examples/storage/sqlite_store.py) | Vom Beispiel erstellt |

Der [Code zur Nachrichtenkonvertierung](../../examples/storage/messages.py) ordnet das gemeinsame SQL-Format Python-Feldern zu. Er wandelt in gespeicherten Zusammenfassungen auch `messageId` in `message_id` um.

## Thread in SQLite speichern

Der [SQLite-Adapter](../../examples/storage/sqlite_store.py) ordnet jeden Thread dem authentifizierten Nutzer zu. Richten Sie `agent` mit dem [Verfügbarkeitstool](../python/agent.md) ein. Führen Sie die folgenden Python-Beispiele bei geöffnetem Modellclient in derselben asynchronen Funktion aus. Das Beispiel speichert ein Gespräch für U1.

```python
import sqlite3
from sqlite_store import SQLiteStorage

db = sqlite3.connect(":memory:", autocommit=True)
user_id = "U1"  # Authenticated user ID
storage = SQLiteStorage(db, user_id)
first = await agent.run("Can you seat four tonight?", storage=storage)
```

## Thread und neue Nachrichten speichern

Nach der ersten Antwort ruft das SDK `save` mit Version 0 und zwei neuen Nachrichten auf. Der SQLite-Adapter schreibt diese Zeilen in einer Transaktion fest.

| Tabelle | Zeilen nach der ersten Antwort |
| --- | --- |
| `agent_inside_threads` | Eine Zeile für diesen Nutzer und Thread mit unverändertem `state` des SDK, Version 1 und `compression` auf `NULL` gesetzt. |
| `agent_inside_messages` | Zwei Zeilen mit `added_version = 1` und `removed_version = NULL`. Nachricht 1 ist die Nutzerfrage und Nachricht 2 die Antwort des Assistenten. |

Starten Sie bei Version 0 eine Transaktion und erstellen Sie den Thread. Bei vorhandener ID rollen Sie die Transaktion zurück und melden einen Konflikt.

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

Führen Sie den Commit erst nach allen erfolgreichen Einfügungen aus. Verwenden Sie auch bei Folgeaufrufen eine Transaktion je Speichervorgang.

1. Gleichen Sie Nutzer, Thread und [übergebene Version](../reference/python-storage.md#load-and-save) ab. Speichern Sie neuen Zustand und Zusammenfassung und erhöhen Sie die Version. Fehlt die Zusammenfassung, löschen Sie die alte.
2. Setzen Sie bei jeder zuvor aktiven Nachricht, die in `thread["messages"]` fehlt, `removed_version` auf die neue Version. Behalten Sie den Originaltext bei.
3. Fügen Sie nur Nachrichten aus `added` ein und setzen Sie `added_version` auf die neue Version. Schreiben Sie alle Änderungen gemeinsam fest oder rollen Sie die Transaktion zurück.

Aktualisieren Sie einen vorhandenen SQLite-Thread nur bei unveränderter Version. Binden Sie neuen Zustand, Zusammenfassung (oder `NULL`), authentifizierte Nutzer-ID, Thread-ID und übergebene Version.

```sql
UPDATE agent_inside_threads
SET state = ?, compression = ?, version = version + 1
WHERE user_id = ? AND thread_id = ? AND version = ?;
```

Bei fehlender Übereinstimmung rollen Sie die Transaktion zurück und liefern `False`. Markieren Sie sonst die aus dem aktiven Verlauf entfernten Nachrichten. Binden Sie die neue Version, die ID des aktualisierten Threads und ein JSON-Array der verbleibenden Nachrichten-IDs wie `[3,4]`.

```sql
UPDATE agent_inside_messages
SET removed_version = ?
WHERE thread_id = ? AND removed_version IS NULL
  AND message_id NOT IN (SELECT value FROM json_each(?));
```

Fügen Sie mit dem vorigen `INSERT` neue Nachrichten hinzu und führen Sie den Commit aus. Schreiben Sie das Thread-Update auch bei leerem `added` fest.

Eine Zusammenfassung der Nachrichten 1 und 2 in Version 3 setzt etwa `removed_version = 3` in beiden Zeilen. Wer bereits Version 2 abgerufen hat, kann beide Nachrichten noch lesen. Version 3 liefert die Zusammenfassung und die übrigen Originalnachrichten.

## Aktive Nachrichten und Thread-Zustand laden

Erstellen Sie einen neuen Adapter für dieselbe offene Datenbankverbindung. Das SDK liest die gespeicherten Zeilen ohne Modellaufruf. Beim Schließen dieser In-Memory-Datenbank gehen die Daten verloren.

```python
if first.thread_id:
    reopened = SQLiteStorage(db, user_id)
    saved = await agent.restore(first.thread_id, storage=reopened)
    print(saved.history)
db.close()
```

Der Verlauf enthält die Frage und anschließend die Antwort. So implementiert das SQLite-Beispiel `load`.

Suchen Sie den Thread anhand der authentifizierten Nutzer-ID und der angeforderten Thread-ID. Liefern Sie bei fehlender Zeile `None` und speichern Sie sonst das Ergebnis als `row`.

```sql
SELECT state, version, compression
FROM agent_inside_threads
WHERE user_id = ? AND thread_id = ?;
```

Lesen Sie anschließend die in der gelesenen Version aktiven Nachrichten. Binden Sie dieselbe Nutzer- und Thread-ID und verwenden Sie die Version aus `row` für beide Versionsprüfungen. So bleiben Thread und Nachrichten auch bei einer neuen Speicherung zwischen beiden Abfragen konsistent.

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ?
  AND added_version <= ?
  AND (removed_version IS NULL OR removed_version > ?)
ORDER BY message_id;
```

Kombinieren Sie zuletzt `row` mit den geordneten Nachrichten der zweiten Abfrage (`rows`), um den Thread zu rekonstruieren. Das Beispiel zeigt, wie [messages.py](../../examples/storage/messages.py) als JSON-Objekte gespeicherte Notizen ohne Interpretation des Kompressionsformats dekodiert. Die Laufzeit prüft beim Laden einer Runde das geschlossene v1-Format und ignoriert nicht unterstützte Notizen.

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

Die obige Verfügbarkeitsabfrage endet bei Version 1. Eine [Buchungsänderung](../python/storage.md#save-even-when-there-are-no-new-messages) umfasst ebenfalls zwei Nachrichten, benötigt aber vier Speichervorgänge. Daher erreicht der Thread Version 4 und behält einen Beleg. Leiten Sie nie die Version aus der Nachrichtenanzahl oder einen Beleg aus dem Bestätigungstext ab.

Nach erfolgreicher Komprimierung liefert `load` nur Originalnachrichten nach der letzten zusammengefassten Nachricht. Da ältere Nachrichten auch ohne Zusammenfassung entfallen können, wählt das Beispiel nach gespeicherter Version aus. So kann das SDK nach fehlgeschlagener Komprimierung den Verlauf kürzen oder eine neue Anfrage einen abgelaufenen Vorschlag ersetzen.

Ihre App kann das Gesamtarchiv separat durchsuchen. Die Methode `agent.restore()` liefert das erhaltene Gespräch und das neueste Ergebnis. Prüfen Sie den Zugriff auf beide Tabellen.

## Archiv seitenweise lesen

Fragen Sie für die Verlaufsansicht das Archiv getrennt von `load` ab. Prüfen Sie bei jeder Anfrage den Buchungszugriff. Binden Sie die authentifizierte Nutzer-ID, Thread-ID und kleinste Nachrichten-ID der aktuellen Seite. Lassen Sie auf der ersten Seite die Cursorbedingung weg.

```sql
SELECT message_id, role, content
FROM agent_inside_messages
JOIN agent_inside_threads USING (thread_id)
WHERE user_id = ? AND thread_id = ? AND message_id < ?
ORDER BY message_id DESC
LIMIT 20;
```

Kehren Sie die Reihenfolge jeder Seite vor der Anzeige um. Das Archiv enthält auch Nachrichten, die den aktuellen Thread verlassen haben. Nutzen Sie in beiden Tabellen dieselben Aufbewahrungs- und Löschregeln.

[Speicher-API](../reference/python-storage.md)
