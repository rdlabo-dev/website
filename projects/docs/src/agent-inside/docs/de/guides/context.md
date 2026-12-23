---
title: "Kontext und Verlauf"
sourceRevision: b5c3aa34f2149ff93bc6f7a5daf2bb801e7f3c4ab91603893847ff5e790ebd25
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

Pro Durchgang sind fünf Generierungen möglich. Nach vier Seitenabrufen ohne Korrekturen bleibt eine Generierung für die Antwort. Die letzte bietet nur autorisierte Änderungen an. Fordert das Modell erneut einen Lesezugriff an, endet der Durchgang vor Prüfung oder Ausführung mit `max_steps`. Eine vorgeschlagene Änderung kann weiterhin geprüft und zur menschlichen Freigabe angezeigt werden. Gesammelte Belege können schon früher `limit` auslösen, da der serialisierte Laufzeitbefehl vor dem Anfügen des Verlaufs in 16 KiB passen muss.

## Grenzen

Bildschirmdaten und bisheriges Gespräch dürfen zusammen 16 KiB umfassen. Für serialisierte Vorgaben einschließlich Anweisungen gelten 64 KiB. Die gesamte Modellanfrage samt Tool-Definitionen darf vor dem Hinzufügen von Anhängen ebenfalls höchstens 64 KiB umfassen.

Prüfen Sie bei einem [`AgentError`](recovery.md#stopped-turns) mit Grund `limit` das Feld `limitReason` in TypeScript oder `limit_reason` in Python. Beide SDKs protokollieren auch `limitReason` und `totalTokens`, falls verfügbar.

| Grund | Was Sie prüfen sollten |
| --- | --- |
| `request_size` | Begrenzen Sie die Frage auf 16 KiB. Die Grenze von 64 KiB gilt separat für die serialisierten Vorgaben und jede Modellanfrage. Kürzen Sie Anweisungen, Verlauf oder Tooldefinitionen. Teilen Sie große Ergebnisse in Seiten auf. Auch wenn die erste Anfrage passt, kann eine Prüfung oder die nächste Generierung das Limit überschreiten. |
| `token_budget` | Prüfen Sie Budget und Verbrauch für Generierung und Prüfung. Fehlende oder ungültige Zählwerte stoppen die Inferenz mit Budget ebenfalls. |
| Fehlt | Andere Grenzen wie die obigen für Belege und Kontext protokollieren weiterhin `limit` ohne Grund. |

## Aufrufe beobachten

Übergeben Sie Ihren bisherigen Logger, um ausgeführte Tools, Prüfentscheidungen und die Dauer jedes Schritts zu sehen. Ohne Logger bleiben SDK-Diagnosen deaktiviert.

```ts
const agent = createAgent({ model, tools, logger: console });
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript sendet ein Objekt an `debug`, `info` (oder `log` für NestJS), `warn` oder `error`. Auch eine Pino- oder Winston-Instanz ist möglich. Python sendet eine lesbare Nachricht mit strukturierten Feldern unter `record.agent_inside`. Konfigurieren Sie Stufen und Ziele in der App. Verwenden Sie etwa `logging.basicConfig(level=logging.DEBUG)` in einem eigenständigen Python-Skript. Halten Sie bei stdio-Transporten stdout frei von Protokollen.

Aktivieren Sie debug für einzelne Aufrufe. Abgeschlossene und offene Runden nutzen info, andere Stopps wie `outcome_unknown` warning und Fehler error. Beide SDKs verwenden die folgenden Feldnamen.

| Feld | Typ | Wann vorhanden |
| --- | --- | --- |
| `message` | string | TypeScript-Eintrag. Python protokolliert die lesbare Nachricht separat. |
| `event` | string | Immer. `generate`, `tool.review`, `answer.review`, `read`, `preview`, `execute` oder `turn`. |
| `durationMs` | number | Dauer des jeweiligen Ereignisses. |
| `operation` | string | Vorgang der Runde, also `run`, `propose`, `approve`, `reject` oder `restore`. |
| `tool` | string | Toolname, falls verfügbar. |
| `verdict` | string | Prüfentscheidung, falls verfügbar. |
| `tokens` | number | Gemeldeter Verbrauch eines Modellaufrufs. |
| `totalTokens` | number | Verbrauch der Runde, falls bekannt. |
| `finishReason` | string | `completed`, `pending`, `outcome_unknown` oder ein [Abbruchgrund](recovery.md#stopped-turns). |
| `actionStatus` | string | Status des gespeicherten Belegs, also `completed`, `declined` oder `not_executed`. |
| `limitReason` | string | [Genaue Grenze](#limits), falls bekannt. |
| `failed` | Boolescher Wert | Ein Aufruf hat eine Ausnahme ausgelöst. Der Abschlussgrund kann fehlen. |

Ein `execute`-Ereignis misst die Callback-Dauer. Das fachliche Ergebnis steht im Beleg. Eine abgeschlossene Runde kann eine abgelehnte Aktion enthalten.

Übergeben Sie für MCP-Lesezugriffe und Aktionsdurchgänge dieselbe Option an `createMcpServer`, `create_mcp_server` oder `register_tools`. Direktaufrufe haben eigene Diagnosen. Übergeben Sie einen Logger in den TypeScript-Aufrufoptionen oder aktivieren Sie DEBUG im Python-Logger agent_inside.tools. Verwenden Sie stabile Toolnamen ohne personenbezogene Daten. Die Einträge enthalten keine Prompts, Argumente, Ausgaben, Ausnahmemeldungen, Thread- oder Aktions-IDs.

Aktualisieren Sie die Oberfläche während Generierung, Prüfung und Lesezugriffen mit `onProgress` oder `on_progress`. Eine Ausnahme im Fortschritts-Callback unterbricht den Vorgang. Das SDK isoliert Logger-Fehler und lässt den Fortschrittsstrom unverändert.
