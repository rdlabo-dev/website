---
title: "Migration · TypeScript"
sourceRevision: 0c1ddf4723ce8e02de9a04c53a4fde33429247a1bfdcc13b4d843fb8b578ab87
---

## Umstieg von 0.4.0

Ersetzen Sie `agent.thread()` durch [Agentenaufrufe](agent.md#thread). Entfernen Sie `storage` aus dem Konstruktor. Beschränken Sie den Speicher bei jedem Aufruf einschließlich `handle` auf den authentifizierten Nutzer und die Ressource. Lassen Sie ihn bei einer einmaligen Abfrage weg. Auch für ein fortlaufendes Gespräch im Arbeitsspeicher müssen Sie Speicher übergeben und die zurückgegebene `threadId` aufbewahren.

| v0.4.0 | Aktuell |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, { context, storage })` |
| `agent.thread({ id }).run(question)` | `agent.run(question, { threadId: id, context, storage })` |
| `thread.resume({ actionId, approved: true })` | `agent.run({ approve: actionId, context, storage })` |
| `thread.resume({ actionId, approved: false })` | `agent.run({ reject: actionId, context, storage })` |
| `thread.restore()` | `agent.restore(id, { context, storage })` |

Aktualisieren Sie `@agent-inside/core` und `@agent-inside/mcp` gemeinsam. Ersetzen Sie `invoke` durch einen direkten Toolaufruf. Nutzen Sie für Sichtbarkeitsprüfungen mit bisherigem `allowed` dieselbe Richtlinie wie für `enabled`, ohne das Tool aufzurufen. Das SDK prüft `enabled` bei Direktaufrufen, Chat und MCP. Prüfen Sie die Optionsnamen bei `run`, `handle` und `restore`. Unbekannte Schlüssel wie `token_budget` oder `approvalTimeout` lösen jetzt Ausnahmen aus. Verwenden Sie `tokenBudget` und `approvalTimeoutMs`.

Verwenden Sie für Folgefragen die vom SDK erzeugte UUID. Stellen Sie bei eigener ID Belege oder unklare Schreibvorgänge über das SDK wieder her und beginnen Sie dann ein neues Gespräch ohne ID. Verwalten Sie die Zuordnung zur Anwendungs-ID in der App. [Prüfen Sie vor der Verkehrsumstellung bestehende Angebote und Schreibvorgänge](../guides/recovery.md#switch-traffic-safely).

Prüfen Sie [Speichergrenzen und nachgelagerte ID-Limits](../guides/approval.md#upgrading-existing-integrations). Neue Aktions-IDs sind opake Zeichenketten mit derzeit 76 Zeichen.

Ersetzen Sie bei [HTTP](../guides/http.md) die Entscheidung mit drei Feldern durch `approve` oder `reject` mit der neuen Aktions-ID. Lesen Sie `status` und `output` und verarbeiten Sie das SSE-Ereignis `error`. Ersetzen Sie in den Protokollfiltern `resume` durch `approve` und `reject`.

## Ergebnisse und Fehler behandeln

Ersetzen Sie `finishReason` und `actionStatus` durch [`result.status`](agent.md#async-run). Eine Antwort liefert `completed`, ein abgeschlossener Schreibvorgang `executed` und ein abgelehntes Angebot `rejected`. Lesen Sie Texte, typisierte Antworten und öffentliche Bestätigungen aus `output`. Die Wiederherstellung eines gültigen Threads ohne aktuelles Angebot oder Beleg liefert `null`.

Behandeln Sie Fehler mit `try/catch`. Verschieben Sie Diagnosen wie `limitReason` und `totalTokens` ins [Durchgangsprotokoll](../guides/context.md#observing-calls). Behandeln Sie `outcome_unknown` weiterhin als Ergebnis. Prüfen Sie vor der Wiederholung eines unklaren Schreibvorgangs den ursprünglichen Dienst.

## Aktionen direkt aufrufen

Agenten benötigen jetzt ein Modell. Ersetzen Sie benannte Formularvorschläge durch [Aktionsaufrufe](approval.md#call-an-action-as-a-function). MCP-Freigabe-Callbacks erhalten das offene Ergebnis direkt mit dem vertrauenswürdigen Kontext. Übergeben Sie eine auf diesen Aufrufer beschränkte Speicher-Factory.

Funktionen, Formulare und MCP speichern jetzt eine einzelne Aktion unter ihrer stabilen Tool-ID. Schließen Sie offene Angebote dieser Wege vor dem Upgrade im bisherigen Deployment ab oder lassen Sie sie verfallen. Stellen Sie ältere Belege im bisherigen Deployment wieder her. Prüfen Sie unklare Schreibvorgänge anhand des ursprünglichen Belegs, bevor Sie eine weitere Änderung anfordern. Nutzen Sie bei neuen MCP-Angeboten die [Wiederherstellung über die Aktion](mcp.md#recover-a-lost-reply) mit der Serverversion.

## Schätzungen von Freigaben trennen

Ersetzen Sie `previewInChat` durch `preview`. Registrieren Sie für Preisfragen einen Lesezugriff, der dieselbe Preisfunktion verwendet und nur öffentliche Felder liefert. Prüfen Sie seine Zugriffsrechte separat. Nehmen Sie ihn nur in MCP auf, wenn diese Clients ihn sehen sollen.

Schätzungen folgen dem normalen Leseablauf. Sind Aktionen verfügbar, prüft das SDK nach einer Abfrage auch jede generierte Antwort auf falsche Erfolgsmeldungen. Der Prüfer kann solche Aussagen übersehen. Belegen Sie gespeicherte Änderungen mit dem Beleg der abgeschlossenen Aktion.

Gespeicherte Threads prüfen die Namen der autorisierten Tools. Registrieren Sie den Lesezugriff als `preview_<name>` mit denselben Rechten, um den Katalog beizubehalten. Lassen Sie bei gleicher Bedeutung Tool-ID der Aktion und Vertragsversion unverändert.

## Offene Freigaben auslesen

Prüfen Sie `result.status === 'pending'` beim ersten Angebot und bei geänderten Bedingungen. Der bisherige Abschlussgrund `interrupted` und die Eigenschaften `result.interrupt` und `result.preview` entfallen. Lesen Sie `toolId`, `summary`, `changes`, `warnings` und `expiresAt` direkt aus dem Ergebnis. [Zeigen Sie das Angebot und holen Sie eine Entscheidung ein](approval.md#confirm-or-decline).

Aktualisieren Sie [JSON- und SSE-Clients](../guides/http.md#waiting-for-approval) und Protokollfilter für `pending`. HTTP verwendet camelCase-Felder auf oberster Ebene.

## Fehlerbehandlung in die App verlagern

Entfernen Sie `reconcile` aus Tooldefinitionen und Protokollfiltern. Fangen Sie beim Lesen, bei Vorschauen, Freigabeprüfungen und Schreibvorgängen Ausnahmen am Aktionsaufruf oder bei `agent.run()` ab. Speichern Sie vor der Freigabe Thread-ID und `actionId`.

Chatbelege lassen sich mit der ursprünglichen Registrierung weiterhin wiederherstellen. Bei einem reservierten Schreibvorgang ohne Beleg liefert `restore()` jetzt `outcome_unknown` ohne Dienstabfrage. [Prüfen Sie den ursprünglichen Vorgang](../guides/recovery.md#verify-the-receipt), bevor Sie eine weitere Änderung anbieten. Das SDK wiederholt diesen Schreibvorgang nie.

## Direkte Vorschauen migrieren

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen eingeschränkten `storage`. Setzen Sie `preview: false` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt. Sofortige Funktionsaufrufe liefern das validierte fachliche Ergebnis ohne Thread-Speicherung.

Verwerfen Sie offene Hashwerte. [Rufen Sie die Funktion auf](approval.md#call-an-action-as-a-function), um ein neues Angebot zu zeigen. Übermitteln Sie die angezeigte `actionId` auf demselben Weg. Wiederholen Sie die Bestätigung bei geänderten Bedingungen.

## Änderungen seit 0.3.0

Geben Sie jeder Aktion mit `preview` eine stabile `id`, etwa `tool({ ...options, id: 'booking.update' })`. Bei Lesezugriffen ist sie optional. Alle angegebenen IDs müssen innerhalb eines Agenten oder MCP-Servers eindeutig sein. Behalten Sie den bisherigen Toolnamen bei.

[Prüfen Sie vor dem Deployment offene Freigaben und Schreibvorgänge](../guides/recovery.md#switch-traffic-safely). Fehlt bei einem gespeicherten Angebot oder einem reservierten Schreibvorgang die ursprüngliche Tool-ID, löst das SDK eine Ausnahme aus. Ein konfigurierter Logger meldet `thread_conflict`. Prüfen Sie vor einem weiteren Schreibversuch den ursprünglichen Dienst anhand der Aktions-ID.

Prüfen Sie die Schematransformationen für Aktionen von Agenten und MCP. Geben Sie einfache JSON-Daten zurück, auch wenn eine Transformation zuvor eine Klasseninstanz zurückgab.

## Upgrade von 0.2 auf 0.3

[Schließen Sie offene Schreibvorgänge ab und stellen Sie den Speicher sicher um](../guides/recovery.md#switch-traffic-safely), bevor Sie Version 0.2 verlassen.

### App aktualisieren

Aktualisieren Sie das [Core-SDK](README.md) und alle [MCP- oder Auth-Pakete](mcp.md) gemeinsam. Die veröffentlichten SDKs enthalten die Rust-Laufzeit.

Entfernen Sie `kind: ToolKind.Read` aus Lesezugriffen. Geben Sie `outputSchema` für das öffentliche Ergebnis an. Lassen Sie TypeScript die Toolzuordnung ableiten, um Aktionsargumente und benötigten Speicher zu prüfen. Binden Sie bei NestJS den [HTTP-Handler](../guides/http.md) in die bestehende authentifizierte Route ein.

Setzen Sie `enabled` explizit für MCP. Prüfen Sie Rechte im Geschäftsdienst erneut. Nehmen Sie alte Token-Endpunkte außer Betrieb und widerrufen Sie überholte Berechtigungen und Token vor dem Ausstellerwechsel. Verlangen Sie für die neue Ressource eine neue Autorisierung.

### Einen Chat Completions-Endpunkt beibehalten

Verwenden Sie Ihre bisherige URL, Ihren API-Schlüssel und Ihre Modell-ID weiter. Ändern Sie die Verbindung vor Beginn eines Gesprächs.

Ersetzen Sie `openAICompatible` aus `@agent-inside/core/provider`. Installieren Sie `@ai-sdk/openai`, importieren Sie `createOpenAI` aus `@ai-sdk/openai` und übergeben Sie `createOpenAI({ baseURL, apiKey }).chat(id)` als [Modell](models.md).

### Einen freigegebenen Schreibvorgang migrieren

Registrieren Sie Änderungen neben Lesezugriffen in `tools`. Jede Agentenaktion benötigt eine Vorschau. Legen Sie eine Vertragsversion mit `version` am Agenten fest und übergeben Sie bei jedem Aufruf dauerhaften `storage`. Verlangen Sie eine ausdrückliche [menschliche Freigabe](../guides/approval.md).

Entfernen Sie `kind: ToolKind.Action` und `approval`. Bei `result.status === 'pending'` verwenden Sie `result.actionId` für die Entscheidung. Bei der Ausführung ersetzt `actionId` den bisherigen Wert `idempotencyKey`. Verwenden Sie beim Commit `revision` anstelle von `expectedVersion`.

[Öffnen Sie den Thread erneut](approval.md#confirm-or-decline), um eine Änderung zu bestätigen oder wiederherzustellen. Wenden Sie eine Entscheidung aus 0.2 nie auf eine Aktion aus 0.3 an.

### Weitere Änderungen

| Bisher | In 0.3 |
| --- | --- |
| Modellauswahl und separate Prüfdienste | Standardmäßig ein Modell. Prüfung mit `reviewer` überschreiben. Für separate Textprüfung `provider.decisionModel(id)` verwenden. Siehe [Modelle](models.md#choose-a-separate-reviewer). |
| HTTP-Handler für Chat und Fortsetzung | [Ein authentifizierter Endpunkt](../guides/http.md) für Fragen, Entscheidungen und Wiederherstellung. |
| Separate Authentifizierung oder persönliche Tokenspeicher | Verifizierte Hostidentität oder vorhandenen OAuth-Aussteller verwenden. Keine Tokenverwaltung. |
| Typisierte Antworten und Anhänge | Pro Runde [Dateien und Ausgabeschema](inputs.md#send-an-image) übergeben. Uploadgrenzen in der App festlegen. |
| Lange Gespräche | [Threads](agent.md#thread) behalten einen begrenzten Ausschnitt des letzten Dialogs ohne automatische Zusammenfassung. |
| Automatische Ergebnisaufteilung | Eine Seite aus dem Geschäftsdienst zurückgeben und ihren Cursor im Tool deklarieren. |
| Eigenes Tracing-Paket | Fortschritts-Callback und gemeldeter Tokenverbrauch. Kein integrierter Exporter. |
| Framework- und Bereitstellungsbeispiele | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) und ausführbare Dienst-, HTTP-, SQL- und MCP-Beispiele in [test](../../test) und im [Playground](../../playground). |

Für frühere Integrationen siehe [Quellcode von 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
