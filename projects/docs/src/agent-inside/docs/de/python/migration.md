---
title: "Von 0.2 auf 0.3 aktualisieren · Python"
sourceRevision: 56beebfec7c37be80670d9930688a2250f96f34d7bbefcd3c596e1587a6c2478
---

[Schließen Sie offene Schreibvorgänge ab und stellen Sie den Speicher sicher um](../guides/recovery.md#switch-traffic-safely), bevor Sie Version 0.2 verlassen.

## App aktualisieren

Aktualisieren Sie [agent-inside](README.md) bei Bedarf mit dem [MCP-Extra](mcp.md). Das Wheel enthält die Rust-Laufzeit.

Dekorieren Sie typisierte Abfragen mit `@tool()`. Behalten Sie Docstring und Rückgabetypannotation bei. Übergeben Sie die dekorierten Funktionen an `Agent(model, tools=[...])`. Verwenden Sie `agent.thread()` für Folgefragen.

Setzen Sie `enabled` explizit für MCP. Prüfen Sie Rechte im Geschäftsdienst erneut. Nehmen Sie alte Token-Endpunkte außer Betrieb und widerrufen Sie überholte Berechtigungen und Token vor dem Ausstellerwechsel. Verlangen Sie für die neue Ressource eine neue Autorisierung.

## Einen Chat Completions-Endpunkt beibehalten

Verwenden Sie Ihre bisherige URL, Ihren API-Schlüssel und Ihre Modell-ID weiter. Ändern Sie die Verbindung vor Beginn eines Gesprächs.

Ersetzen Sie das Extra `agent-inside[chat]` durch `agent-inside` und `openai`. Ersetzen Sie `openai_compatible` durch `create_openai` aus `agent_inside.providers`. Konfigurieren Sie einen `AsyncOpenAI`-Client mit `base_url` und `api_key` und übergeben Sie anschließend `create_openai(client)(model_id)` als [Modell](models.md).

## Einen freigegebenen Schreibvorgang migrieren

Registrieren Sie Änderungen zusammen mit Lesevorgängen in `tools`. Jede Aktion benötigt eine Vorschau und eine Belegabfrage (`reconcile`). Übergeben Sie dem Agenten persistenten Speicher (`storage`) und eine Vertragsversion (`version`). Fordern Sie ausdrücklich eine [Freigabe durch einen Menschen](../guides/approval.md) an.

Ersetzen Sie `actions` und `contract_version` durch `tools` und `version`. Ersetzen Sie `operation` und `journal` pro Durchlauf durch einen gespeicherten Thread. Akzeptieren Sie `context`, `revision` (früher `expected_version`) und `action_id` nur als Schlüsselwortargumente. Verwenden Sie `action_id`, um doppelte Schreibzugriffe zu verhindern und den Beleg zu finden.

[Öffnen Sie den Thread erneut](approval.md#from-a-question-to-a-confirmed-change), um eine Änderung zu bestätigen oder wiederherzustellen. Wenden Sie eine Entscheidung aus 0.2 nie auf eine Aktion aus 0.3 an.

## Weitere Änderungen

| Bisher | In 0.3 |
| --- | --- |
| Modellauswahl und separate Prüfdienste | Standardmäßig ein Modell. Prüfung mit `reviewer` überschreiben. Für separate Textprüfung `provider.decision_model(id)` verwenden. Siehe [Modelle](models.md#choose-a-separate-reviewer). |
| HTTP-Handler für Chat und Fortsetzung | [Ein authentifizierter Endpunkt](../guides/http.md) für Fragen, Entscheidungen und Wiederherstellung. |
| Separate Authentifizierung oder persönliche Tokenspeicher | Verifizierte Hostidentität oder vorhandenen OAuth-Aussteller verwenden. Keine Tokenverwaltung. |
| Typisierte Antworten und Anhänge | Pro Runde [Dateien und Ausgabeschema](inputs.md#send-an-image) übergeben. Uploadgrenzen in der App festlegen. |
| Lange Gespräche | [Threads](agent.md#agentthread) behalten einen begrenzten Ausschnitt des jüngsten Dialogs ohne automatische Zusammenfassungen. |
| Automatische Ergebnisaufteilung | Eine Seite aus dem Geschäftsdienst zurückgeben und ihren Cursor im Tool deklarieren. |
| Tracing | `on_progress` und gemeldeten Tokenverbrauch verwenden. Kein integrierter Exporter. |

Für frühere Integrationen siehe [Quellcode von 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
