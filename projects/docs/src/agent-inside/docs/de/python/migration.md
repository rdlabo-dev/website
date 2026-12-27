---
title: "Migrationsleitfaden (Python)"
sourceRevision: a5274955a41aacf2024ed85c6f1697a474aea331ed416895009e31e530f1ff4c
---

**Wechseln Sie von einer Version mit Prüfung durch ein Modell?** [Entfernen Sie die Konfiguration des Prüfmodells](../reference/python-models.md#migrate-from-model-review) und prüfen Sie, wie Ihre App Änderungen bestätigt. Bei drei Modellstufen kann ein separater `router` die Fragen klassifizieren.

Beginnen Sie bei der installierten Version. Prüfen Sie bei dauerhafter Thread-Speicherung vor dem Umgebungswechsel die Formatänderungen.

## Umstieg von 0.7.x

[Prüfen Sie bei Aktionen neben `action_id` auch die freigegebene Revision](../migration.md#check-approval-separately-from-the-operation-id), [lösen Sie bei veralteter Revision vor dem Schreiben `VersionConflictError` aus](../migration.md#report-a-stale-revision-before-writing) und [verwenden Sie für große IDs Zeichenketten](../migration.md#preserve-numeric-action-inputs).

Direkte Aktionsvorschläge verwenden jetzt die JSON-Validierung, auch wenn Sie einen gespeicherten Vorschlag freigeben. Beispielsweise kann ein Parameter vom Typ `date | str` bei einer ISO-Datumszeichenkette ein `date` erhalten. Direkte Lesezugriffe und sofortige Aufrufe mit `preview=False` verwenden weiterhin die Python-Validierung. Ändert sich dadurch das Verhalten Ihrer Aktion, schließen Sie offene Vorschläge mit dem alten SDK ab und ändern Sie vor dem Upgrade die Vertragsversion des Tools.

Benötigen Sie nur das Endergebnis, verwenden Sie weiter `agent.run()`. Das SDK akzeptiert `on_progress` nicht mehr. [Durchlaufen Sie zur Fortschrittsanzeige die Ereignisse von `agent.stream()`](agent.md#track-the-agent-loop) und warten Sie für das Ergebnis derselben Runde auf `streamed.result`.

Lesen Sie bei [HTTP-Ereignisstreams](../reference/http.md#streaming) das Feld `stage` und die optionale `description` aus dem JSON-Objekt jedes `progress`-Ereignisses. Akzeptieren Sie die Phase auch als einfache Zeichenkette, bis alle Server aktualisiert sind. Die neuen Phasen `tool` und `preview` melden die Toolauswahl und die Vorbereitung eines Vorschlags. Clients, die nur endgültige Antworten anzeigen, können `text` und `reset` ignorieren.

Konfigurieren Sie Tools, Modell und Version beim Erstellen von `Agent`. Passen Sie die Verfügbarkeit mit `enabled` pro Aufruf an. Implementieren Sie bei einem eigenen Modell `generate` sowohl für `run()` als auch für `stream()`. Der Agent verwendet keine eigene Methode `generate_stream` mehr.

`restore()` gibt die letzte abgeschlossene Antwort jetzt auch dann in `output` zurück, wenn Frage und Antwort das Verlaufslimit überschreiten. Beim Speichern einer strukturierten Antwort vermerkt das SDK deren Format im internen Thread-Zustand. Aktualisieren Sie alle Komponenten, die aus diesem Speicher lesen, bevor Sie strukturierte Antworten speichern. Ältere SDKs können solche Threads ablehnen.

## Umstieg von 0.6.x

### Gespräche mit Thread-ID fortsetzen

Entfernen Sie die an `agent.run()` übergebenen Frage-Antwort-Paare. Das SDK liest den Verlauf jetzt ausschließlich aus dem gespeicherten Thread.

- Übergeben Sie zum [Fortsetzen eines Gesprächs](agent.md#run-the-agent) ab der ersten Runde `storage`. Übergeben Sie bei jeder Folgefrage die zurückgegebene `thread_id` mit demselben Speicher.
- Übergeben Sie für [vorübergehende Informationen](agent.md#give-the-model-information-from-your-app) wie die am Bildschirm gewählte Gästezahl `ephemeral` in den betreffenden Runden.

Das SDK importiert keine Gespräche anderer Chatdienste. Behalten Sie diese Nachrichten in Ihrer App und starten Sie für den weiteren Austausch einen neuen Thread.

### Alte und neue Snapshots trennen

Verwenden Sie für offene Vorschläge und die Prüfung unklarer Schreibvorgänge das alte SDK und den ursprünglichen Speicher. Speichern Sie neue Threads in einem eigenen Namensraum. Das neue SDK kann alte Snapshots auch ohne Zusammenfassung nicht lesen. Siehe [Umgebungswechsel und Rollback](../migration.md#incompatible-storage-formats).

### Eigenen Speicher aktualisieren

Das [Protokoll `ThreadStorage`](../reference/python-storage.md#load-and-save) hat jetzt zwei asynchrone Methoden, `load` und `save`. Integrierte Adapter implementieren bereits beide.

| Verhalten in 0.6.1 | Änderungen |
| --- | --- |
| `with_lock` | Das SDK ruft diese Methode nicht mehr auf. Behandeln Sie gleichzeitige Änderungen in `save`. |
| `load(key)` lieferte einen vorhandenen Thread als Zeichenkette | `load(thread_id)` liefert einen `Thread` oder `None` bei fehlendem Thread. |
| `save(key, data)` ersetzte eine Zeichenkette | `save(thread_id, thread, added)` prüft die Version und schreibt die nächste atomar fest. |
| Das SDK versah Schlüssel standardmäßig mit Präfixen | Eigene Speicher erhalten die unveränderte Thread-ID. Begrenzen Sie den Zugriff im Adapter auf den berechtigten Nutzer und die Ressource. |

Ersetzen Sie auch den Zeilen-Kontextmanager aus 0.6.0 durch diese beiden Methoden.

Erstellen Sie bei Version 0 den Thread nur, wenn er fehlt. Verlangen Sie sonst übereinstimmende Versionen. Schreiben Sie bei Erfolg `version + 1` fest und liefern Sie `True`. Geben Sie `False` nur bei Konflikten zurück. Lösen Sie bei Speicherfehlern eine Ausnahme aus.

### Wiederhergestellte Ergebnisse prüfen

Die Chatwiederherstellung liefert `history` und das letzte gespeicherte Ergebnis auch bei reinen Leseagenten. Prüfen Sie bei fehlendem aktuellem Ergebnis, ob `status` gleich `None` ist. Bei einem eigenständigen Tool liefert ein gültiger Thread ohne aktuellen Vorgang weiterhin `None`. Die [HTTP-Wiederherstellung](../reference/http.md#requests) liefert frühere Nachrichten über JSON und SSE. Prüfen Sie vor der Migration Gesprächszugriff, Caching und Protokollierung.

[Lange Gespräche](../reference/context.md#long-conversations) können zusätzliche Modellaufrufe zur Verlaufskomprimierung erfordern.

## Umstieg von 0.5.0

### Abgebrochene Runde behandeln

Fangen Sie [`AgentError`](../reference/errors.md#when-a-turn-stops) aus `agent_inside` ab und prüfen Sie `reason` und `limit_reason`. Unterscheiden Sie in HTTP- und SSE-Clients `max_steps` von `limit`, lesen Sie das optionale Feld `limitReason` und verarbeiten Sie `error` statt `failed` oder einer leeren 500-Antwort. Der [JSON-Antwortstatus](../reference/http.md#http-status-codes) für `limit` und `max_steps` wechselt von 429 auf 422. Entfernen Sie für diese Stopps den automatischen Backoff. Streaming-Clients erhalten weiterhin Fehlerereignisse.

### Anhänge und Toolannotationen aktualisieren

Ersetzen Sie Dateitupel in Aufrufen und eigenen Anbietern durch [Anhangs-Dictionaries](agent.md#attach-images-and-pdfs). Grenzen Sie die Union `Result` mit `result.status` vor dem Lesen der Vorschlagsfelder ein. Entfernen Sie direkte Instanziierung und Prüfungen mit `isinstance(value, Result)`. Geben Sie jedem bei Agenten oder MCP registrierten Tool einen nicht leeren Docstring. Nutzen Sie eindeutige Zeichenketten für Validierungsaliase der Eingaben.

### Entscheidung mit Aktions-ID senden

Ersetzen Sie `approve=key` durch `action_id=key, action="approve"` und `reject=key` durch `action_id=key, action="reject"`. Benennen Sie fachliche Parameter namens `action` bei Änderungstools um. Ein Pydantic-Alias kann den Übertragungsnamen erhalten.
Übergeben Sie eingeschränkten Speicher und Kontext an `agent.run` oder die Aktionsfunktion.

### HTTP-Client und -Server gemeinsam aktualisieren

Aktualisieren Sie beide Seiten des [HTTP-Endpunkts](../examples/http.md) in einem Deployment. Senden Sie `actionId` und `action` im Anfragekörper. Alte Entscheidungen führen zu HTTP 400. MCP-Host-Callbacks liefern weiterhin einen booleschen Wert.

## Umstieg von 0.4.0

### Thread-Methoden durch Agentenaufrufe ersetzen

Ersetzen Sie `agent.thread()` durch [Agentenaufrufe](agent.md#run-the-agent). Entfernen Sie `storage` aus dem Konstruktor und übergeben Sie bei jedem Aufruf einschließlich `handle` einen auf Nutzer und Ressource beschränkten Speicher. Nur ohne registrierte Aktionen dürfen Sie `storage` bei einer einmaligen Abfrage weglassen. Mit Aktionen erfordert jeder Aufruf Speicher, auch Lesezugriffe. Übergeben Sie auch für fortlaufende Gespräche im Arbeitsspeicher den Speicher und behalten Sie die zurückgegebene `thread_id`.

| v0.4.0 | Aktuelles SDK |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

Verwenden Sie `await` bei jedem Aufruf. Setzen Sie Grenzen pro Aufruf mit `token_budget` und `approval_timeout_ms`.

### Gespeicherte IDs und HTTP-Anfragen prüfen

Nutzen Sie SDK-UUIDs für Folgefragen. Prüfen Sie bei eigenen IDs Belege und unklare Schreibvorgänge in der alten Umgebung und starten Sie dann ein Gespräch ohne ID. Die App verwaltet die Zuordnung zu eigenen IDs.

Behandeln Sie Aktions-IDs als opake Zeichenketten mit derzeit 76 Zeichen. Nutzen Sie Textspalten für Idempotenzschlüssel und Beleg-IDs und prüfen Sie nachgelagerte Längenlimits. Aktualisieren Sie vor Änderungen der Freigabefrist alle Worker, die Threads fortsetzen können. Ältere Laufzeiten können das Dauerfeld ablehnen.

Ersetzen Sie bei [HTTP](../examples/http.md) die drei Entscheidungsfelder durch `actionId` und `action`. Lesen Sie `status` und `output` und verarbeiten Sie SSE-Ereignisse vom Typ `error`. Ersetzen Sie in den Rundenprotokollfiltern `resume` durch `approve` und `reject`.

## App aktualisieren

Prüfen Sie jede Verwendung älterer APIs in Ihrer App.

### Ergebnisse und Fehler behandeln

Ersetzen Sie `finish_reason` und `action_status` durch [`result.status`](../reference/python-agent.md#async-agentrun). Eine Antwort liefert `completed`, ein abgeschlossener Schreibvorgang `executed` und ein abgelehnter Vorschlag `rejected`. Lesen Sie Texte, typisierte Antworten und öffentliche Bestätigungen aus `output`.

Prüfen Sie die Tokenzahlen in den [Rundenprotokollen](../reference/logging.md). Behandeln Sie `outcome_unknown` als Ergebnis und prüfen Sie vor einem erneuten Schreibversuch den ursprünglichen Dienst.

### Aktionen direkt aufrufen

Agenten benötigen jetzt ein Modell. Ersetzen Sie Formularvorschläge mit Aktionsnamen durch einen [direkten Aktionsaufruf](approval.md#test-what-happens-when-the-price-changes). MCP-Freigabe-Callbacks erhalten das offene Ergebnis und den vertrauenswürdigen Kontext direkt. Übergeben Sie eine auf den Aufrufer beschränkte Speicher-Factory.

Funktionsaufrufe, Formulare und MCP speichern je eine Aktion unter einer stabilen Tool-ID. Übergeben Sie zum [Wiederherstellen eines neuen MCP-Vorschlags über die Aktion](../examples/python-mcp.md#recover-a-missed-response) die Serverversion.

### Preisangebote und Freigabe trennen

Ersetzen Sie `preview_in_chat` durch `preview`. Registrieren Sie für Preisfragen eine Abfrage mit derselben Preisberechnung, die nur öffentliche Felder liefert. Prüfen Sie ihre Zugriffsrechte separat und registrieren Sie sie nur bei Bedarf der Clients für MCP.

Behandeln Sie eine Preisauskunft wie eine gewöhnliche Abfrage. Zeigen Sie eine Änderung erst als gespeichert an, wenn der Dienst einen Beleg zurückgibt.

Prüfen Sie die autorisierten Toolnamen gespeicherter Threads. Registrieren Sie die Abfrage als `preview_<name>` mit denselben Rechten, um die Liste beizubehalten. Behalten Sie bei unveränderter Bedeutung der Aktion Tool-ID und Vertragsversion bei.

### Offene Vorschläge auslesen

Prüfen Sie `result.status == "pending"` bei der ersten Anfrage und bei geänderten Bedingungen. Der Abschlussgrund `interrupted`, `result.interrupt` und `result.preview` entfallen. Lesen Sie `tool_id`, `summary`, `changes`, `warnings` und `expires_at` direkt aus dem Ergebnis und [zeigen Sie den Vorschlag zur Entscheidung an](approval.md#approve-or-reject).

Aktualisieren Sie [JSON- und SSE-Clients](../reference/http.md#pending-approval) sowie Protokollfilter für `pending`. HTTP verwendet camelCase-Felder auf oberster Ebene.

### Fehler in der App behandeln

Entfernen Sie `reconcile` aus Tooldefinitionen und Protokollfiltern. Fangen Sie Ausnahmen bei Abfragen, Vorschauen, Freigabeprüfungen und Schreibzugriffen im Code ab, der die Aktion oder `agent.run()` aufruft. Speichern Sie Thread-ID und `action_id` vor der Freigabe.

Verwenden Sie bei kompatiblen Snapshots die ursprüngliche Toolregistrierung für Chatbelege. Enthält der Speicher nur eine Schreibreservierung, liefert `restore()` ohne Dienstabfrage `outcome_unknown`. [Prüfen Sie den ursprünglichen Vorgang](../reference/errors.md#when-the-outcome-is-unknown) vor einem weiteren Vorschlag. Das SDK wiederholt den Schreibvorgang nicht.

### Direkte Vorschauen migrieren

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie eingeschränkten `storage` an Funktion oder Agent. Nur vertrauenswürdiger Hostcode darf `preview=False` setzen, wenn die App die sofortige Ausführung erlaubt. Ein sofortiger Funktionsaufruf liefert das geprüfte fachliche Ergebnis ohne Thread-Speicherung.

Verwerfen Sie ausstehende Hashwerte. [Rufen Sie die Funktion auf](approval.md#test-what-happens-when-the-price-changes), um einen neuen Vorschlag anzuzeigen. Senden Sie die angezeigte `action_id` über denselben Kanal. Fragen Sie bei geänderten Bedingungen erneut.

## Änderungen seit 0.3.0

### Aktionen über Deployments hinweg identifizieren

Geben Sie jeder Aktion mit `preview` eine stabile `id`, etwa `@tool(id="booking.update", preview=quote)`. Bei Abfragen ist sie optional. IDs müssen innerhalb des Agenten oder MCP-Servers eindeutig sein. Behalten Sie bisherige Toolnamen bei.

### Vor dem Deployment offene Schreibvorgänge prüfen

[Prüfen Sie vor dem Deployment offene Freigaben und Schreibvorgänge](../migration.md#switch-environments-safely). Fehlt bei einem gespeicherten Vorschlag oder reservierten Schreibvorgang die ursprüngliche Tool-ID, löst das SDK eine Ausnahme aus und protokolliert bei konfiguriertem Logger `thread_conflict`. Prüfen Sie vor einem neuen Schreibversuch den ursprünglichen Dienst anhand der Aktions-ID.

### Eingabevalidierung prüfen

Das SDK prüft auch Standardwerte der Tooleingaben. Ändern Sie etwa `guests: int = "2"` in `guests: int = 2`.
Prüfen Sie Pydantic-Vorgaben für `Annotated`, Validatoren und Serialisierer. Direktaufrufe nutzen Parameternamen. Agenten und MCP nutzen Eingabealiase und erhalten serialisierte Ergebnisse.

## Umstieg von 0.2 auf 0.3

[Klären Sie vor dem Umstieg von 0.2 ausstehende Schreibvorgänge und wechseln Sie den Speicher sicher](../migration.md#switch-environments-safely).

### Anwendung aktualisieren

Aktualisieren Sie [agent-inside](README.md) und ergänzen Sie bei Bedarf das [MCP-Extra](../examples/python-mcp.md). Das Wheel enthält die Rust-Laufzeit.

Dekorieren Sie typisierte Abfragen mit `@tool()` und behalten Sie Docstring und Rückgabeannotation bei. Übergeben Sie die dekorierten Funktionen an `Agent(model, tools=[...])`.

Setzen Sie für MCP `enabled` explizit und prüfen Sie Rechte im Fachdienst erneut. Nehmen Sie vor dem Ausstellerwechsel den alten Token-Endpunkt außer Betrieb und widerrufen Sie ungenutzte Freigaben und Tokens. Holen Sie für die neue Ressource eine neue Autorisierung ein.

### Modellrouting migrieren

Version 0.3 entfernte das automatische Routing. Übergeben Sie im aktuellen SDK [drei Modelle](agent.md#route-questions-by-difficulty) an `model`, um jede Frage weiterzuleiten.
Das SDK klassifiziert Fragen mit `routine.generate` und verwendet das gewählte Modell für Aufrufvorschläge oder Antworten. Entfernen Sie das alte Argument `tier` aus eigenen Adaptern.

### Chat-Completions-Endpunkt beibehalten

Verwenden Sie URL, API-Schlüssel und Modell-ID weiter. Aktualisieren Sie vor Gesprächsbeginn die Verbindungseinstellungen.

Ersetzen Sie `agent-inside[chat]` durch `agent-inside` und `openai`. Ersetzen Sie `openai_compatible` durch `create_openai` aus `agent_inside.providers`. Setzen Sie `base_url` und `api_key` auf `AsyncOpenAI` und übergeben Sie dann `create_openai(client)(model_id)` als [Modell](agent.md#choose-a-model-for-the-task).

### Freigabepflichtige Schreibvorgänge migrieren

Registrieren Sie Änderungen neben Abfragen in `tools`. Jede Agentenaktion braucht eine Vorschau. Setzen Sie am Agenten die Vertragsversion `version` und übergeben Sie bei jedem Aufruf dauerhaften `storage`. Holen Sie eine ausdrückliche [Nutzerfreigabe](approval.md) ein.

Ersetzen Sie `actions` und `contract_version` durch `tools` und `version`. Nutzen Sie einen gespeicherten Thread statt `operation` und `journal` pro Lauf. Akzeptieren Sie `context`, `revision` (früher `expected_version`) und `action_id` als reine Schlüsselwortargumente. Nutzen Sie `action_id` zum Verhindern doppelter Schreibvorgänge und zur Belegsuche.

[Öffnen Sie den Thread erneut](approval.md#approve-or-reject), um die Änderung zu prüfen oder wiederherzustellen. Wenden Sie eine Entscheidung aus 0.2 nie auf eine Aktion aus 0.3 an.

### Weitere Änderungen

| Früheres Verhalten | Verhalten in 0.3 |
| --- | --- |
| Getrennte HTTP-Handler für Chat und Fortsetzung | [Ein authentifizierter Endpunkt](../examples/http.md) verarbeitet Fragen, Entscheidungen und Wiederherstellung. |
| Separate Authentifizierung oder Speicherung persönlicher Tokens | Verwenden Sie die vom Host geprüfte Identität oder den vorhandenen OAuth-Aussteller ohne eigene Tokenverwaltung. |
| Typisierte Antworten und Anhänge | Übergeben Sie [Dateien und Ausgabeschema](agent.md#attach-images-and-pdfs) pro Runde und begrenzen Sie Uploads in der App. |
| Lange Gespräche | [Threads](agent.md#run-the-agent) speichern einen begrenzten Ausschnitt des letzten Dialogs ohne automatische Zusammenfassung. |
| Automatische Aufteilung der Ergebnisse in Seiten | Liefern Sie im Fachdienst jeweils eine Seite und deklarieren Sie einen Cursor am Tool. |
| Tracing | Nutzen Sie die Fortschrittsereignisse von `agent.stream()` und die gemeldeten Tokenzahlen. Es wird kein Exporter mitgeliefert. |

Siehe [Quellcode von 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0) für ältere Integrationen.
