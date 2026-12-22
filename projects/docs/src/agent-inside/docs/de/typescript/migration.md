---
title: "Von 0.2 auf 0.3 aktualisieren"
sourceRevision: 669dc9e673472746b9ff4c0e691ddd6ae9d04fbe238ced21c4d1f6330d43231c
---

[Schließen Sie offene Schreibvorgänge ab und stellen Sie den Speicher sicher um](../concepts/recovery.md#switch-traffic-safely), bevor Sie Version 0.2 verlassen.

## App aktualisieren

Aktualisieren Sie das [Core-SDK](README.md) und alle [MCP- oder Auth-Pakete](mcp.md) gemeinsam. Die veröffentlichten SDKs enthalten die Rust-Laufzeit.

Entfernen Sie `kind: ToolKind.Read` aus Lesefunktionen. Geben Sie `outputSchema` für das öffentliche Ergebnis an. Ersetzen Sie `agent.startThread()` durch `agent.thread()`. Lassen Sie TypeScript die Tool-Zuordnung ableiten, damit es Aktionsargumente und erforderlichen Speicher prüfen kann. Binden Sie bei NestJS den [HTTP-Handler](../../BUILD.md#app-http-endpoint) in Ihre vorhandene authentifizierte Route ein.

Setzen Sie `enabled` explizit für MCP. Prüfen Sie Rechte im Geschäftsdienst erneut. Nehmen Sie alte Token-Endpunkte außer Betrieb und widerrufen Sie überholte Berechtigungen und Token vor dem Ausstellerwechsel. Verlangen Sie für die neue Ressource eine neue Autorisierung.

### Chat Completions-Endpunkt beibehalten

Behalten Sie Endpunkt-URL, API-Schlüssel und Modell-ID bei. Ersetzen Sie vor dem ersten Gespräch die alte Verbindung.

Ersetzen Sie `openAICompatible` aus `@agent-inside/core/provider`. Installieren Sie `@ai-sdk/openai@4`, importieren Sie `createOpenAI` aus `@ai-sdk/openai` und übergeben Sie `createOpenAI({ baseURL, apiKey }).chat(id)` als [Modell](models.md).

### Freigabepflichtigen Schreibzugriff migrieren

Registrieren Sie für neue Vorgänge Änderungen zusammen mit Abfragen in `tools`. Stellen Sie eine Vorschau, eine Belegsuche (`reconcile`), dauerhaftes `storage` und ein Vertragsfeld `version` bereit. Jede Änderung erfordert ausdrückliche Freigabe.

Entfernen Sie `kind: ToolKind.Action` und `approval`. Verwenden Sie `result.actionId`, wenn `result.interrupt` vorhanden ist. Übergeben Sie diese ID an `resume` als `actionId` anstelle von `interruptId`. Bei Ausführung und Belegsuche ersetzt `actionId` den Wert `idempotencyKey`. Verwenden Sie beim Commit `revision` anstelle von `expectedVersion`.

[Öffnen Sie den Thread erneut](drafts.md#from-a-question-to-a-confirmed-change), um eine Änderung zu bestätigen oder wiederherzustellen. Wenden Sie eine Entscheidung aus 0.2 nie auf eine Aktion aus 0.3 an.

### Weitere Änderungen

| Bisher | In 0.3 |
| --- | --- |
| Eine Funktion für App, Chat und MCP | Eine typisierte Abfrage. MCP-Zugriff explizit aktivieren. |
| Modellauswahl und separate Prüfdienste | Standardmäßig ein Modell. Prüfung mit `reviewer` überschreiben. Für separate Textprüfung `provider.decisionModel(id)` verwenden. Siehe [Modelle](models.md#choose-a-separate-reviewer). |
| Direkte Aktionen oder Freigabejournal des Hosts | [Agenten ohne Modell](drafts.md) für Vorschau, ausdrückliche Freigabe und Belegwiederherstellung verwenden. |
| HTTP-Handler für Chat und Fortsetzung | Ein authentifizierter Endpunkt für Frage, Entscheidung oder Wiederherstellung. |
| Separate Authentifizierung oder persönliche Tokenspeicher | Verifizierte Hostidentität oder vorhandenen OAuth-Aussteller verwenden. Keine Tokenverwaltung. |
| Typisierte Antworten und Anhänge | Pro Runde [Dateien und Ausgabeschema](models.md#send-an-image) übergeben. Uploadgrenzen in der App festlegen. |
| Lange Gespräche | Begrenzter aktueller Dialog. Keine automatische Zusammenfassung. |
| Automatische Ergebnisaufteilung | Eine Seite aus dem Geschäftsdienst zurückgeben und ihren Cursor im Tool deklarieren. |
| Eigenes Tracing-Paket | Fortschritts-Callback und gemeldeter Tokenverbrauch. Kein integrierter Exporter. |
| Framework- und Bereitstellungsbeispiele | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) und ausführbare Dienst-, HTTP-, SQL- und MCP-Beispiele in [test](../../test) und im [Playground](../../playground). |

Für frühere Integrationen siehe [Quellcode von 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
