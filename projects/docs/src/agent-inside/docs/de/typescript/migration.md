---
title: "Migrationsleitfaden (TypeScript)"
sourceRevision: 9cee3ee919ad0afc51f7d108550ca43ef64d92b59bd4ae7758b5d9a4c209b1e5
---

**Wechseln Sie von einer Version mit Prüfung durch ein Modell?** [Entfernen Sie die Konfiguration des Prüfmodells](../reference/typescript-models.md#migrate-from-model-review) und prüfen Sie, wie Ihre App Änderungen bestätigt. Bei drei Modellstufen kann ein separater `router` die Fragen klassifizieren.

Lesen Sie vor SDK-Upgrades oder Änderungen eines Toolvertrags die [gemeinsamen Migrationsschritte](../migration.md#switch-environments-safely) für offene Vorgänge und Speicher. Dieser Leitfaden beschreibt Änderungen an TypeScript-Code und Datenformaten je Ausgangsversion.

Prüfen Sie im App-Verzeichnis die installierte Version.

```sh
npm ls @agent-inside/core @agent-inside/mcp
```

Beginnen Sie in der Tabelle bei Ihrer Version und gehen Sie nach unten. Aktualisieren Sie bei 0.5.0 etwa zuerst das Senden von Entscheidungen und prüfen Sie dann die Änderungen an Speicher und Wiederherstellung für 0.6.x.

| Installierte Version | Wichtigste Änderung | Zu prüfen |
| --- | --- | --- |
| [0.2](#migrate-from-02-to-03) | Toolregistrierung und Freigabe | Alte Freigaben gelten nie für neue Vorschläge |
| [0.3.0](#changes-since-030) | Aktionsidentität | Gespeicherte Vorgänge bleiben nach dem Deployment identifizierbar |
| [0.4.0](#migrate-from-040) | Gespräche fortsetzen und wiederherstellen | Die Thread-ID öffnet das ursprüngliche Gespräch erneut |
| [0.5.0](#migrate-from-050) | Entscheidungen senden und Fehler behandeln | Sie senden die ID des angezeigten Vorschlags |
| [0.6.x](#migrate-from-06x) | Speicher und Verlauf | Alter und neuer Speicher sind getrennt und die Wiederherstellung zeigt die letzte Antwort nur einmal |
| [0.7.x](#migrate-from-07x) | Prüfung von Aktionen und Fortschrittsanzeige in Echtzeit | Freigaben und veraltete Revisionen prüfen, dann das Endergebnis abwarten |

Prüfen Sie die Änderungen für Ihre Version, [aktualisieren Sie die App](#update-your-app) und [prüfen Sie die Migration](#verify-the-migration) mit einer Testbuchung.

## Umstieg von 0.7.x

[Prüfen Sie bei Aktionen neben `actionId` auch die freigegebene Revision](../migration.md#check-approval-separately-from-the-operation-id), [lösen Sie bei veralteter Revision vor dem Schreiben `VersionConflictError` aus](../migration.md#report-a-stale-revision-before-writing) und [verwenden Sie für große IDs Zeichenketten](../migration.md#preserve-numeric-action-inputs).

Benötigen Sie nur das Endergebnis, verwenden Sie weiter `agent.run()`. Das SDK akzeptiert `onProgress` nicht mehr. [Durchlaufen Sie zur Fortschrittsanzeige die Ereignisse von `agent.stream()`](agent.md#track-the-agent-loop) und warten Sie für das Ergebnis derselben Runde auf `streamed.result`.

Lesen Sie bei [HTTP-Ereignisstreams](../reference/http.md#streaming) das Feld `stage` und die optionale `description` aus dem JSON-Objekt jedes `progress`-Ereignisses. Akzeptieren Sie die Phase auch als einfache Zeichenkette, bis alle Server aktualisiert sind. Die neuen Phasen `tool` und `preview` melden die Toolauswahl und die Vorbereitung eines Vorschlags. Clients, die nur endgültige Antworten anzeigen, können `text` und `reset` ignorieren.

Lesen Sie bei der Anzeige des Verlaufs aus `agent.restore()` die Felder `role` und `content` jeder Nachricht direkt aus. Andere Felder können beliebige JSON-Werte enthalten oder fehlen. Erwartet Ihr Code `Record<string, string>[]`, verwenden Sie `history.map(({ role, content }) => ({ role, content }))`. Verwenden Sie für Testdaten `Restored['history'][number]` als Nachrichtentyp.

Modelle ohne Streaming-Unterstützung sollten nur `doGenerate` implementieren. Löst `doStream` eine Ausnahme aus, beendet das SDK die Runde, ohne eine weitere Anfrage zu senden.

`restore()` gibt die letzte abgeschlossene Antwort jetzt auch dann in `output` zurück, wenn Frage und Antwort das Verlaufslimit überschreiten. Beim Speichern einer strukturierten Antwort vermerkt das SDK deren Format im internen Thread-Zustand. Aktualisieren Sie alle Komponenten, die aus diesem Speicher lesen, bevor Sie strukturierte Antworten speichern. Ältere SDKs können solche Threads ablehnen.

## Umstieg von 0.6.x

### Gespräche mit Thread-ID fortsetzen

Entfernen Sie die an `agent.run()` übergebenen Frage-Antwort-Paare. Das SDK liest den Verlauf jetzt ausschließlich aus dem gespeicherten Thread.

- Übergeben Sie zum [Fortsetzen eines Gesprächs](agent.md#run-the-agent) ab der ersten Runde `storage`. Übergeben Sie bei jeder Folgefrage die zurückgegebene `threadId` mit demselben Speicher.
- Übergeben Sie für [vorübergehende Informationen](agent.md#give-the-model-information-from-your-app) wie die am Bildschirm gewählte Gästezahl `ephemeral` in den betreffenden Runden.

Das SDK importiert keine Gespräche anderer Chatdienste. Behalten Sie diese Nachrichten in Ihrer App und starten Sie für den weiteren Austausch einen neuen Thread.

### Alte und neue Snapshots trennen

Das aktuelle SDK liest keine Snapshots aus 0.6.x, auch ohne Zusammenfassung. Erstellen Sie einen alten Vorschlag in der neuen Umgebung erneut, könnte dieselbe Buchung zweimal geändert werden. Prüfen Sie den ursprünglichen Vorgang mit altem SDK und ursprünglichem Speicher.

### Eigenen Speicher aktualisieren

Die [Schnittstelle `ThreadStorage`](../reference/typescript-storage.md#load-and-save) hat jetzt zwei asynchrone Methoden, `load` und `save`. Integrierte Adapter implementieren bereits beide.

| Verhalten in 0.6.1 | Änderungen |
| --- | --- |
| `withLock` | Das SDK ruft diese Methode nicht mehr auf. Behandeln Sie gleichzeitige Änderungen in `save`. |
| `load(key)` lieferte einen vorhandenen Thread als Zeichenkette | `load(id)` liefert einen `Thread` oder `undefined` bei fehlendem Thread. |
| `save(key, data)` ersetzte eine Zeichenkette | `save(id, thread, added)` prüft die Version und schreibt die nächste atomar fest. |
| Das SDK versah Schlüssel standardmäßig mit Präfixen | Eigene Speicher erhalten die unveränderte Thread-ID. Begrenzen Sie den Zugriff im Adapter auf den berechtigten Nutzer und die Ressource. |

In 0.6.0 übergab das SDK die unveränderte ID an denselben zeichenkettenbasierten Adapter.

Erstellen Sie bei Version 0 den Thread nur, wenn er fehlt. Verlangen Sie sonst übereinstimmende Versionen. Schreiben Sie bei Erfolg `version + 1` fest und liefern Sie `true`. Geben Sie `false` nur bei Konflikten zurück. Lösen Sie bei Speicherfehlern eine Ausnahme aus.

### Wiederhergestellte Ergebnisse prüfen

Öffnen Sie die Buchungsseite erneut und prüfen Sie, dass die letzte Antwort nur einmal erscheint. Die wiederhergestellte Antwort kann schon die letzte Nachricht im Verlauf sein.

| Wiederherstellungsweg | Anzeige |
| --- | --- |
| `agent.restore()` | Zeigen Sie das Gespräch aus `history` an. Fehlt ein aktuelles Ergebnis, ist `status` gleich `null`. |
| Methode `restore()` einer Aktion | Ein gültiger Thread ohne aktuellen Vorgang liefert `null`. |
| [HTTP-Wiederherstellung](../reference/http.md#requests) | JSON und SSE enthalten den Verlauf. Prüfen Sie Zugriffsrechte und mögliche Speicherung in Caches und Protokollen. |

[Lange Gespräche](../reference/context.md#long-conversations) können zusätzliche Modellaufrufe zur Verlaufskomprimierung erfordern.

## Umstieg von 0.5.0

### Abgebrochene Runde behandeln

| Oberfläche | Umgang mit einem Abbruch |
| --- | --- |
| TypeScript | [`AgentError`](../reference/errors.md#when-a-turn-stops) abfangen und `reason` und `limitReason` prüfen |
| HTTP JSON | `error` lesen, statt `failed` oder eine leere 500-Antwort zu erwarten |
| SSE | Grund aus dem Ereignis `error` lesen |

Der [HTTP-Statuscode](../reference/http.md#http-status-codes) für `max_steps` und `limit` wechselt von 429 auf 422. Entfernen Sie hier automatische Wiederholungen mit Backoff. Grenzen Sie bei `max_steps` die Frage ein. Prüfen Sie bei `limit` das Feld `limitReason` sowie Eingabegröße oder Tokenbudget.

### Entscheidung mit Aktions-ID senden

Senden Sie ID des angezeigten Vorschlags und Nutzerentscheidung in getrennten Feldern. Zeigen Sie bei einem neuen Vorschlag nach Preisänderung diesen an und holen Sie eine neue Entscheidung für dessen ID ein.

| Entscheidung | Bisheriges Format | Aktuelles Format |
| --- | --- | --- |
| Genehmigen | `{ approve: id }` | `{ actionId: id, action: 'approve' }` |
| Ablehnen | `{ reject: id }` | `{ actionId: id, action: 'reject' }` |

Übergeben Sie bei einem Aufruf von `agent.run()` oder einer Aktionsfunktion `context` und `storage` im selben Objekt. Beschränken Sie den Speicher auf Nutzer und Buchung.

### HTTP-Client und -Server gemeinsam aktualisieren

Aktualisieren Sie beide Seiten des [HTTP-Endpunkts](../examples/http.md) in einem Deployment. Senden Sie `actionId` und `action` im Anfragekörper. Alte Entscheidungen führen zu HTTP 400. MCP-Host-Callbacks liefern weiterhin einen booleschen Wert.

## Umstieg von 0.4.0

### Thread-Methoden durch Agentenaufrufe ersetzen

Ersetzen Sie `agent.thread()` durch [Agentenaufrufe](agent.md#run-the-agent). Entfernen Sie `storage` aus dem Konstruktor und übergeben Sie bei jedem Aufruf einschließlich `handle` einen auf Nutzer und Ressource beschränkten Speicher. Nur ohne registrierte Aktionen dürfen Sie `storage` bei einer einmaligen Abfrage weglassen. Mit Aktionen erfordert jeder Aufruf Speicher, auch Lesezugriffe. Übergeben Sie auch für fortlaufende Gespräche im Arbeitsspeicher den Speicher und behalten Sie die zurückgegebene `threadId`.

| v0.4.0 | Aktuelles SDK |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, { context, storage })` |
| `agent.thread({ id }).run(question)` | `agent.run(question, { threadId: id, context, storage })` |
| `thread.resume({ actionId, approved: true })` | `agent.run({ actionId, action: 'approve', context, storage })` |
| `thread.resume({ actionId, approved: false })` | `agent.run({ actionId, action: 'reject', context, storage })` |
| `thread.restore()` | `agent.restore(id, { context, storage })` |

Aktualisieren Sie bei MCP `@agent-inside/core` und `@agent-inside/mcp` gemeinsam.

- Ersetzen Sie `invoke()` durch einen [direkten Toolaufruf](README.md#1-call-the-tool-directly).
- Nutzen Sie für die zuvor mit `allowed()` gesteuerte Sichtbarkeit das Prädikat aus `enabled`. So bestimmen Sie ohne Toolaufruf, was angezeigt wird.
- Die Methoden `run()`, `handle()` und `restore()` lösen bei unbekannten Eigenschaften Ausnahmen aus. Ersetzen Sie `token_budget` durch `tokenBudget` und `approvalTimeout` durch `approvalTimeoutMs`.

### Gespeicherte IDs und HTTP-Anfragen prüfen

Nutzen Sie SDK-UUIDs für Folgefragen. Eigene Thread-IDs lassen sich nicht übernehmen. Starten Sie ein Gespräch ohne Thread-ID und speichern Sie die Zuordnung der erhaltenen UUID zur App-ID. Rufen Sie Belege für ältere IDs in der alten Umgebung ab.

Behandeln Sie Aktions-IDs als opake Zeichenketten mit derzeit 76 Zeichen. Nutzen Sie Textspalten für Idempotenzschlüssel und Beleg-IDs und prüfen Sie nachgelagerte Längenlimits. Aktualisieren Sie vor Änderungen der Freigabefrist alle Worker, die Threads fortsetzen können. Ältere Laufzeiten können das Dauerfeld ablehnen.

Ersetzen Sie bei [HTTP](../examples/http.md) die drei Entscheidungsfelder durch `actionId` und `action`. Lesen Sie `status` und `output` und verarbeiten Sie SSE-Ereignisse vom Typ `error`. Ersetzen Sie in den Rundenprotokollfiltern `resume` durch `approve` und `reject`.

## App aktualisieren

Prüfen Sie jede Verwendung älterer APIs in Ihrer App.

### Ergebnisse und Fehler behandeln

Ersetzen Sie `finishReason` und `actionStatus` durch [`result.status`](../reference/typescript-agent.md#async-agentrun). Eine Antwort liefert `completed`, ein abgeschlossener Schreibvorgang `executed` und ein abgelehnter Vorschlag `rejected`. Lesen Sie Texte, typisierte Antworten und öffentliche Bestätigungen aus `output`.

Prüfen Sie die Tokenzahlen in den [Rundenprotokollen](../reference/logging.md). Behandeln Sie `outcome_unknown` als Ergebnis und prüfen Sie vor einem erneuten Schreibversuch den ursprünglichen Dienst.

### Aktionen direkt aufrufen

Agenten benötigen jetzt ein Modell. Ersetzen Sie Formularvorschläge mit Aktionsnamen durch einen [direkten Aufruf aus dem Formular](approval.md#request-approval-in-a-form). MCP-Freigabe-Callbacks erhalten das offene Ergebnis und den vertrauenswürdigen Kontext direkt. Übergeben Sie eine auf den Aufrufer beschränkte Speicher-Factory.

Funktionsaufrufe, Formulare und MCP speichern je eine Aktion unter einer stabilen Tool-ID. Übergeben Sie zum [Wiederherstellen eines neuen MCP-Vorschlags über die Aktion](../examples/typescript-mcp.md#recover-a-missed-response) die Serverversion.

### Preisangebote und Freigabe trennen

Ersetzen Sie `previewInChat` durch `preview`. Registrieren Sie für Preisfragen eine Abfrage mit derselben Preisberechnung, die nur öffentliche Felder liefert. Prüfen Sie ihre Zugriffsrechte separat und registrieren Sie sie nur bei Bedarf der Clients für MCP.

Behandeln Sie eine Preisauskunft wie eine gewöhnliche Abfrage. Zeigen Sie eine Änderung erst als gespeichert an, wenn der Dienst einen Beleg zurückgibt.

Prüfen Sie die autorisierten Toolnamen gespeicherter Threads. Registrieren Sie die Abfrage als `preview_<name>` mit denselben Rechten, um die Liste beizubehalten. Behalten Sie bei unveränderter Bedeutung der Aktion Tool-ID und Vertragsversion bei.

### Offene Vorschläge auslesen

Prüfen Sie `result.status === 'pending'` bei der ersten Anfrage und bei geänderten Bedingungen. Der Abschlussgrund `interrupted`, `result.interrupt` und `result.preview` entfallen. Lesen Sie `toolId`, `summary`, `changes`, `warnings` und `expiresAt` direkt aus dem Ergebnis und [zeigen Sie den Vorschlag zur Entscheidung an](approval.md#request-approval-in-chat).

Aktualisieren Sie [JSON- und SSE-Clients](../reference/http.md#pending-approval) sowie Protokollfilter für `pending`. HTTP verwendet camelCase-Felder auf oberster Ebene.

### Fehler in der App behandeln

Entfernen Sie `reconcile` aus Tooldefinitionen und Protokollfiltern. Fangen Sie Ausnahmen bei Abfragen, Vorschauen, Freigabeprüfungen und Schreibzugriffen im Code ab, der die Aktion oder `agent.run()` aufruft. Speichern Sie Thread-ID und `actionId` vor der Freigabe.

Verwenden Sie bei kompatiblen Snapshots die ursprüngliche Toolregistrierung für Chatbelege. Enthält der Speicher nur eine Schreibreservierung, liefert `restore()` ohne Dienstabfrage `outcome_unknown`. [Prüfen Sie den ursprünglichen Vorgang](../reference/errors.md#when-the-outcome-is-unknown) vor einem weiteren Vorschlag. Das SDK wiederholt den Schreibvorgang nicht.

### Direkte Vorschauen migrieren

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie eingeschränkten `storage` an Funktion oder Agent. Nur vertrauenswürdiger Hostcode darf `preview: false` setzen, wenn die App die sofortige Ausführung erlaubt. Ein sofortiger Funktionsaufruf liefert das geprüfte fachliche Ergebnis ohne Thread-Speicherung.

Verwerfen Sie ausstehende Hashwerte. [Rufen Sie die Funktion auf](approval.md#test-what-happens-when-the-price-changes), um einen neuen Vorschlag anzuzeigen. Senden Sie die angezeigte `actionId` über denselben Kanal. Fragen Sie bei geänderten Bedingungen erneut.

## Änderungen seit 0.3.0

### Aktionen über Deployments hinweg identifizieren

Geben Sie jeder Aktion mit `preview` eine stabile `id`, etwa `id: 'booking.update'`. Bei Abfragen ist sie optional. IDs müssen innerhalb des Agenten oder MCP-Servers eindeutig sein. Behalten Sie bisherige Toolnamen bei.

Fehlt bei einem gespeicherten Vorschlag oder reservierten Schreibvorgang die ursprüngliche Tool-ID, löst das aktuelle SDK eine Ausnahme aus und protokolliert bei konfiguriertem Logger `thread_conflict`.

### Eingabevalidierung prüfen

Prüfen Sie Schematransformationen für Agenten- und MCP-Aktionen. Liefern Sie einfache JSON-Daten auch bei früherer Rückgabe von Klasseninstanzen.

## Umstieg von 0.2 auf 0.3

Dieser Abschnitt beginnt mit den Änderungen aus 0.3 und führt Code aus 0.2 zum aktuellen SDK. Die [Liste weiterer Änderungen](#other-changes) beschreibt das Verhalten beim Erscheinen von 0.3.

### Anwendung aktualisieren

Aktualisieren Sie das [Kern-SDK](README.md) und alle verwendeten [MCP- und Authentifizierungspakete](../examples/typescript-mcp.md) gemeinsam. Das veröffentlichte SDK enthält die Rust-Laufzeit.

Entfernen Sie `kind: ToolKind.Read` aus Abfragen und geben Sie `outputSchema` für öffentliche Ergebnisse an. Lassen Sie TypeScript die Toolzuordnung ableiten, um Aktionsargumente und Speicherbedarf zu prüfen. Binden Sie in NestJS den [HTTP-Handler](../examples/http.md) in eine vorhandene authentifizierte Route ein.

Setzen Sie für MCP `enabled` explizit und prüfen Sie Rechte im Fachdienst erneut. Nehmen Sie vor dem Ausstellerwechsel den alten Token-Endpunkt außer Betrieb und widerrufen Sie ungenutzte Freigaben und Tokens. Holen Sie für die neue Ressource eine neue Autorisierung ein.

### Modellrouting migrieren

Version 0.3 entfernte das automatische Routing. Übergeben Sie im aktuellen SDK [drei Modelle](agent.md#route-questions-by-difficulty) an `model`, um jede Frage weiterzuleiten.
Geben Sie `router` an, um ein separates Modell für die Klassifizierung auszuwählen.

### Chat-Completions-Endpunkt beibehalten

Verwenden Sie URL, API-Schlüssel und Modell-ID weiter. Aktualisieren Sie vor Gesprächsbeginn die Verbindungseinstellungen.

Ersetzen Sie `openAICompatible` aus `@agent-inside/core/provider`. Importieren Sie `createOpenAI` aus `@ai-sdk/openai` und übergeben Sie `createOpenAI({ baseURL, apiKey }).chat(id)` als [Modell](agent.md#choose-a-model-for-the-task).

### Freigabepflichtige Schreibvorgänge migrieren

Registrieren Sie Änderungen neben Abfragen in `tools`. Jede Agentenaktion braucht eine Vorschau. Setzen Sie am Agenten die Vertragsversion `version` und übergeben Sie bei jedem Aufruf dauerhaften `storage`. Holen Sie eine ausdrückliche [Nutzerfreigabe](approval.md) ein.

Entfernen Sie `kind: ToolKind.Action` und `approval`. Verwenden Sie bei `result.status === 'pending'` den Wert `result.actionId` für die Entscheidung. Ersetzen Sie bei Ausführung `idempotencyKey` durch `actionId` und beim Commit `expectedVersion` durch `revision`.

[Öffnen Sie den Thread erneut](approval.md#recover-when-no-response-arrives-after-approval), um die Änderung zu prüfen oder wiederherzustellen. Wenden Sie eine Entscheidung aus 0.2 nie auf eine Aktion aus 0.3 an.

### Weitere Änderungen

| Früheres Verhalten | Verhalten in 0.3 |
| --- | --- |
| Getrennte HTTP-Handler für Chat und Fortsetzung | [Ein authentifizierter Endpunkt](../examples/http.md) verarbeitet Fragen, Entscheidungen und Wiederherstellung. |
| Separate Authentifizierung oder Speicherung persönlicher Tokens | Verwenden Sie die vom Host geprüfte Identität oder den vorhandenen OAuth-Aussteller ohne eigene Tokenverwaltung. |
| Typisierte Antworten und Anhänge | Übergeben Sie [Dateien und Ausgabeschema](agent.md#attach-images-and-pdfs) pro Runde und begrenzen Sie Uploads in der App. |
| Lange Gespräche | [Threads](storage.md#choose-a-storage-format) speichern einen begrenzten Ausschnitt des letzten Dialogs ohne automatische Zusammenfassung. |
| Automatische Aufteilung der Ergebnisse in Seiten | Liefern Sie im Fachdienst jeweils eine Seite und deklarieren Sie einen Cursor am Tool. |
| Eigenes Tracing-Paket | Nutzen Sie Fortschrittsereignisse und gemeldete Tokenzahlen. Es wird kein Exporter mitgeliefert. |
| Framework- und Bereitstellungsbeispiele | Siehe [Serverless NestJS](../../examples/typescript/serverless-nestjs/) und ausführbare Dienst-, HTTP-, SQL- und MCP-Beispiele in den [Tests](../../test) und im [Playground](../../playground). |

Siehe [Quellcode von 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0) für ältere Integrationen.

## Migration prüfen

Testen Sie vor der Produktionsumstellung Folgendes mit einer Testbuchung.

1. [Prüfen Sie die Verfügbarkeit](tools.md#1-test-without-a-model). Erwarten Sie für vier 19:00 und 20:00, für sechs nur 20:00.
2. [Öffnen Sie das Gespräch erneut](agent.md#retrieve-a-conversation). Derselbe Nutzer sollte Frage und Antwort in Reihenfolge sehen. Ein anderer Nutzer darf keinen Zugriff haben.
3. [Ändern Sie den Preis vor der Freigabe](approval.md#ask-again-when-the-price-changes). Die Freigabe für 200 $ muss die Buchung unverändert lassen. Die Freigabe für 220 $ muss sie genau einmal aktualisieren.
4. [Simulieren Sie eine verlorene Antwort nach dem Commit](approval.md#recover-when-no-response-arrives-after-approval). Prüfen Sie das ursprüngliche Ergebnis ohne erneutes Senden der Änderung.
