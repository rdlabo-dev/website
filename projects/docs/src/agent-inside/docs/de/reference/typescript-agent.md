---
title: "API-Referenz für Agenten (TypeScript)"
sourceRevision: 06d56e3be2bd566db9f2daed28e5035d35e707302e5a5e8699a5a9ca21f7fad6
---

## createAgent()

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `model` | [Sprachmodell](typescript-models.md#what-model-accepts) oder [drei Modelle](../typescript/agent.md#route-questions-by-difficulty) | Ja | — | Antwort erzeugen oder Aufrufe vorschlagen. |
| `router` | [Sprachmodell](typescript-models.md#how-the-sdk-selects-a-model) | Nein | `routine` bei drei Stufen | Wählt die Modellstufe für jede Frage aus. Bei einem einzelnen Modell weglassen. |
| `tools` | Zuordnung benannter Tools | Nein | Leer | Nur benötigte Vorgänge registrieren. |
| `limits.maxSteps` | Ganze Zahl von 1 bis 255 | Nein | 5 | [Schritte pro Frage](../typescript/agent.md#limit-steps-per-question) einschließlich Korrekturen. Endet der letzte Schritt mit einer abgeschlossenen oder wiederholten Abfrage, kann das Modell noch einmal ohne Tools antworten. |
| `version` | string | Bei Aktionen | Keine | Gespeicherten Vertrag identifizieren. |
| `logger` | [Logger](logging.md) | Nein | Keine | Diagnoseereignisse protokollieren. |

## async agent.run()

Übergeben Sie zuerst die Frage und dann ein Objekt mit den gewünschten der folgenden Eigenschaften. [Kontext und Verlauf](context.md) zeigt, was das Modell sieht.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `context` | Von der App festgelegt | Bei Bedarf der Tools | Keine | App-Vorgaben, aktuelle Rechte und Dienste an Tools übergeben. |
| `storage` | [Thread-Speicher](../typescript/storage.md) | Aktionen oder gespeicherte Threads | Keine | Runden für den aktuellen Aufrufer speichern. |
| `newThreadId` | UUID als Zeichenkette | Nein | Bei aktiviertem Speicher automatisch erzeugt | [Erste Antwort wiederherstellen](../typescript/storage.md#recover-a-missing-first-reply). Erfordert Speicher. Lassen Sie `threadId` weg. |
| `threadId` | UUID als Zeichenkette | Folgefrage | Neuer Thread mit Speicher | [Gespeichertes Gespräch fortsetzen](../typescript/agent.md#run-the-agent). |
| `instructions` | string | Nein | Keine | Vertrauenswürdige App-Vorgaben für diese Runde. |
| `ephemeral` | JSON-Objekt | Nein | Keine | Dem Modell [relevante Fakten](../typescript/agent.md#give-the-model-information-from-your-app) für diese Frage geben. |
| `files` | [Anhänge](../typescript/agent.md#attach-images-and-pdfs) | Nein | Leer | Dateien der Reihe nach senden. |
| `output` | Objektschema | Nein | Text | Eine [typisierte Antwort](../typescript/agent.md#get-a-typed-response) anfordern. |
| `tokenBudget` | Ganze Zahl | Nein | Kein eigenes Budget | Vor jeder Anfrage zur Klassifizierung oder Generierung die verfügbaren Tokens prüfen. |
| `preview` | Boolescher Wert | Nein | `true` | Menschliche Freigabe verlangen. Nur der Host darf dies ändern. |
| `approvalTimeoutMs` | Ganzzahl | Nein | 900000 | Positive Gültigkeitsdauer je Vorschlag in Millisekunden. |
| `signal` | AbortSignal | Nein | Keine | Abbruch anfordern. |

### Vorschlag freigeben oder ablehnen

Lassen Sie die Frage weg. Übergeben Sie nur diese Felder, denselben eingeschränkten `storage`, aktuellen `context` und optional `signal`. Der Agent braucht eine registrierte Aktion, um [eine Entscheidung anzunehmen](../typescript/approval.md#request-approval-in-chat).

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `actionId` | string | Ja | — | ID des angezeigten Vorschlags verwenden. |
| `action` | string | Ja | — | Nach der Auswahl `approve` oder `reject` senden. |

## agent.stream()

Verwenden Sie dieselbe Frage und dieselben Optionen wie für `agent.run()`. Senden Sie Freigabeentscheidungen über `agent.run()`. Ein Aufruf von `agent.stream()` startet die Runde sofort und liefert ein `StreamResult` mit drei Mitgliedern.

- Iterieren Sie über `stream`, um [Fortschritts-, Text- und Reset-Ereignisse](../typescript/agent.md#track-the-agent-loop) zu erhalten. Der Text ist vorläufig. In Runden mit autorisierten Aktionen, strukturierter Ausgabe oder Anhängen wird der Text erst mit dem Endergebnis ausgegeben.
- Nachrichten der OpenAI Responses API mit der Kennzeichnung `commentary` werden ausgeschlossen. Beginnt eine Nachricht ohne Phasenangabe, wird ihr Text bis zum Abschluss des Eintrags zurückgehalten. So kann eine spätere Kennzeichnung als `commentary` die Nachricht noch ausschließen.
- Warten Sie auch ohne Text im Stream auf `result` für das Ergebnis. Bricht die Verbindung zum Anbieter vor dem Abschlusssignal ab, scheitert die Runde.
- Warten Sie bei vorzeitigem Lesestopp auf `close()`, um abzubrechen und die Bereinigung abzuwarten. Ein Abbruch kann einen begonnenen Schreibvorgang nicht rückgängig machen.

## Ergebnis

Bestimmen Sie anhand des Felds `status` im Ergebnis von `agent.run()` den nächsten Schritt. Prüfen Sie bei einer Ausnahme den [Abbruchgrund](errors.md#when-a-turn-stops).

| Status | Vorgehen |
| --- | --- |
| `completed` | Lesen Sie die Textantwort oder typisierte Antwort aus `result.output`. |
| `pending` | [Vorschlag anzeigen und Entscheidung einholen](../typescript/approval.md#request-approval-in-chat). |
| `executed` | Zeigen Sie die öffentliche Bestätigung aus `output` und laden Sie den Datensatz neu. |
| `rejected` | Die Person hat abgelehnt. Lassen Sie den Datensatz unverändert. |
| `not_executed` | Der Dienst bestätigt, dass nichts geschrieben wurde. Aktualisieren Sie die Daten vor einem Änderungsvorschlag. |
| `outcome_unknown` | [Prüfen Sie den ursprünglichen Beleg](errors.md#when-the-outcome-is-unknown), bevor Sie es erneut versuchen. |

| Eigenschaft | Typ | Verfügbarkeit |
| --- | --- | --- |
| `status` | string | Immer. Siehe die sechs Statuswerte oben. |
| `usage` | Usage | [Modellanfragen und gemeldeter Tokenverbrauch](../typescript/agent.md#log-calls-and-token-usage) nur für diesen Aufruf. |
| `threadId` | string | Wenn eine Thread-ID zum Speichern zurückgegeben wird. |
| `output` | Text oder typisierte Antwort | `completed` liefert die Antwort. `executed`, `rejected` und `not_executed` liefern den Belegtext. |
| `actionId` | string | Offener Vorschlag, Beleg oder `outcome_unknown`. |
| `toolId` | string | Nur bei offenem Vorschlag. Kennzeichnet die Tooldefinition. |
| `summary` | string | Nur bei offenem Vorschlag. |
| `changes` | Objekt | Nur bei offenem Vorschlag. |
| `warnings` | Liste von Zeichenketten | Optional bei offenem Vorschlag. |
| `expiresAt` | Ganzzahl | Nur bei offenem Vorschlag. Unix-Zeit in Millisekunden. |

## Abgebrochene Runde behandeln

Fangen Sie `AgentError` aus `@agent-inside/core` ab und prüfen Sie `reason` und `limitReason`. Anwendungsausnahmen werden separat weitergereicht. [Wählen Sie einen Wiederherstellungsschritt](errors.md#when-a-turn-stops), bevor Sie einen Schreibvorgang wiederholen.

## async agent.restore()

`await agent.restore(threadId, { context, storage })` liefert [gespeichertes Gespräch und letztes Ergebnis](../typescript/agent.md#retrieve-a-conversation). Übergeben Sie `context` bei Bedarf der Tools.

Um eine strukturierte Antwort aus `run` oder `stream` wiederherzustellen, übergeben Sie ihr Objektschema in `output`. Das Schema muss das gespeicherte JSON akzeptieren, ohne dessen Wert zu ändern. Eine reine Textantwort, eine ältere Antwort ohne Vermerk zur strukturierten Ausgabe oder inkompatible Daten führen zu `thread_conflict`. Lassen Sie `output` weg, um die gespeicherte Antwort als Text zu lesen. Die Option wirkt sich nur auf Antworten mit dem Status `completed` aus.

## async agent.handle()

Verarbeiten Sie Fragen, Entscheidungen und Wiederherstellungsanfragen über einen [authentifizierten HTTP-Endpunkt](../examples/http.md).

`return agent.handle(request, { context, storage })` nimmt einen Fetch-`request` entgegen und liefert eine `Promise<Response>`.

Die Hostoptionen sind `context`, `storage`, `instructions`, `ephemeral`, `tokenBudget`, `preview` und `approvalTimeoutMs` mit [denselben Standardwerten wie bei einer Frage](#async-agentrun).

[TypeScript-Referenz](@agent-inside.core.md#createagent)
