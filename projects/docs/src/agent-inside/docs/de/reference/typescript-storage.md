---
title: "Speicher-API-Referenz (TypeScript)"
sourceRevision: 8441193669ab78f8d447928b12d89c27b895ab813d4d218f9496bc2e2fcb9aef
---

## Rückgabewert von `restore`

Übergeben Sie die gespeicherte Thread-ID als erstes Argument an `agent.restore()`. Geben Sie im zweiten Argument den auf das ursprüngliche Gespräch beschränkten Speicher an. Benötigen Tools Nutzerdaten, geben Sie `context` mit den aktuellen Berechtigungen an. Behalten Sie Vertragsversion und Namen der autorisierten Tools bei. Ein Chat ohne gespeicherten Vorschlag, reservierten Schreibzugriff oder Beleg lässt sich [mit weiteren Lesezugriffen fortsetzen](../migration.md#add-reads-to-a-saved-chat). Beginnen Sie für eine neue Aktion einen neuen Chat.

Die Methode `agent.restore()` liest den gespeicherten Thread ohne Modell- oder Tool-Aufruf.

- `history` enthält die aufbewahrten Nachrichten in ihrer Reihenfolge. Jede hat ein Feld `role` (`user` oder `assistant`) und Text in `content`.
- `status` und die anderen [Ergebnisfelder](typescript-agent.md#result) beschreiben die letzte gespeicherte Runde. Ein offener Vorschlag ist von den Nachrichten getrennt. Bis zur Entscheidung über den Vorschlag ist die Frage des Gastes die letzte Nachricht.
- Ist der Vorschlag abgelaufen, hat `status` den Wert `null`. Die aufbewahrten Nachrichten können Sie weiterhin anzeigen.
- Eine abgeschlossene Antwort bleibt in `output` verfügbar, selbst wenn Frage und Antwort das Verlaufslimit von 16 KiB überschreiten. In diesem Fall ist `history` leer.

## ThreadStorage

Die [integrierten Speicheradapter](typescript-storage-adapters.md) speichern eine Momentaufnahme des gesamten Threads. Für eigene Speicherimplementierungen gilt derselbe Lese- und Schreibvertrag.

Die [SDK-Typen](../../sdk/typescript/core/src/types.ts) definieren zwei asynchrone Methoden. Binden Sie jede Speicherinstanz an den [zulässigen Bereich](../typescript/storage.md#how-storage-works) der Anfrage. Das SDK übergibt beiden Methoden die unveränderte Thread-ID.

### `load` und `save`

```ts
import type { ThreadStorage, Thread, Message } from '@agent-inside/core'
```

| Methode | Rückgabewert |
| --- | --- |
| `load(id: string)` | `Promise<Thread \| undefined>` |
| `save(id: string, thread: Thread, added: Message[])` | `Promise<boolean>` |

- `load` gibt einen fest gespeicherten [Thread](#thread-fields) zurück oder `undefined`, wenn der Thread fehlt.
- `save` prüft die Version und schreibt den Thread atomar. Bei Version 0 dürfen Sie ihn nur neu anlegen, wenn er fehlt. Andernfalls muss die gespeicherte Version übereinstimmen. Speichern Sie `version + 1` und geben Sie nach dem Commit `true` zurück.
- Schreiben Sie bei Versionskonflikten nichts und geben Sie `false` zurück. Lösen Sie bei Speicherfehlern eine Ausnahme aus.

## Thread-Felder

| Feld | Zu speichernde Daten |
| --- | --- |
| `state` | Opaker Ausführungszustand. Bewahren Sie die Zeichenkette unverändert auf. |
| `messages` | Bewahren Sie die aktuellen Nachrichten unverändert und in der richtigen Reihenfolge auf. Jede hat eine numerische `messageId`, ein Feld `role` mit dem Wert `user` oder `assistant` und Text in `content`. Die IDs steigen innerhalb des Threads an und können Lücken haben. |
| `compression` | Optionales Notizobjekt. Das unterstützte Format v1 enthält die letzte erfasste `messageId` des Assistenten, `version` mit dem Wert 1, ein Feld `summary` und eine Liste von `goals`. Jedes Ziel hat eine Zeichenkette `goal` und eine Liste von `constraints`. Versionslose Notizen früherer SDKs haben dieselben Felder ohne `version`. Geben Sie ein gespeichertes JSON-Objekt zurück, ohne seine Version auszuwerten. Lassen Sie Werte weg, die keine gültigen JSON-Objekte sind. Fehlen Notizen, löschen Sie die bisherigen. |
| `version` | Anzahl bestätigter Speichervorgänge. Beim Speichern ist dies die vor dem Schreiben erwartete Version, anfangs null. |

Assistentennachrichten können das optionale Array `tools` enthalten. Jede Abfrage enthält `name`, das JSON-Objekt `input`, die validierte JSON-Ausgabe `output` und, falls konfiguriert, `toolId`. Ersetzen Sie bei jedem Speichern den Snapshot, damit abgelaufene Einträge verschwinden. Das Archiv `added` und der wiederhergestellte Chatverlauf enthalten nur Text. Speicher, die Nachrichten aus diesem Archiv rekonstruieren, verlieren den [Abfragekontext](context.md#conversation-history). Das gilt auch für das normalisierte SQL-Beispiel. Wenn Sie nur Text behalten möchten, lassen Sie `tools` beim Speichern der Nachrichten weg.

Wenn Sie `Compression` auf mehrere Tabellen normalisieren, speichern Sie die ID der abgedeckten Nachricht, die Formatversion und die Zusammenfassung gemeinsam. Behalten Sie die Reihenfolge der `CompressionGoal`-Zeilen und der Bedingungen jedes Ziels bei. Stellen Sie die Listen beim Laden in dieser Reihenfolge wieder her, auch leere Listen. Ersetzen Sie die Notizen und die zugehörigen untergeordneten Zeilen in derselben Transaktion wie den Thread. Fehlt `compression` beim Speichern, entfernen Sie die bisherigen Notizen und deren untergeordnete Zeilen.

Die Laufzeit liest versionslose Notizen als v1. Zusätzliche Felder erfordern eine neue Formatversion. Bei ungültigen Notizen, unbekannten Feldern oder nicht unterstützten Versionen ignoriert die Laufzeit die Notizen und entfernt sie beim nächsten Speichern. Aufbewahrte Nachrichten, offene Freigaben, unklare Schreibreservierungen und Belege bleiben wiederherstellbar. Ein Worker mit älterem SDK kann die Notizen eines neueren Workers verwerfen. Stimmen Sie daher bei Formatänderungen die Updates aufeinander ab.

Das Feld `version` des Threads zählt Speichervorgänge unabhängig vom Feld `version` des Agenten, das den Tool-Vertrag kennzeichnet.

[Einen Thread und seine Nachrichten in SQL speichern](../examples/typescript-storage.md)
