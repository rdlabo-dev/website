---
title: "Speicher (TypeScript)"
sourceRevision: 58da7731391f0157eaf23248316952ea5f33e2f8418e515c58a23694cbacb5d5
---

Erstellen Sie mit `memoryStorage()` einen Gesprächsspeicher im Arbeitsspeicher.

```ts id=storage-memory
import { memoryStorage } from '@agent-inside/core'

const storage = memoryStorage()
```

Agent Inside speichert darin den Gesprächsverlauf und den Ausführungszustand des Agenten. Assistentennachrichten können in `tools` auch Ein- und Ausgaben der letzten Abfragen enthalten. Beschränken Sie die Ergebnisse auf Daten, die Sie bedenkenlos speichern und an das Modell zurücksenden können. Lesen Sie dazu, [welche Daten erhalten bleiben](../reference/context.md#conversation-history).

<!-- text=storage-conversation -->
Fragen Sie den [Verfügbarkeitsagenten](README.md#2-use-the-tool-in-chat) im selben Gespräch oder Thread „Haben Sie heute Abend Platz für vier?“ und dann „Und für sechs?“.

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

Da die erste Frage und Antwort gespeichert sind, versteht der Agent, dass „Und für sechs?“ die Verfügbarkeit für heute Abend meint.

Jeder Austausch von Frage und Antwort ist eine Runde. An diesen beiden Runden sehen wir, wie der Speicher funktioniert und wie Sie Format und Backend für Ihre App wählen.

## Verlorene erste Antwort wiederherstellen

Standardmäßig erzeugt das SDK eine Thread-ID. Damit Sie die erste Antwort bei Bedarf wiederherstellen können, erzeugen Sie in Ihrer App eine neue UUID und speichern Sie diese vor dem Senden zusammen mit der Anfrage. Verwenden Sie einen auf den Zugriffsbereich beschränkten Speicher, dessen Daten einen Neustart überstehen.

```ts id=storage-first-request
const newThreadId = crypto.randomUUID()
// Speichern Sie newThreadId vor dem Aufruf des Agenten in der Nutzersitzung.
const first = await agent.run('Can you seat four tonight?', { storage, newThreadId })
```

Verwenden Sie `newThreadId` nur für die erste Frage über `run` oder `stream`. Setzen Sie einen bestehenden Chat mit `threadId` fort. Geht die Antwort verloren, [stellen Sie das Gespräch wieder her](agent.md#retrieve-a-conversation). Verwenden Sie dafür die gespeicherte UUID und denselben Speicher mit demselben Zugriffsbereich. Prüfen Sie vor einem erneuten Versuch die gespeicherte Anfrage und ihr Ergebnis.

Ein erneuter Erstellungsversuch mit einer bereits gespeicherten UUID löst `thread_conflict` aus. Gleichzeitige Anfragen können beide das Modell oder Lesetools aufrufen, aber nur eine kann den Thread erstellen. Fehlt ein Datensatz, läuft die erste Anfrage möglicherweise noch. Prüfen Sie den ursprünglichen Vorgang, bevor Sie eine weitere Änderung senden.

## So funktioniert der Speicher

Das Objekt `storage`, übergeben an `agent.run()`, implementiert [`ThreadStorage`](../reference/typescript-storage.md#threadstorage).

Sie können Format und Backend ohne Änderung des Aufrufs von `agent.run()` wechseln, solange der neue Speicher dieselben zwei Methoden implementiert.

| Asynchrone Methode | Aufgabe | Rückgabewert |
| --- | --- | --- |
| `load(id)` | Liest Gesprächsverlauf und Ausführungszustand zu einer Thread-ID | Ein `Thread` oder `undefined` bei fehlendem Thread |
| `save(id, thread, added)` | Speichert Thread-Zustand und neue Nachrichten gemeinsam | `true` bei Erfolg, `false` bei Schreibkonflikt |

Das SDK ruft beide Methoden für Sie auf. Es speichert die erste Frage und Antwort mit `save()`. Bei „Und für sechs?“ liest es denselben Thread mit `load()` und aktualisiert ihn nach der Antwort mit `save()`.

Jeder erfolgreiche Speichervorgang erhöht die Thread-Version um eins. Nach der ersten Antwort beträgt sie 1, nach der zweiten 2.

Eine Nutzer-ID in `context` beschränkt den Thread-Zugriff nicht. Ihre App muss die Rechte prüfen und einschränken, welche Threads Nutzer lesen und schreiben können.

## Speicherformat wählen

Bei wachsenden Gesprächen kann das SDK [ältere Nachrichten zusammenfassen, um den Modellverlauf zu komprimieren](../reference/context.md#long-conversations). Die Chatoberfläche muss unter Umständen weiterhin die Originalfrage „Haben Sie heute Abend Platz für vier?“ anzeigen.

Wählen Sie das Format danach, ob Sie die Originalnachrichten nach der Komprimierung benötigen.

| Format | Speichereinheit | Nach der Komprimierung |
| --- | --- | --- |
| [Snapshot](#save-thread-snapshots) | Ein Datensatz pro Thread | Überschreiben des Snapshots entfernt den Originaltext zusammengefasster Nachrichten |
| [Normalisierte Datensätze](#normalize-threads-and-messages) | Getrennte Datensätze für Thread-Zustand und einzelne Nachrichten | Anhängen erhält den Originaltext für die Suche |

In beiden Fällen liefert `load()` einen `Thread`. In SQLite können Sie etwa einen Snapshot in einer Zeile speichern oder die Daten über mehrere Tabellen normalisieren.

### Thread-Snapshots speichern

Speichern Sie zur Fortsetzung Ausführungszustand und Nachrichten gemeinsam wie im Argument `thread` von `save()`. Dieser Snapshot erfasst den gesamten aktuellen Thread einschließlich neuer Nachrichten. Sie müssen `added` daher nicht gesondert speichern.

Wählen Sie einen Snapshot-Speicher für Ihre Umgebung.

| Funktion | Backend | Typischer Einsatz |
| --- | --- | --- |
| [`memoryStorage()`](#store-conversations-in-memory) | Arbeitsspeicher | Lokale Entwicklung und Tests |
| [`redisStorage()`](#store-conversations-in-redis-or-valkey) | Redis / Valkey | Gespräche serverübergreifend nutzen |
| [`durableStorage()`](#store-conversations-in-cloudflare-durable-objects) | Cloudflare Durable Objects | Agent in einem Durable Object ausführen <!-- feature=storage-durable-objects --> |
| [`webStorage()`](#store-conversations-in-the-browser-with-indexeddb) | IndexedDB | Reine Browserdemos <!-- feature=storage-indexeddb --> |

#### Gespräche im Arbeitsspeicher speichern

Jeder Aufruf von `memoryStorage()` erzeugt einen neuen Speicher. Verwenden Sie für Folgefragen dieselbe Instanz.

Beim Prozessende gehen Gespräche im Arbeitsspeicher verloren. Können wie in einer Serverless-App unterschiedliche Prozesse aufeinanderfolgende Anfragen bearbeiten, nutzen Sie einen gemeinsamen Speicher wie Redis.

#### Gespräche in Redis oder Valkey speichern

<!-- text=storage-redis -->
Verwenden Sie [`redisStorage()`](../../examples/storage/README.md#redis-and-valkey) für Redis und Valkey. Übergeben Sie einen verbundenen Client als `client` und nehmen Sie die authentifizierte Nutzer-ID in `prefix` auf.

```diff id=storage-redis
- import { memoryStorage } from '@agent-inside/core'
+ import { redisStorage } from '@agent-inside/core/redis'

- const storage = memoryStorage()
+ const userId = 'U1' // Authenticated user ID
+ const storage = redisStorage(client, { prefix: `user:${userId}` })
```

Für U1 lautet der Schlüssel `user:U1:<thread ID>`. Bearbeitet Server A die Frage nach einem Tisch für vier, kann Server B „Und für sechs?“ mit demselben Präfix und derselben Thread-ID beantworten.

Ein Speicherwechsel migriert keine Gespräche aus dem Arbeitsspeicher. Sollen Gespräche Neustarts überstehen, prüfen Sie die Persistenzeinstellungen von Redis oder Valkey.

#### Gespräche in Cloudflare Durable Objects speichern

<!-- feature=storage-durable-objects -->

Läuft der Agent in einem Durable Object, übergeben Sie dessen Speicher an [`durableStorage()`](../../examples/storage/README.md#cloudflare-durable-objects). Das erste Konstruktorargument des Durable Object ist `ctx`.

```diff id=storage-durable-objects
- import { memoryStorage } from '@agent-inside/core'
+ import { durableStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = durableStorage(ctx.storage)
```

Bei einem Durable Object pro Nutzer senden Sie etwa „Haben Sie heute Abend Platz für vier?“ und „Und für sechs?“ an das Objekt dieses Nutzers.

`durableStorage()` prüft und aktualisiert die Thread-Version in einer Transaktion. Cloudflare Workers KV bietet dafür keine ausreichenden Konsistenzgarantien.

#### Gespräche im Browser mit IndexedDB speichern

<!-- feature=storage-indexeddb -->

Nutzen Sie [`webStorage()`](../../examples/storage/README.md#browser-demos), um Gespräche in einer Browserdemo beim Neuladen der Seite zu erhalten.

```diff id=storage-indexeddb
- import { memoryStorage } from '@agent-inside/core'
+ import { webStorage } from '@agent-inside/core'

- const storage = memoryStorage()
+ const storage = webStorage({ prefix: 'restaurant-demo' })
```

Öffnen Sie zur Fortsetzung in einem anderen Tab im selben Browser eine Seite desselben Ursprungs und verwenden Sie dasselbe Präfix und dieselbe Thread-ID.

Nutzer können Daten im Browserspeicher ändern. Nutzen Sie in Demos fiktive Buchungen und simulieren Sie Änderungen.

### Threads und Nachrichten normalisieren

Eine Buchungs-App mit Gesprächslisten je Nutzer benötigt andere Thread-Daten als eine mit Gruppierung nach Buchung.

Tabellen und Spalten richten sich nach den Anforderungen und dem vorhandenen Datenmodell Ihrer App. Das SDK überlässt Ihnen das Schema. Implementieren Sie `ThreadStorage` auf Ihren eigenen Tabellen.

So speichert das [SQLite-Beispiel](#sqlite-example) die beiden obigen Runden. Zur besseren Lesbarkeit haben wir die Thread-ID auf `T1` gekürzt und einige Spalten weggelassen.

Die Tabelle `agent_inside_threads` enthält eine Zeile für U1. Das SDK hat den Verlauf noch nicht komprimiert, daher steht `compression` auf `NULL`.

| thread_id | user_id | version | compression |
| --- | --- | ---: | --- |
| T1 | U1 | 2 | `NULL` |

Die Tabelle `agent_inside_messages` enthält vier Zeilen mit derselben Thread-ID. Die Spalte `added_version` gibt die Thread-Version an, in der die jeweilige Nachricht erstmals erschien.

| thread_id | message_id | role | content | added_version |
| --- | ---: | --- | --- | ---: |
| T1 | 1 | user | Haben Sie heute Abend Platz für vier? | 1 |
| T1 | 2 | assistant | Wir haben Tische um 19 und 20 Uhr. | 1 |
| T1 | 3 | user | Und für sechs? | 2 |
| T1 | 4 | assistant | Für sechs haben wir um 20 Uhr Platz. | 2 |

#### `ThreadStorage` implementieren

Verfolgen wir die Lese- und Schreibzugriffe für „Und für sechs?“.

`load()` liest den Ausführungszustand von T1 und die in Version 1 aktiven Nachrichten. Der [`Thread`](../reference/typescript-storage.md#thread-fields) enthält bisher nur Nachrichten 1 und 2, die erste Frage und Antwort.

Sobald der Agent eine Antwort hat, ruft das SDK `save()` mit diesen Argumenten auf.

<!-- text=storage-save -->
| Argument | Wert |
| --- | --- |
| `id` | Thread-ID `T1` |
| `thread` | Aktualisierter Ausführungszustand und alle vier Nachrichten. Das Feld `version` enthält noch die vorige Version 1 |
| `added` | Nachrichten 3 und 4, „Und für sechs?“ und die Antwort |

Das Einfügen aller vier Nachrichten aus `thread.messages` würde die ersten beiden IDs duplizieren. Erhöhen Sie die Thread-Version auf 2 und fügen Sie nur die zwei Nachrichten aus `added` ein, um die obigen Zeilen zu erhalten.

Wenn die Komprimierung eine Nachricht aus `thread.messages` entfernt, speichern Sie diese Version in `removed_version`. So kann `load()` die Nachricht ausschließen und die App weiterhin ihren Originaltext durchsuchen.

#### Änderungskonflikte verhindern

Zwei Anfragen lesen Version 1 desselben Threads. Die erste Speicherung erhöht die Version auf 2. Die andere Anfrage hat noch eine Änderung auf Basis von Version 1.

Zum Schutz vor veralteten Schreibzugriffen muss `save()` die Version prüfen und aktualisieren und neue Nachrichten in derselben Transaktion einfügen.

- Erstellen Sie einen Thread nur bei übergebener Version 0 und wenn er noch nicht existiert.
- Aktualisieren Sie einen vorhandenen Thread nur, wenn gespeicherte und übergebene Version übereinstimmen.
- Erhöhen Sie bei Erfolg die Version, führen Sie den Commit aus und liefern Sie `true`. Bei Konflikten liefern Sie `false` ohne Schreibzugriff.

Hier löst `agent.run()` bei der zweiten Anfrage einen `AgentError` mit `reason` gleich `thread_conflict` aus. [Prüfen Sie den aktuellen Zustand](agent.md#handle-a-stopped-turn), bevor Sie über das weitere Vorgehen entscheiden. Bei einem Fehler im Speicher selbst reichen Sie die Ausnahme von `save()` weiter.

#### Auch ohne neue Nachrichten speichern

Ein Nutzer beginnt ein Gespräch mit „Ändern Sie meine Buchung auf vier Gäste“. Der Preis steigt vor der ersten Freigabe von 200 auf 220 $ und der Nutzer genehmigt den geänderten Vorschlag. Das SDK ruft `save()` viermal auf.

| Speicherzeitpunkt des SDK | Version vorher | IDs in `thread.messages` | IDs in `added` | Version danach |
| --- | ---: | --- | --- | ---: |
| Vorschlag über 200 $ anzeigen | 0 | [1] | [1] | 1 |
| Geänderten Vorschlag über 220 $ anzeigen | 1 | [1] | [] | 2 |
| Nach Freigabe eine einzige Anfrage für die Buchungsänderung auswählen | 2 | [1] | [] | 3 |
| Ergebnis der Buchungsänderung speichern | 3 | [1, 2] | [2] | 4 |

Beim zweiten und dritten Speichern ändern sich Zustand und Version trotz leerem `added`. Ohne einen dieser Schritte ginge der neue Preis oder die Information verloren, welche Anfrage die Buchung ändern darf.

#### SQLite-Beispiel

Die Beispiele für [MySQL](../../examples/storage/mysql.ts) und [PostgreSQL](../../examples/typescript/serverless-nestjs/src/assistant/postgres.ts) implementieren `load()` und `save()` mit App-Tabellen. So wechseln Sie zu einem normalisierten Speicher mit SQLite.

<!-- text=storage-sqlite -->
Legen Sie [`sqlite.ts`](../../examples/storage/sqlite.ts) neben Ihrem App-Code ab und importieren Sie die Datei wie folgt.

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
Der von `sqliteStorage()` gelieferte Speicher liest und schreibt nur Zeilen, bei denen Nutzer- und Thread-ID übereinstimmen.

Führen Sie das erste Beispiel aus und rufen Sie `db.close()` auf. Öffnen Sie dieselbe Datei erneut, erstellen Sie einen Speicher für dieselbe Nutzer-ID und übergeben Sie die ursprüngliche Thread-ID an `load()`. Sie erhalten alle vier Nachrichten zurück.

[Speicherung von Threads und Nachrichten im SQLite-Beispiel](../examples/typescript-storage.md)

## Zusammenfassung

Nutzen Sie zum Fortsetzen eines Gesprächs einen integrierten Snapshot-Speicher. Normalisieren Sie Threads und Nachrichten, wenn der Originaltext nach der Komprimierung durchsuchbar bleiben soll.

Der Speicher erhält auch den Ausführungszustand des Agenten. Wenn Sie [eine Buchungsänderung freigeben lassen](approval.md), kann der Nutzer die App schließen und später den gespeicherten Vorschlag prüfen.
