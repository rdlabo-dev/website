---
title: "Kontext und Verlauf"
sourceRevision: e9343072250d510a9fefc666e46c07acebb5e8ad34856d400ce3d2c1e6593b72
---

Ein Gast betrachtet das Restaurant West und fragt „Wie viele Plätze?“. Das Modell benötigt den Restaurantnamen. Ihr Tool benötigt die Berechtigungen des authentifizierten Gastes.

| Feld | Übergabe | Für Modell und Prüfer sichtbar? |
| --- | --- | --- |
| `context` | Dienste und Rechte des aktuellen Aufrufers | Nein, außer Ihr Tool gibt sie zurück |
| `ephemeral` | Öffentliche Fakten dieser Runde, etwa das gewählte Restaurant | Ja |
| `instructions` | Vertrauenswürdige Regeln wie „Preise in JPY angeben“ | Ja |
| `prior` | Frühere Frage-Antwort-Paare für `agent.run` | Ja |

Verwenden Sie den für den Aufrufer autorisierten Dienst als `context`. Die Beispiele für [TypeScript](../typescript/mcp.md#share-permissions-across-callers) und [Python](../python/mcp.md#share-permissions-across-callers) verwenden dieselbe Berechtigungsprüfung für direkte Aufrufe, Chat und MCP.

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

Platzieren Sie diesen Aufruf im Python-Chatbeispiel innerhalb von `main()` im Block `async with` nach dem Erstellen von `agent`.

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## Gesprächsverlauf

Verwenden Sie `prior` für den von der App verwalteten Verlauf, etwa `[["Dinner?", "How many guests?"]]`. Threads und [HTTP](http.md) verwalten ihren Verlauf selbst. Setzen Sie beim Aufruf von `handle` auf dem Server `context`, `instructions` und `ephemeral`.

Diese Felder werden nicht im Gesprächsverlauf gespeichert. Antworten und vorgeschlagene Aufrufe können Informationen wiederholen, die das Modell gesehen hat.

Nur Fragen und endgültige Antworten gehen in spätere Runden ein. Toolergebnisse und Cursor werden nicht automatisch übernommen. Die Laufzeit entfernt zuerst die ältesten Paare, bis höchstens 32 Paare und 16 KiB serialisierter Verlauf verbleiben, ohne Zusammenfassungen zu erstellen. Für den letzten Aktionsbeleg gilt eine Ausnahme. Die Laufzeit kann die zugehörige Frage entfernen und den Beleg behalten, auch wenn der serialisierte Verlauf weiterhin 16 KiB überschreitet. Ausstehende Freigaben werden separat gespeichert. Beschränken Sie den Speicherbereich auf den Gast und die Ressource, auch wenn dieselben Tools verfügbar sind. Prüfen Sie wichtige Fakten erneut beim Dienst. Generierter Text kann nach einem Lesevorgang fälschlich Erfolg melden.

## Seitennavigation

Lassen Sie die App Anzahlen oder Summen berechnen. Stellen Sie zum Blättern ein gewöhnliches Lesetool bereit, das über sein öffentliches Ergebnisschema `{ items, nextCursor }` zurückgibt. Prüfen Sie in der App den Cursor und den Zugriff auf jede Seite. Siehe die Beispiele für [TypeScript](../../test/agent.mjs) und [Python](../../test/agent.py).

Eine Runde erlaubt fünf Generierungen. Nach vier Seitenabfragen bleibt eine Generierung für die Antwort, sofern keine Korrekturen nötig waren. Bei der letzten Generierung stehen nur autorisierte Änderungen zur Wahl. Fordert das Modell trotzdem einen Lesevorgang oder eine Schätzung an, endet die Runde vor Prüfung oder Ausführung mit `max_steps`. Eine vorgeschlagene Änderung kann weiterhin geprüft und als Vorschau zur menschlichen Freigabe vorgelegt werden. Gesammelte Belege können schon früher zu `limit` führen, weil der serialisierte Laufzeitbefehl vor dem Anhängen des bisherigen Gesprächs in 16 KiB passen muss.

## Grenzen

Bildschirmdaten und bisheriges Gespräch dürfen zusammen 16 KiB umfassen. Für serialisierte Vorgaben einschließlich Anweisungen gelten 64 KiB. Die gesamte Modellanfrage samt Tool-Definitionen darf vor dem Hinzufügen von Anhängen ebenfalls höchstens 64 KiB umfassen.

## Aufrufe beobachten

Instrumentieren Sie `run`, `resume` und `restore` mit dem Tracer des Hosts. Erfassen Sie Vorgang, Abschlussgrund und gemeldete Tokenzahl. Nutzen Sie `onProgress` oder `on_progress` für Ereignisse bei Generierung, Prüfung und Lesevorgängen. Diese Ereignisse messen nicht die Dauer von Schreibvorgängen oder Wiederherstellung. Halten Sie Nutzerdaten aus Traces heraus. Fangen Sie Exportfehler im Beobachter ab. Löst ein Fortschritts-Callback eine Ausnahme aus, wird der Vorgang unterbrochen.
