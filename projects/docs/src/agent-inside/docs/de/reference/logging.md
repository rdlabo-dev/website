---
title: "Protokollierung"
sourceRevision: 593673f9e2c68c6d61b5a889af300b74e1aff2611dfc087e6a3f1eb3399f4d94
---

Übergeben Sie einen vorhandenen Logger, um zu sehen, welche Tools ausgeführt wurden, wie der Prüfer entschieden hat und wie lange jeder Schritt dauerte. Die Diagnoseprotokollierung ist im SDK standardmäßig deaktiviert.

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
| `event` | string | Immer vorhanden. Mögliche Werte sind `generate`, `tool.review`, `answer.review`, `read`, `preview`, `execute`, `routing`, `compression` oder `turn`. |
| `durationMs` | number | Verstrichene Zeit pro Ereignis. |
| `operation` | string | Operation des Durchlaufs: `run`, `propose`, `approve`, `reject` oder `restore`. |
| `tool` | string | Name des Tools, falls verfügbar. |
| `verdict` | string | Prüfentscheidung, falls verfügbar. |
| `purpose` | string | Zweck des internen Modellaufrufs, `classify` oder `compress`. Fehlt bei regulärer Generierung. |
| `tier` | string | Tatsächliche Routing-Stufe bei `routing` und bei `generate` mit Stufenauswahl: `routine`, `reasoning` oder `advanced`. |
| `classification` | string | Routing-Ergebnis: `selected`, `below_threshold` oder `invalid`. |
| `confidence` | number | Unveränderter Konfidenzwert des Klassifikators, sofern gültig. Der Wert ist keine kalibrierte Wahrscheinlichkeit. |
| `compressionOutcome` | string | Komprimierungsergebnis: `accepted`, `invalid`, `unavailable`, `skipped_budget`, `skipped_request_size` oder `skipped_oversized_pair`. |
| `tokens` | number | Gemeldeter Verbrauch eines Modellaufrufs. |
| `totalTokens` | number | Verbrauch der Runde, sofern bekannt. Fehlt bei einem Modellaufruf die Verbrauchsangabe oder schlägt der Aufruf fehl, bleibt die Summe unbekannt, auch wenn frühere Aufrufe den Verbrauch gemeldet haben. |
| `finishReason` | string | `completed`, `pending`, `outcome_unknown` oder ein [Abbruchgrund](errors.md#when-a-turn-stops). |
| `actionStatus` | string | Status des gespeicherten Belegs: `completed`, `declined` oder `not_executed`. |
| `limitReason` | string | [Konkretes Limit](context.md#limits), sofern bekannt. |
| `failed` | Boolean | Ein Aufruf hat eine Ausnahme ausgelöst. Der Abschlussgrund kann fehlen. |

Ein `execute`-Ereignis misst die Dauer des Rückrufs. Das fachliche Ergebnis finden Sie im Beleg. Auch ein abgeschlossener Durchlauf kann eine abgelehnte Aktion enthalten. Die Ereignisse `routing` und `compression` erfassen Entscheidungen des Laufzeitkerns. Dauer und Verbrauch des Klassifizierungs- oder Komprimierungsaufrufs finden Sie im Ereignis `generate` mit dem Feld `purpose`.

Übergeben Sie für MCP-Lesevorgänge und Aktionsdurchläufe dieselbe Option an `createMcpServer`, `create_mcp_server` oder `register_tools`. Direkte Aufrufe nutzen eigene Diagnosen. Übergeben Sie in den TypeScript-Aufrufoptionen einen Logger oder aktivieren Sie DEBUG für den Python-Logger agent_inside.tools. Verwenden Sie stabile Tool-Namen ohne personenbezogene Daten. Die Einträge enthalten keine Prompts, Argumente, Ausgaben, Ausnahmemeldungen oder IDs von Threads und Aktionen. Lassen Sie Thread- und Vorschlags-IDs auch in den Protokollen Ihrer App weg.

Verwenden Sie `agent.stream()`, um die Oberfläche bei Komprimierung (`compress`), Generierung (`generate`), Tool-Auswahl (`tool`), Prüfung (`review`), Abfragen (`read`) und Vorschauen (`preview`) zu aktualisieren. Das SDK isoliert Logger-Fehler, damit sie die Stream-Aktualisierungen nicht beeinträchtigen.
