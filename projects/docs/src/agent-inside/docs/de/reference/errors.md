---
title: "Fehler und Abbruch"
sourceRevision: 1badf9ce18e7575e173758543562d27bb55accc9e916a8d5d89755efb15c828f
---

Fangen Sie Ausnahmen der Tools dort ab, wo Ihre App das SDK aufruft. Abfragen, die erste Vorschau, die Neuberechnung der Vorschau bei der Freigabe und Schreibvorgänge können Ausnahmen auslösen. Die App entscheidet, ob sie den Vorgang wiederholt.

Verwenden Sie `VersionConflictError` aus `@agent-inside/core` oder `agent_inside` nur, wenn die freigegebene Revision veraltet ist und die App bestätigt hat, dass keine Daten geschrieben wurden. Bei einer verwalteten Aktion setzt das SDK diese Ausnahme aus dem Schreibhandler in `not_executed` um. Direkte Aufrufe mit `preview: false` oder `preview=False` geben die Ausnahme an den Aufrufer weiter. Die Ausgabevalidierung kann nach dem Schreiben fehlschlagen. Prüfen Sie daher den ursprünglichen Vorgang vor jedem erneuten Versuch.

## Wenn ein Durchlauf endet

Fangen Sie `AgentError` aus `@agent-inside/core` oder `agent_inside` ab und prüfen Sie `reason`. Die Ausnahmemeldungen geben Entwicklern Hinweise. Da sich der Wortlaut ändern kann, sollten Sie die Verzweigungen im Code auf die Felder stützen. Anwendungsausnahmen und Abbrüche werden getrennt weitergegeben. Prüfen Sie bei `outcome_unknown` den ursprünglichen Schreibvorgang.

| Ausnahmefeld | Typ | Verfügbarkeit |
| --- | --- | --- |
| `reason` | string | Immer vorhanden. Siehe folgende Tabelle. |
| `limitReason` (Python `limit_reason`) | string | Optionale Angabe zu `limit`, entweder `request_size` oder `token_budget`. |

| Grund | Wiederaufnahme |
| --- | --- |
| `thread_conflict` | Prüfen Sie den Zugriffsbereich des Aufrufers und die Thread-ID. Auch gleichzeitiges Speichern kann einen Konflikt verursachen. Stellen Sie bei einer Buchungsänderung zuerst den neuesten Vorschlag oder Beleg wieder her, bevor Sie erneut um eine Entscheidung bitten. |
| `limit` | Prüfen Sie `limitReason` (Python: `limit_reason`), sofern vorhanden. [Verkleinern Sie die Anfrage oder passen Sie das Budget an](context.md#limits). |
| `max_steps` | Grenzen Sie die Frage ein oder reduzieren Sie die Zahl der Abfragen. Bei derselben Anfrage können Sie erneut die maximale Schrittzahl erreichen. |
| `error` | Prüfen Sie das Protokoll des Durchlaufs, die Antwort des Anbieters und das Ausgabeschema. Überprüfen Sie vor einem erneuten Versuch alle möglichen Schreibvorgänge. |

## Abbruch

Brechen Sie die TypeScript-Anfrage mit einem `AbortSignal` ab oder beenden Sie die Python-Task. Asynchrone Lesevorgänge und Vorschauen sollten das Signal weiterleiten oder `asyncio.CancelledError` durchreichen. Synchrone Arbeit lässt sich während eines Aufrufs nicht unterbrechen.

Die Laufzeitumgebung reserviert freigegebene und sofortige Schreibvorgänge, die über einen Agenten oder MCP erfolgen. Ein Abbruch vor der Reservierung verhindert die Ausführung. Erfolgt der Abbruch während des Speicherns der Reservierung, schließt die Laufzeitumgebung diesen Schritt ab und vermerkt `not_executed`, wenn der Schreibvorgang gestoppt wurde. Sobald sie einen reservierten Schreibvorgang gestartet hat, setzt sie ihn fort und versucht, den Beleg zu speichern, auch wenn der Aufrufer die Verbindung trennt. Wenn Sie die Thread-ID haben, stellen Sie den Thread wieder her, um das Ergebnis zu prüfen.

Wenn Sie eine Aktionsfunktion direkt mit `preview: false` oder `preview=False` aufrufen, entfällt die Reservierung. Ein Abbruch kann den Aufruf unterbrechen und das SDK speichert keinen Beleg. Fragen Sie vor einem erneuten Versuch mit der Anfrage-ID Ihrer App beim Dienst nach.

## Wenn das Ergebnis unbekannt ist

Das SDK gibt den Status `outcome_unknown` zurück, wenn es den Thread vor Beginn des Schreibvorgangs gespeichert hat, das Ergebnis aber nicht bestätigen kann. Behandeln Sie diesen Ergebnisstatus getrennt von `AgentError.reason`.

Suchen Sie den Schreibvorgang anhand der wiederhergestellten `actionId` (TypeScript) oder `action_id` (Python) im ursprünglichen Dienst innerhalb des authentifizierten Zugriffsbereichs. Diese ID kennzeichnet einen reservierten Vorgang auch dann, wenn der Agent oder MCP die Vorschau übersprungen hat. Sie belegt keine Freigabe. Fehlt ein Beleg, bleibt der Ausgang ungewiss. Selbst wenn die Gästezahl mit der Anfrage übereinstimmt, beweist das nicht, dass der ursprüngliche Schreibvorgang erfolgreich war.

- Bestätigt der Dienst den Schreibvorgang, zeigen Sie den Beleg an und laden Sie die Buchung neu.
- Wenn der Dienst garantiert, dass der ursprüngliche Schreibvorgang niemals wirksam werden kann, können Sie erneut um Freigabe bitten.
- Bleibt das Ergebnis ungewiss, senden Sie die Anfrage vorerst nicht erneut und bitten Sie das Betriebsteam um Prüfung. In einem neuen Thread erhält der Vorschlag eine neue ID, sodass die Änderung zweimal ausgeführt werden könnte.

Wenn Sie dieselbe Entscheidung erneut senden, erhalten Sie möglicherweise das letzte Ergebnis. Veraltete oder widersprüchliche Entscheidungen können keinen Schreibvorgang auslösen. Das Speichern des nächsten Durchlaufs ersetzt die letzte Entscheidung. Vergleichen Sie deshalb die zurückgegebene ID mit der ID des ursprünglichen Vorschlags.

In den Freigabeanleitungen erfahren Sie, wie Sie mit den einzelnen wiederhergestellten Statuswerten umgehen.

- [TypeScript](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [Python](../python/approval.md#recover-when-no-response-arrives-after-approval)
