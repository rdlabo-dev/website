---
title: "Protokollierung"
sourceRevision: ed8635d48c0955dffc01162b4996237165d24ab1ef1cb32b37ea13ad29478eba
---

Übergeben Sie einen vorhandenen Logger, um zu sehen, welche Tools ausgeführt wurden, welche Modellstufe ausgewählt wurde und wie lange die einzelnen Schritte dauerten. Die Diagnoseprotokollierung ist im SDK standardmäßig deaktiviert.

```ts
const agent = createAgent({ model, tools, logger: console })
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript übergibt ein Objekt an `debug`, `info` (bei NestJS auch `log`), `warn` oder `error`. Sie können auch eine Pino- oder Winston-Instanz übergeben. Python sendet eine lesbare Nachricht und stellt unter `record.agent_inside` strukturierte Felder bereit. Konfigurieren Sie die Protokollstufen und Ziele in Ihrer App. Verwenden Sie beispielsweise `logging.basicConfig(level=logging.DEBUG)` in einem eigenständigen Python-Skript. Schreiben Sie bei einem stdio-Transport keine Protokolle auf stdout.

Aktivieren Sie debug für einzelne Aufrufe. Für abgeschlossene und ausstehende Durchläufe gilt die Stufe info, für andere Abbrüche wie `outcome_unknown` die Stufe warning und für Fehler die Stufe error. Beide SDKs verwenden die folgenden Feldnamen.

| Feld | Typ | Was das SDK wann protokolliert |
| --- | --- | --- |
| `message` | string | TypeScript-Eintrag. Python protokolliert die lesbare Nachricht separat. |
| `event` | string | Immer vorhanden. Mögliche Werte sind `generate`, `read`, `preview`, `execute`, `routing`, `compression` und `turn`. |
| `durationMs` | number | Verstrichene Zeit in Millisekunden. Bei `routing` und `compression` beginnt die Messung nach der Entscheidung und kann null ergeben. Verwenden Sie das zugehörige `generate`-Ereignis, um die Dauer des Modellaufrufs zu messen. |
| `operation` | string | Operation des Durchlaufs: `run`, `propose`, `approve`, `reject` oder `restore`. |
| `tool` | string | Name des Tools, falls verfügbar. |
| `purpose` | string | Zweck des internen Modellaufrufs, `classify` oder `compress`. Fehlt bei regulärer Generierung. |
| `tier` | string | Tatsächlich verwendete Modellstufe bei `routing` und bei `generate`-Ereignissen mit Stufen. Mögliche Werte sind `routine`, `reasoning` und `advanced`. Entfällt, wenn ein separater Router die Frage klassifiziert. |
| `classification` | string | Routing-Ergebnis: `selected`, `below_threshold` oder `invalid`. |
| `confidence` | number | Unveränderter Konfidenzwert des Klassifikators, sofern gültig. Der Wert ist keine kalibrierte Wahrscheinlichkeit. |
| `compressionOutcome` | string | Komprimierungsergebnis: `accepted`, `invalid`, `unavailable`, `skipped_budget`, `skipped_request_size` oder `skipped_oversized_pair`. |
| `tokens` | number | Gemeldeter Verbrauch eines Modellaufrufs. |
| `totalTokens` | number | Verbrauch der Runde, wenn das SDK für jeden Modellaufruf eine gültige Gesamtzahl ermitteln kann. Auch eine Fehlerantwort kann Verbrauchsdaten enthalten. |
| `finishReason` | string | `completed`, `pending`, `outcome_unknown` oder ein [Abbruchgrund](errors.md#when-a-turn-stops). |
| `actionStatus` | string | Status des gespeicherten Belegs: `completed`, `declined` oder `not_executed`. |
| `limitReason` | string | [Konkretes Limit](context.md#limits), sofern bekannt. |
| `failed` | Boolean | Ein Aufruf hat eine Ausnahme ausgelöst. Der Abschlussgrund kann fehlen. |

Ein `execute`-Ereignis misst die Dauer des Callbacks. Prüfen Sie für das fachliche Ergebnis den Beleg. Auch eine abgeschlossene Runde kann eine abgelehnte Aktion enthalten. Filtern Sie `generate`-Ereignisse nach `purpose`, um Dauer und Verbrauch der Klassifizierung oder Komprimierung zu messen.

Übergeben Sie für MCP-Lesevorgänge und Aktionsdurchläufe dieselbe Option an `createMcpServer`, `create_mcp_server` oder `register_tools`. Direkte Aufrufe nutzen eigene Diagnosen. Übergeben Sie in den TypeScript-Aufrufoptionen einen Logger oder aktivieren Sie DEBUG für den Python-Logger agent_inside.tools. Verwenden Sie stabile Tool-Namen ohne personenbezogene Daten. Die Einträge enthalten keine Prompts, Argumente, Ausgaben, Ausnahmemeldungen oder IDs von Threads und Aktionen. Lassen Sie Thread- und Vorschlags-IDs auch in den Protokollen Ihrer App weg.

Verwenden Sie `agent.stream()` für Oberflächenaktualisierungen während der Komprimierung (`compress`), Generierung (`generate`), Toolauswahl (`tool`), Abfragen (`read`) und Vorschauen (`preview`). Das SDK fängt Logger-Fehler ab, sodass sie die Stream-Aktualisierungen nicht beeinträchtigen.
