---
title: "Migration · TypeScript"
sourceRevision: 301c7101fc9b83a536f8ebd15111fd30583db576be2fe16b71686aeff18d46b3
---

## Änderungen seit 0.3.0

Geben Sie jeder Aktion mit `preview` oder `previewInChat` eine stabile `id`, etwa `tool({ ...options, id: 'booking.update' })`. Bei Lesevorgängen ist sie optional. Alle angegebenen IDs müssen innerhalb eines Agenten oder MCP-Servers eindeutig sein. Behalten Sie den bisherigen Toolnamen bei.

[Prüfen Sie vor der Bereitstellung ausstehende Freigaben und Schreibvorgänge](../guides/recovery.md#switch-traffic-safely). Fehlt einem gespeicherten Angebot oder einem Schreibvorgang mit erfasstem Ausführungsrecht die ursprüngliche Tool-ID, liefert die Fortsetzung `thread_conflict`. Prüfen Sie vor einem erneuten Schreibversuch den ursprünglichen Dienst anhand der Aktions-ID.

Behalten Sie für Agenten und MCP `reconcile` und den Speicher bei. Der direkte Toolaufruf ist optional und führt das Tool standardmäßig sofort aus. Ein gemeinsamer Handler muss bei [direkten Aufrufen](approval.md#define-an-action) mit fehlenden Werten für `revision` und `actionId` umgehen können.

Prüfen Sie die Schematransformationen für Aktionen von Agenten und MCP. Geben Sie einfache JSON-Daten zurück, auch wenn eine Transformation zuvor eine Klasseninstanz zurückgab.

## Upgrade von 0.2 auf 0.3

[Schließen Sie offene Schreibvorgänge ab und stellen Sie den Speicher sicher um](../guides/recovery.md#switch-traffic-safely), bevor Sie Version 0.2 verlassen.

### App aktualisieren

Aktualisieren Sie das [Core-SDK](README.md) und alle [MCP- oder Auth-Pakete](mcp.md) gemeinsam. Die veröffentlichten SDKs enthalten die Rust-Laufzeit.

Entfernen Sie `kind: ToolKind.Read` aus Lesefunktionen. Geben Sie `outputSchema` für das öffentliche Ergebnis an. Ersetzen Sie `agent.startThread()` durch `agent.thread()`. Lassen Sie TypeScript die Tool-Zuordnung ableiten, damit es Aktionsargumente und erforderlichen Speicher prüfen kann. Binden Sie bei NestJS den [HTTP-Handler](../guides/http.md) in Ihre vorhandene authentifizierte Route ein.

Setzen Sie `enabled` explizit für MCP. Prüfen Sie Rechte im Geschäftsdienst erneut. Nehmen Sie alte Token-Endpunkte außer Betrieb und widerrufen Sie überholte Berechtigungen und Token vor dem Ausstellerwechsel. Verlangen Sie für die neue Ressource eine neue Autorisierung.

### Einen Chat Completions-Endpunkt beibehalten

Verwenden Sie Ihre bisherige URL, Ihren API-Schlüssel und Ihre Modell-ID weiter. Ändern Sie die Verbindung vor Beginn eines Gesprächs.

Ersetzen Sie `openAICompatible` aus `@agent-inside/core/provider`. Installieren Sie `@ai-sdk/openai@4`, importieren Sie `createOpenAI` aus `@ai-sdk/openai` und übergeben Sie `createOpenAI({ baseURL, apiKey }).chat(id)` als [Modell](models.md).

### Einen freigegebenen Schreibvorgang migrieren

Registrieren Sie Änderungen zusammen mit Lesevorgängen in `tools`. Jede Agentenaktion benötigt eine Vorschau und eine Belegabfrage (`reconcile`). Übergeben Sie dem Agenten persistenten Speicher (`storage`) und eine Vertragsversion (`version`). Fordern Sie ausdrücklich eine [Freigabe durch einen Menschen](../guides/approval.md) an.

Entfernen Sie `kind: ToolKind.Action` und `approval`. Verwenden Sie `result.actionId`, wenn `result.interrupt` vorhanden ist. Übergeben Sie diese ID an `resume` als `actionId` anstelle von `interruptId`. Bei Ausführung und Belegsuche ersetzt `actionId` den Wert `idempotencyKey`. Verwenden Sie beim Commit `revision` anstelle von `expectedVersion`.

[Öffnen Sie den Thread erneut](approval.md#from-a-question-to-a-confirmed-change), um eine Änderung zu bestätigen oder wiederherzustellen. Wenden Sie eine Entscheidung aus 0.2 nie auf eine Aktion aus 0.3 an.

### Weitere Änderungen

| Bisher | In 0.3 |
| --- | --- |
| Modellauswahl und separate Prüfdienste | Standardmäßig ein Modell. Prüfung mit `reviewer` überschreiben. Für separate Textprüfung `provider.decisionModel(id)` verwenden. Siehe [Modelle](models.md#choose-a-separate-reviewer). |
| HTTP-Handler für Chat und Fortsetzung | [Ein authentifizierter Endpunkt](../guides/http.md) für Fragen, Entscheidungen und Wiederherstellung. |
| Separate Authentifizierung oder persönliche Tokenspeicher | Verifizierte Hostidentität oder vorhandenen OAuth-Aussteller verwenden. Keine Tokenverwaltung. |
| Typisierte Antworten und Anhänge | Pro Runde [Dateien und Ausgabeschema](inputs.md#send-an-image) übergeben. Uploadgrenzen in der App festlegen. |
| Lange Gespräche | [Threads](agent.md#agentthread) behalten einen begrenzten Ausschnitt des jüngsten Dialogs ohne automatische Zusammenfassungen. |
| Automatische Ergebnisaufteilung | Eine Seite aus dem Geschäftsdienst zurückgeben und ihren Cursor im Tool deklarieren. |
| Eigenes Tracing-Paket | Fortschritts-Callback und gemeldeter Tokenverbrauch. Kein integrierter Exporter. |
| Framework- und Bereitstellungsbeispiele | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) und ausführbare Dienst-, HTTP-, SQL- und MCP-Beispiele in [test](../../test) und im [Playground](../../playground). |

Für frühere Integrationen siehe [Quellcode von 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
