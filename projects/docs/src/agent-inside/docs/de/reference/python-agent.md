---
title: "API-Referenz für Agenten (Python)"
sourceRevision: 3e417f4ab01815b2eb68b1ecb8a117b40b23721db1d669d84b0e5bee3aeee441
---

## Agent()

| Parameter | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `model` | [Objekt mit `generate`](python-models.md#what-model-accepts) oder [drei Modelle](../python/agent.md#route-questions-by-difficulty) | Ja | — | Antwort erzeugen oder Aufrufe vorschlagen. |
| `router` | [Objekt mit `generate`](python-models.md#how-the-sdk-selects-a-model) | Nein | `routine` bei drei Stufen | Wählt die Modellstufe für jede Frage aus. Bei einem einzelnen Modell weglassen. |
| `tools` | Sequenz dekorierter Funktionen | Nein | Leer | Nur benötigte Vorgänge registrieren. |
| `limits["max_steps"]` | Ganze Zahl von 1 bis 255 | Nein | 5 | [Schritte pro Frage](../python/agent.md#limit-steps-per-question) einschließlich Korrekturen. Endet der letzte Schritt mit einer abgeschlossenen oder wiederholten Abfrage, kann das Modell noch einmal ohne Tools antworten. |
| `version` | string | Bei Aktionen | Keine | Gespeicherten Vertrag identifizieren. |
| `logger` | [Logger](logging.md) | Nein | Keine | Diagnoseereignisse protokollieren. |

## async agent.run()

Übergeben Sie die Frage und anschließend etwaige Schlüsselwortargumente. [Kontext und Verlauf](context.md) zeigt, was das Modell sieht.

| Parameter | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `question` | string | Runde mit Frage | — | Nutzernachricht. |
| `context` | Von der App festgelegt | Bei Bedarf der Tools | Keine | App-Vorgaben, aktuelle Rechte und Dienste an Tools übergeben. |
| `storage` | [Thread-Speicher](../python/storage.md) | Aktionen oder gespeicherte Threads | Keine | Runden für den aktuellen Aufrufer speichern. |
| `new_thread_id` | UUID als Zeichenkette | Nein | Bei aktiviertem Speicher automatisch erzeugt | [Erste Antwort wiederherstellen](../python/storage.md#recover-a-missing-first-reply). Erfordert Speicher. Lassen Sie `thread_id` weg. |
| `thread_id` | UUID als Zeichenkette | Folgefrage | Neuer Thread mit Speicher | [Gespeichertes Gespräch fortsetzen](../python/agent.md#run-the-agent). |
| `instructions` | string | Nein | Keine | Vertrauenswürdige App-Vorgaben für diese Runde. |
| `ephemeral` | JSON-Objekt | Nein | Keine | Für das Modell sichtbare Fakten dieser Runde. |
| `files` | [Anhänge](../python/agent.md#attach-images-and-pdfs) | Nein | Leer | Dateien der Reihe nach senden. |
| `output` | Python-Typ | Nein | Text | Eine [typisierte Antwort](../python/agent.md#get-a-typed-response) anfordern. |
| `token_budget` | Ganze Zahl | Nein | Kein eigenes Budget | Vor jeder Anfrage zur Klassifizierung oder Generierung die verfügbaren Tokens prüfen. |
| `preview` | Boolescher Wert | Nein | `True` | Menschliche Freigabe verlangen. Nur der Host darf dies ändern. |
| `approval_timeout_ms` | Ganzzahl | Nein | 900000 | Positive Gültigkeitsdauer je Vorschlag in Millisekunden. |

### Vorschlag freigeben oder ablehnen

Lassen Sie die Frage weg. Übergeben Sie nur diese Felder, denselben eingeschränkten `storage` und aktuellen `context`. Der Agent braucht eine registrierte Aktion, um [eine Entscheidung anzunehmen](../python/approval.md#request-approval-in-chat).

| Parameter | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `action_id` | string | Ja | — | ID des angezeigten Vorschlags verwenden. |
| `action` | string | Ja | — | Nach der Auswahl `approve` oder `reject` senden. |

## agent.stream()

Verwenden Sie dieselbe Frage und dieselben Optionen wie für `agent.run()`. Senden Sie Freigabeentscheidungen über `agent.run()`. Ein Aufruf von `agent.stream()` startet die Runde sofort und liefert ein `StreamResult` mit drei Mitgliedern.

- Iterieren Sie über `stream`, um [Fortschritts-, Text- und Reset-Ereignisse](../python/agent.md#track-the-agent-loop) zu erhalten. Der Text ist vorläufig. In Runden mit autorisierten Aktionen, strukturierter Ausgabe oder Anhängen wird der Text erst mit dem Endergebnis ausgegeben.
- Warten Sie auch ohne Text im Stream auf `result` für das Ergebnis. Bricht die Verbindung zum Anbieter vor dem Abschlusssignal ab, scheitert die Runde.
- Warten Sie bei vorzeitigem Lesestopp auf `close()`, um abzubrechen und die Bereinigung abzuwarten. Ein Abbruch kann einen begonnenen Schreibvorgang nicht rückgängig machen.

## Ergebnis

Bestimmen Sie anhand von `result.status` den nächsten Schritt der App.

| Status | Vorgehen |
| --- | --- |
| `completed` | Lesen Sie die Textantwort oder typisierte Antwort aus `result.output`. |
| `pending` | [Vorschlag anzeigen und Entscheidung einholen](../python/approval.md#approve-or-reject). |
| `executed` | Zeigen Sie die öffentliche Bestätigung aus `output` und laden Sie den Datensatz neu. |
| `rejected` | Die Person hat abgelehnt. Lassen Sie den Datensatz unverändert. |
| `not_executed` | Der Dienst bestätigt, dass nichts geschrieben wurde. Aktualisieren Sie die Daten vor einem Änderungsvorschlag. |
| `outcome_unknown` | [Prüfen Sie den ursprünglichen Beleg](errors.md#when-the-outcome-is-unknown), bevor Sie es erneut versuchen. |

| Attribut | Typ | Verfügbarkeit |
| --- | --- | --- |
| `status` | string | Immer. Siehe die sechs Statuswerte oben. |
| `usage` | Usage | [Modellanfragen und gemeldeter Tokenverbrauch](../python/agent.md#log-calls-and-token-usage) nur für diesen Aufruf. |
| `thread_id` | string | Wenn eine Thread-ID zum Speichern zurückgegeben wird. |
| `output` | Text oder typisierte Antwort | `completed` liefert die Antwort. `executed`, `rejected` und `not_executed` liefern den Belegtext. |
| `action_id` | string | Offener Vorschlag, Beleg oder `outcome_unknown`. |
| `tool_id` | string | Nur bei offenem Vorschlag. Kennzeichnet die Tooldefinition. |
| `summary` | string | Nur bei offenem Vorschlag. |
| `changes` | Objekt | Nur bei offenem Vorschlag. |
| `warnings` | Liste von Zeichenketten | Optional bei offenem Vorschlag. |
| `expires_at` | Ganzzahl | Nur bei offenem Vorschlag. Unix-Zeit in Millisekunden. |

## Abgebrochene Runde behandeln

Fangen Sie `AgentError` aus `agent_inside` ab und prüfen Sie `reason` und `limit_reason`. Anwendungsausnahmen werden separat weitergereicht. [Wählen Sie einen Wiederherstellungsschritt](errors.md#when-a-turn-stops), bevor Sie einen Schreibvorgang wiederholen.

## async agent.restore()

`await agent.restore(thread_id, context=context, storage=storage)` liefert [gespeichertes Gespräch und letztes Ergebnis](../python/agent.md#retrieve-a-conversation). Übergeben Sie `context` bei Bedarf der Tools.

Um eine strukturierte Antwort aus `run` oder `stream` wiederherzustellen, übergeben Sie ihr Objektschema in `output`. Das Schema muss das gespeicherte JSON akzeptieren, ohne dessen Wert zu ändern. Eine reine Textantwort, eine ältere Antwort ohne Vermerk zur strukturierten Ausgabe oder inkompatible Daten führen zu `thread_conflict`. Lassen Sie `output` weg, um die gespeicherte Antwort als Text zu lesen. Die Option wirkt sich nur auf Antworten mit dem Status `completed` aus.

## async agent.handle()

Verarbeiten Sie Fragen, Entscheidungen und Wiederherstellungsanfragen über einen [authentifizierten HTTP-Endpunkt](../examples/http.md).

`await agent.handle(scope, receive, send, context=context, storage=storage)` sendet die Antwort und gibt `None` zurück.

| Erforderliches ASGI-Argument | Typ | Zweck |
| --- | --- | --- |
| `scope` | Dictionary | Metadaten der HTTP-Anfrage. |
| `receive` | Asynchrones Aufrufobjekt | Anfrageereignisse lesen. |
| `send` | Asynchrones Aufrufobjekt | Antwortereignisse senden. |

Die Hostoptionen sind `context`, `storage`, `instructions`, `ephemeral`, `token_budget`, `preview` und `approval_timeout_ms` mit [denselben Standardwerten wie bei einer Frage](#async-agentrun).

[Python-Referenz](python.md#agent)
