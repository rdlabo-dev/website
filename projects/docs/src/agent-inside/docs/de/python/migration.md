---
title: "Von 0.2 auf 0.3 aktualisieren"
sourceRevision: 55c294c4b942a785f08b92f8f6be36f791e111590dc528f33b30eeabc7abe7c9
---

[Schließen Sie offene Schreibvorgänge ab und stellen Sie den Speicher sicher um](../concepts/recovery.md#switch-traffic-safely), bevor Sie Version 0.2 verlassen.

## App aktualisieren

Aktualisieren Sie [agent-inside](README.md) bei Bedarf mit dem [MCP-Extra](mcp.md). Das Wheel enthält die Rust-Laufzeit.

Dekorieren Sie typisierte Abfragen mit `@tool()`. Behalten Sie Docstring und Rückgabetypannotation bei. Übergeben Sie die dekorierten Funktionen an `Agent(model, tools=[...])`. Verwenden Sie `agent.thread()` für Folgefragen.

Setzen Sie `enabled` explizit für MCP. Prüfen Sie Rechte im Geschäftsdienst erneut. Nehmen Sie alte Token-Endpunkte außer Betrieb und widerrufen Sie überholte Berechtigungen und Token vor dem Ausstellerwechsel. Verlangen Sie für die neue Ressource eine neue Autorisierung.

### Chat Completions-Endpunkt beibehalten

Behalten Sie Endpunkt-URL, API-Schlüssel und Modell-ID bei. Ersetzen Sie vor dem ersten Gespräch die alte Verbindung.

Ersetzen Sie das Extra `agent-inside[chat]` durch `agent-inside` und `openai`. Ersetzen Sie `openai_compatible` durch `create_openai` aus `agent_inside.providers`. Konfigurieren Sie einen `AsyncOpenAI`-Client mit `base_url` und `api_key` und übergeben Sie anschließend `create_openai(client)(model_id)` als [Modell](models.md).

### Freigabepflichtigen Schreibzugriff migrieren

Registrieren Sie für neue Vorgänge Änderungen zusammen mit Abfragen in `tools`. Stellen Sie eine Vorschau, eine Belegsuche (`reconcile`), dauerhaftes `storage` und ein Vertragsfeld `version` bereit. Jede Änderung erfordert ausdrückliche Freigabe.

Ersetzen Sie `actions` und `contract_version` durch `tools` und `version`. Ersetzen Sie `operation` und `journal` pro Durchlauf durch einen gespeicherten Thread. Akzeptieren Sie `context`, `revision` (früher `expected_version`) und `action_id` nur als Schlüsselwortargumente. Verwenden Sie `action_id`, um doppelte Schreibzugriffe zu verhindern und den Beleg zu finden.

[Öffnen Sie den Thread erneut](drafts.md#from-a-question-to-a-confirmed-change), um eine Änderung zu bestätigen oder wiederherzustellen. Wenden Sie eine Entscheidung aus 0.2 nie auf eine Aktion aus 0.3 an.

### Weitere Änderungen

| Bisher | In 0.3 |
| --- | --- |
| Eine Funktion für App, Chat und MCP | Eine typisierte Abfrage. MCP-Zugriff explizit aktivieren. |
| Modellauswahl und separate Prüfdienste | Standardmäßig ein Modell. Prüfung mit `reviewer` überschreiben. Für separate Textprüfung `provider.decision_model(id)` verwenden. Siehe [Modelle](models.md#choose-a-separate-reviewer). |
| Direkte Aktionen oder Freigabejournal des Hosts | [Agenten ohne Modell](drafts.md) für Vorschau, ausdrückliche Freigabe und Belegwiederherstellung verwenden. |
| HTTP-Handler für Chat und Fortsetzung | Ein authentifizierter Endpunkt für Frage, Entscheidung oder Wiederherstellung. |
| Separate Authentifizierung oder persönliche Tokenspeicher | Verifizierte Hostidentität oder vorhandenen OAuth-Aussteller verwenden. Keine Tokenverwaltung. |
| Typisierte Antworten und Anhänge | Pro Runde [Dateien und Ausgabeschema](models.md#send-an-image) übergeben. Uploadgrenzen in der App festlegen. |
| Lange Gespräche | Begrenzter aktueller Dialog. Keine automatische Zusammenfassung. |
| Automatische Ergebnisaufteilung | Eine Seite aus dem Geschäftsdienst zurückgeben und ihren Cursor im Tool deklarieren. |
| Tracing | `on_progress` und gemeldeten Tokenverbrauch verwenden. Kein integrierter Exporter. |

Für frühere Integrationen siehe [Quellcode von 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
