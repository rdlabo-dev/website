---
title: "Migration · Python"
sourceRevision: 5f8cde6ac1978223b1f6545863f80e02a29eada2c9dfd71ba444f66fc0f170d1
---

## Umstieg von 0.5.0

Fangen Sie [`AgentError`](../guides/recovery.md#stopped-turns) aus `agent_inside` ab. Nutzen Sie `reason` und `limit_reason` bei abgebrochenen Runden. Aktualisieren Sie HTTP- und SSE-Clients, um `max_steps` von `limit` zu unterscheiden, das optionale `limitReason` zu lesen und `error` statt `failed` oder einer leeren 500-Antwort zu verarbeiten. [JSON-Antworten](../guides/http.md#http-status-codes) für `limit` und `max_steps` verwenden jetzt 422 statt 429. Entfernen Sie für diese Abbrüche den automatischen Backoff. Streaming-Clients erhalten weiterhin ein Fehlerereignis.

Ersetzen Sie Dateitupel in Aufrufen und eigenen Anbietern durch [Anhangs-Dictionaries](inputs.md#files). Grenzen Sie mit `result.status` den Union-Typ `Result` vor dem Lesen der Angebotsfelder ein. Entfernen Sie direkte Konstruktion und Prüfungen mit `isinstance(value, Result)`. Geben Sie jedem bei einem Agenten oder MCP registrierten Tool einen aussagekräftigen Docstring. Verwenden Sie bei Validierungsaliasen pro Eingabe eine eindeutige Zeichenkette.

Ersetzen Sie `approve=key` und `reject=key` durch `action_id=key, action="approve"` und `action_id=key, action="reject"`. Übergeben Sie das Paar mit eingeschränktem Speicher und Kontext an `agent.run` oder die Aktionsfunktion. Benennen Sie Geschäftsparameter namens `action` in Änderungstools um. Behalten Sie den Übertragungsnamen über einen Pydantic-Alias bei.

Aktualisieren Sie [HTTP-Clients](../guides/http.md) und Server gemeinsam. Senden Sie `actionId` und `action` im Anfragekörper. Alte Entscheidungsformate ergeben HTTP 400. Bestehende Angebote behalten IDs und Ablaufzeiten. Der MCP-Host-Callback liefert weiterhin einen booleschen Wert.

## Umstieg von 0.4.0

Ersetzen Sie `agent.thread()` durch [Agentenaufrufe](agent.md#thread). Entfernen Sie `storage` aus dem Konstruktor. Beschränken Sie den Speicher bei jedem Aufruf einschließlich `handle` auf den authentifizierten Nutzer und die Ressource. Lassen Sie ihn bei einer einmaligen Abfrage weg. Auch für ein fortlaufendes Gespräch im Arbeitsspeicher müssen Sie Speicher übergeben und die zurückgegebene `thread_id` aufbewahren.

| v0.4.0 | Aktuell |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

Warten Sie jeden Aufruf ab. Verwenden Sie `token_budget` und `approval_timeout_ms` für Grenzen pro Aufruf.

Verwenden Sie für Folgefragen die vom SDK erzeugte UUID. Stellen Sie bei eigener ID Belege oder unklare Schreibvorgänge über das SDK wieder her und beginnen Sie dann ein neues Gespräch ohne ID. Verwalten Sie die Zuordnung zur Anwendungs-ID in der App. [Prüfen Sie vor der Verkehrsumstellung bestehende Angebote und Schreibvorgänge](../guides/recovery.md#switch-traffic-safely).

Prüfen Sie [Speichergrenzen und nachgelagerte ID-Limits](../guides/approval.md#upgrading-existing-integrations). Neue Aktions-IDs sind opake Zeichenketten mit derzeit 76 Zeichen.

Ersetzen Sie bei [HTTP](../guides/http.md) die Entscheidung mit drei Feldern durch `actionId` und `action`. Lesen Sie `status` und `output` und verarbeiten Sie das SSE-Ereignis `error`. Ersetzen Sie in den Protokollfiltern `resume` durch `approve` und `reject`.

## Ergebnisse und Fehler behandeln

Ersetzen Sie `finish_reason` und `action_status` durch [`result.status`](agent.md#async-run). Eine Antwort liefert `completed`, ein abgeschlossener Schreibvorgang `executed` und ein abgelehntes Angebot `rejected`. Lesen Sie Texte, typisierte Antworten und öffentliche Bestätigungen aus `output`. Die Wiederherstellung eines gültigen Threads ohne aktuelles Angebot oder Beleg liefert `None`.

Lesen Sie die Tokenzahlen im [Rundenprotokoll](../guides/context.md#observing-calls). Behandeln Sie `outcome_unknown` als Ergebnis und prüfen Sie vor einem neuen Schreibversuch den ursprünglichen Dienst.

## Aktionen direkt aufrufen

Agenten benötigen jetzt ein Modell. Ersetzen Sie benannte Formularvorschläge durch [Aktionsaufrufe](approval.md#call-an-action-as-a-function). MCP-Freigabe-Callbacks erhalten das offene Ergebnis direkt mit dem vertrauenswürdigen Kontext. Übergeben Sie eine auf diesen Aufrufer beschränkte Speicher-Factory.

Funktionen, Formulare und MCP speichern jetzt eine einzelne Aktion unter ihrer stabilen Tool-ID. Schließen Sie offene Angebote dieser Wege vor dem Upgrade im bisherigen Deployment ab oder lassen Sie sie verfallen. Stellen Sie ältere Belege im bisherigen Deployment wieder her. Prüfen Sie unklare Schreibvorgänge anhand des ursprünglichen Belegs, bevor Sie eine weitere Änderung anfordern. Nutzen Sie bei neuen MCP-Angeboten die [Wiederherstellung über die Aktion](mcp.md#recover-a-lost-reply) mit der Serverversion.

## Schätzungen von Freigaben trennen

Ersetzen Sie `preview_in_chat` durch `preview`. Registrieren Sie für Preisfragen einen Lesezugriff, der dieselbe Preisfunktion verwendet und nur öffentliche Felder liefert. Prüfen Sie seine Zugriffsrechte separat. Nehmen Sie ihn nur in MCP auf, wenn diese Clients ihn sehen sollen.

Schätzungen folgen dem normalen Leseablauf. Sind Aktionen verfügbar, prüft das SDK nach einer Abfrage auch jede generierte Antwort auf falsche Erfolgsmeldungen. Der Prüfer kann solche Aussagen übersehen. Belegen Sie gespeicherte Änderungen mit dem Beleg der abgeschlossenen Aktion.

Gespeicherte Threads prüfen die Namen der autorisierten Tools. Registrieren Sie den Lesezugriff als `preview_<name>` mit denselben Rechten, um den Katalog beizubehalten. Lassen Sie bei gleicher Bedeutung Tool-ID der Aktion und Vertragsversion unverändert.

## Offene Freigaben auslesen

Prüfen Sie `result.status == "pending"` beim ersten Angebot und bei geänderten Bedingungen. Der bisherige Abschlussgrund `interrupted` und die Eigenschaften `result.interrupt` und `result.preview` entfallen. Lesen Sie `tool_id`, `summary`, `changes`, `warnings` und `expires_at` direkt aus dem Ergebnis. [Zeigen Sie das Angebot und holen Sie eine Entscheidung ein](approval.md#confirm-or-decline).

Aktualisieren Sie [JSON- und SSE-Clients](../guides/http.md#waiting-for-approval) und Protokollfilter für `pending`. HTTP verwendet camelCase-Felder auf oberster Ebene.

## Fehlerbehandlung in die App verlagern

Entfernen Sie `reconcile` aus Tooldefinitionen und Protokollfiltern. Fangen Sie beim Lesen, bei Vorschauen, Freigabeprüfungen und Schreibvorgängen Ausnahmen am Aktionsaufruf oder bei `agent.run()` ab. Speichern Sie vor der Freigabe Thread-ID und `action_id`.

Chatbelege lassen sich mit der ursprünglichen Registrierung weiterhin wiederherstellen. Bei einem reservierten Schreibvorgang ohne Beleg liefert `restore()` jetzt `outcome_unknown` ohne Dienstabfrage. [Prüfen Sie den ursprünglichen Vorgang](../guides/recovery.md#verify-the-receipt), bevor Sie eine weitere Änderung anbieten. Das SDK wiederholt diesen Schreibvorgang nie.

## Direkte Vorschauen migrieren

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen eingeschränkten `storage`. Setzen Sie `preview=False` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt. Sofortige Funktionsaufrufe liefern das validierte fachliche Ergebnis ohne Thread-Speicherung.

Verwerfen Sie offene Hashwerte. [Rufen Sie die Funktion auf](approval.md#call-an-action-as-a-function), um ein neues Angebot zu zeigen. Übermitteln Sie die angezeigte `action_id` auf demselben Weg. Wiederholen Sie die Bestätigung bei geänderten Bedingungen.

## Änderungen seit 0.3.0

Geben Sie jeder Aktion mit `preview` eine stabile `id`, etwa `@tool(id="booking.update", preview=quote)`. Bei Lesezugriffen ist sie optional. Alle angegebenen IDs müssen innerhalb eines Agenten oder MCP-Servers eindeutig sein. Behalten Sie den bisherigen Toolnamen bei.

[Prüfen Sie vor dem Deployment offene Freigaben und Schreibvorgänge](../guides/recovery.md#switch-traffic-safely). Fehlt bei einem gespeicherten Angebot oder einem reservierten Schreibvorgang die ursprüngliche Tool-ID, löst das SDK eine Ausnahme aus. Ein konfigurierter Logger meldet `thread_conflict`. Prüfen Sie vor einem weiteren Schreibversuch den ursprünglichen Dienst anhand der Aktions-ID.

Tooleingaben prüfen jetzt auch Standardwerte. Verwenden Sie etwa `guests: int = 2` anstelle von `guests: int = "2"`.

Prüfen Sie die Einschränkungen, Validatoren und Serialisierer von Pydantic `Annotated`. Direkte Aufrufe verwenden Parameternamen. Agenten und MCP verwenden Eingabealiase und erhalten serialisierte Ergebnisse.

## Upgrade von 0.2 auf 0.3

[Schließen Sie offene Schreibvorgänge ab und stellen Sie den Speicher sicher um](../guides/recovery.md#switch-traffic-safely), bevor Sie Version 0.2 verlassen.

### App aktualisieren

Aktualisieren Sie [agent-inside](README.md) bei Bedarf mit dem [MCP-Extra](mcp.md). Das Wheel enthält die Rust-Laufzeit.

Dekorieren Sie typisierte Abfragen mit `@tool()`. Behalten Sie Docstring und Rückgabeannotation bei. Übergeben Sie die dekorierten Funktionen an `Agent(model, tools=[...])`.

Setzen Sie `enabled` explizit für MCP. Prüfen Sie Rechte im Geschäftsdienst erneut. Nehmen Sie alte Token-Endpunkte außer Betrieb und widerrufen Sie überholte Berechtigungen und Token vor dem Ausstellerwechsel. Verlangen Sie für die neue Ressource eine neue Autorisierung.

### Einen Chat Completions-Endpunkt beibehalten

Verwenden Sie Ihre bisherige URL, Ihren API-Schlüssel und Ihre Modell-ID weiter. Ändern Sie die Verbindung vor Beginn eines Gesprächs.

Ersetzen Sie das Extra `agent-inside[chat]` durch `agent-inside` und `openai`. Ersetzen Sie `openai_compatible` durch `create_openai` aus `agent_inside.providers`. Konfigurieren Sie einen `AsyncOpenAI`-Client mit `base_url` und `api_key` und übergeben Sie anschließend `create_openai(client)(model_id)` als [Modell](models.md).

### Einen freigegebenen Schreibvorgang migrieren

Registrieren Sie Änderungen neben Lesezugriffen in `tools`. Jede Agentenaktion benötigt eine Vorschau. Legen Sie eine Vertragsversion mit `version` am Agenten fest und übergeben Sie bei jedem Aufruf dauerhaften `storage`. Verlangen Sie eine ausdrückliche [menschliche Freigabe](../guides/approval.md).

Ersetzen Sie `actions` und `contract_version` durch `tools` und `version`. Ersetzen Sie `operation` und `journal` pro Durchlauf durch einen gespeicherten Thread. Akzeptieren Sie `context`, `revision` (früher `expected_version`) und `action_id` nur als Schlüsselwortargumente. Verwenden Sie `action_id`, um doppelte Schreibzugriffe zu verhindern und den Beleg zu finden.

[Öffnen Sie den Thread erneut](approval.md#confirm-or-decline), um eine Änderung zu bestätigen oder wiederherzustellen. Wenden Sie eine Entscheidung aus 0.2 nie auf eine Aktion aus 0.3 an.

### Weitere Änderungen

| Bisher | In 0.3 |
| --- | --- |
| Modellauswahl und separate Prüfdienste | Standardmäßig ein Modell. Prüfung mit `reviewer` überschreiben. Für separate Textprüfung `provider.decision_model(id)` verwenden. Siehe [Modelle](models.md#choose-a-separate-reviewer). |
| HTTP-Handler für Chat und Fortsetzung | [Ein authentifizierter Endpunkt](../guides/http.md) für Fragen, Entscheidungen und Wiederherstellung. |
| Separate Authentifizierung oder persönliche Tokenspeicher | Verifizierte Hostidentität oder vorhandenen OAuth-Aussteller verwenden. Keine Tokenverwaltung. |
| Typisierte Antworten und Anhänge | Pro Runde [Dateien und Ausgabeschema](inputs.md#send-an-image) übergeben. Uploadgrenzen in der App festlegen. |
| Lange Gespräche | [Threads](agent.md#thread) behalten einen begrenzten Ausschnitt des letzten Dialogs ohne automatische Zusammenfassung. |
| Automatische Ergebnisaufteilung | Eine Seite aus dem Geschäftsdienst zurückgeben und ihren Cursor im Tool deklarieren. |
| Tracing | `on_progress` und gemeldeten Tokenverbrauch verwenden. Kein integrierter Exporter. |

Für frühere Integrationen siehe [Quellcode von 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
