---
title: "Agent API"
sourceRevision: e46eb16730b685b51cae8e71a15206bce69f959956adf68c6a3089ef5f6910a7
---

Das [erste Gespräch](README.md#ask-about-a-table) ist ein ausführbares Beispiel. Signaturen und Parameter finden Sie in der [Core-Referenz](reference/core/@agent-inside.core.md), alle öffentlichen Importe im [API-Index](reference.md). Hier erfahren Sie, wie Sie Tools registrieren, eine Runde ausführen und ihr Ergebnis lesen.

## Einmalig registrieren

Importieren Sie `createAgent` aus `@agent-inside/core` für direkte Verbindungen wie [Chat Completions](providers/chat-completions.md), eigene Transporte und Workers AI. Das Stammmodul exportiert auch die Typen `AgentOptions` und `Provider`. Für ein einzelnes [AI SDK-Modell](providers/README.md#ai-sdk) behalten Sie die Factory des Stammmoduls und übergeben `model: aiSdk(languageModel)`. Für gehostete Tools oder mehrstufiges Routing übergeben Sie `model: aiSdk(provider, models)`. Voreinstellungen enthalten Standardstufen.

Verwenden Sie `type InventoryAgent = AgentOf<typeof options>` aus `@agent-inside/core` für Dependency Injection. Prüfen Sie Konfigurationsliterale mit `satisfies`, ohne die Typen der Toolnamen oder Ausführungsflags zu erweitern.

`AgentInput` akzeptiert Text oder [bestellte Inhaltsteile](client-input.md). Jeder Aufruf beginnt einen Run. Ein thread binds läuft zu einem besitzer und gespräch. Ein `RunResult` meldet das Ergebnis eines Laufs.

Ein Durchlauf ist ein Aufruf. Eine Runde umfasst Frage und Antwort, die gemeinsam im Verlauf gespeichert werden. `StreamedRun` liefert `RunEvent`-Werte. Lesen Sie das abschließende `event.result` oder warten Sie auf `stream.result`. Serverseitige `AgentEvent`-Beobachter erhalten nur Status und Abrechnung. Für eine Ansicht übergeben Sie private Dienste im zweiten Argument von `handle`.

Deklarieren Sie Dienste dort, wo ein Tool sie verwendet. Annotieren Sie etwa seinen Handler mit `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)`. Der Agent leitet Kontext und Toolnamen aus dem Register ab. Übergeben Sie die Dienste zur Laufzeit. Siehe [typisiertes Freigabebeispiel](invocation.mts).

Beide Methoden akzeptieren als erstes Argument auch einen authentifizierten [Fetch Request](http.md). Validieren Sie [eigene Anfragekörper](screen.md) in der App. Normale Textagenten können `turn.toResponse()` direkt zurückgeben. Ein abgeschlossenes [strukturiertes Ergebnis](invocation.md#get-a-typed-result) benötigt einen Serialisierer.

### Modellprüfung

Core prüft vorgeschlagene Vorgänge, Antworten und Gesprächszusammenfassungen. Bestätigen Sie Buchungen anhand des Ausführungsprotokolls Ihrer App. Autorisierung, erforderliche menschliche Freigabe, Schemavalidierung und Budgetgrenzen gelten unabhängig voneinander.

## Agenten erstellen

Beginnen Sie für eine [direkte Verbindung](providers/README.md) mit `createAgent({ model, tools })`. Ordnen Sie jedem Vorgangsnamen ein [Tool](conversations.md#actions-and-existing-tools) zu. Erstellen Sie den Agenten einmal und binden Sie bei jedem Durchlauf den aktuellen Aufrufer.

| Methode | Renditen | Wann man es benutzt |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | Starten Sie einen Chat oder geben Sie eine gespeicherte ID an |
| `agent.runStreamed(message, options?)` | `StreamedRun` | Beobachten Sie den Live-Fortschritt und warten Sie auf das Endergebnis |
| `agent.startThread({ scope }?)` | `Thread` | Halten Sie einen Griff mit einem neuen `id` |
| `agent.resumeThread(id, { scope }?)` | `Thread` | Binden Sie eine gespeicherte ID und überprüfen Sie den Besitz beim nächsten Lauf |
| `thread.run(message, options?)` | `Promise<RunResult>` | Weiter mit dem Besitzer und der ID des Handles |
| `thread.runStreamed(message, options?)` | `StreamedRun` | Weiter mit den Fortschrittsveranstaltungen |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | Mit einer versionierten portablen Aktion. [Gespeicherte Aktion freigeben oder ablehnen](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | Mit Checkpoints aktiviert. [Wiederherstellen einer gespeicherten Ausführung](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | Mit Checkpoints aktiviert. Verwerfen Sie einen berechtigten Lese-Checkpoint. |

Wenn Sie `storage.conversations` konfigurieren, übergeben Sie beim Starten oder Fortsetzen eines Threads oder bei jedem direkten Agentenaufruf einen serverseitig ermittelten Wert `scope`. Die Thread-ID wählt ein Gespräch aus. Der Geltungsbereich bestimmt, wer es verwenden darf.

Mit `satisfies AgentOptions` behalten Sie die Toolnamen bei. Binden Sie mit `agent.threads({ conversations })` dauerhaften Verlauf an. Verwenden Sie das zurückgegebene Handle für jede Anfrage, die diesen Speicher benötigt.

## Authentifizierte Agenten

Ihre App authentifiziert den Aufrufer. Stellen Sie serverseitig [vertrauenswürdigen Kontext und Geltungsbereich](http.md#per-user-tool-permissions) bereit. Jedes Tool entscheidet mit seinem Prädikat `enabled` über die Verfügbarkeit.

Ein separater MCP-Dienst kann `AuthenticatedMcpServerOptions<typeof tools>` von `@agent-inside/mcp` verwenden. Seine Auth muss die Inhaberberechtigungen überprüfen. Eine In-App-Sitzungsrichtlinie allein kann das nicht.

## Ausführungsoptionen

Übergeben Sie mit `ephemeral: { screen: 'inventory' }` bis zu 16 KiB JSON-Daten bei Ausführung, Streaming, Wiederherstellung oder Fortsetzung. Nur Generierung und Prüfung erhalten diese Daten. Übergeben Sie sie bei jedem Aufruf erneut. Sie werden nie direkt in Verlauf, Zusammenfassungen, Prüfpunkten oder Ereignissen gespeichert. Ein Modell kann sie in eine gespeicherte Antwort oder ein Tool-Argument kopieren. Bewahren Sie Geheimnisse im privaten `context` auf.

Verwenden Sie bei Fortsetzung einer Freigabe oder Wiederherstellung eines Prüfpunkts dasselbe Budgetkonto. Bei der Wiederherstellung von Lesezugriffen werden neue Modellaufrufe erfasst.

Senden Sie eine einzige nicht leere Zeichenfolge. Die Laufzeit stellt den Verlauf wieder her. TypeScript leitet Toolnamen und erforderlichen Dienstkontext aus den registrierten Tools ab. Ein Thread-Handle akzeptiert nur seinen Eigentümerbereich. Übergeben Sie Zugriffsangaben, Dienste und Abbruchsignal bei jedem Durchlauf. Übergabe an den Konstruktor oder ein Budget am Thread-Handle löst vor jedem Modell- oder Tool-Aufruf einen Fehler aus.

| Option | Ausfall | Bedeutung |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | Neue UUID | Nur Agent. Speichern Sie die ID der abgeschlossenen Gesprächsrunde pro Chat. |
| `scope` | Optional für lokalen Chat ohne Persistenz | Pflicht bei konfiguriertem Gesprächsspeicher und dauerhafter Ausführung. Verwenden Sie vertrauenswürdige IDs wie `[tenantId, userId]`. |
| `context` | Keine Dienste | Privates Objekt oder Funktion, die den aktuellen Kontext oder null liefert. Pflicht für Tools mit erforderlichem Kontexttyp. |
| `budget` | Keines | Tokenkontingent pro Durchlauf angeben. Mit `{ limitTokens, usedTokens, accountId }` ein Guthaben teilen. |
| `limits` | Laufzeitvorgaben | [Schritte, Token, Wiederholungen, Ausgabe oder Zeitlimit](invocation.md) für diesen Aufruf einschränken. |
| `output` | Text | Liefern Sie ein Standardschema mit einem JSON Schema Eingangswandler für einen [typisiertes Ergebnis](invocation.md#get-a-typed-result). |
| `instructions` | Keine | Vertrauenswürdige Anweisungen für diesen Aufruf. |
| `onEvent` | Keine | Ereignisse dieses Aufrufs beobachten. |
| `signal` | Keine Löschung | Übergeben Sie einen `AbortSignal` von der Anforderung oder einen Abbruchcontroller. |

Das [Budget](usage.md) kann auch `maxTurnTokens`, ein transaktionales `store`, [`holdTtlMs`](usage.md#abandoned-reservations) oder `monthlyTokens` statt `limitTokens` angeben. Ohne Konto-ID richtet sich das Durchlaufkontingent nach dem Eigentümerbereich. Verwenden Sie dasselbe nicht leere `accountId` für ein gemeinsames Guthaben. Eine geänderte Gesprächs-ID setzt nie ein Konto zurück.

Verbreiten Sie niemals Benutzer JSON in Run-Optionen. Ableiten von Berechtigungen auf dem Server und Erzwingen des Zugriffs innerhalb jedes Tools. Siehe [Berechtigungsänderungen](http.md#per-user-tool-permissions).

### Ohne Gesprächsverlauf ausführen

```ts
const result = await agent.run('Summarize current stock', { threadId: null });
```

Lassen Sie `threadId` aus, um einen Chat zu starten. Übergeben Sie eine vorhandene ID, um sie fortzusetzen. Übergeben Sie `null` für eine Anfrage ohne Thread. Der Agent überspringt Gesprächssperren, liest und schreibt. Es gelten weiterhin die gleichen Berechtigungen, Eigentümeranforderungen, Limits und Nutzungsabrechnungen. Das Ergebnis hat `threadId: null` und die Antwort lässt `X-Thread-Id` aus. Unterbrechungen und Ausführungs-Checkpoints erfordern einen Thread. Ein gespeicherter Thread-Handle behält immer seine eigene Identität.

## RunResult

Verwenden Sie `turn.finishReason`, um `RunResult` einzugrenzen. Beim Erfolg lesen Sie die Antwort aus `turn.text`. Für anwendungsspezifische Terminalobjekte siehe [Strukturierte Antworten](structured.md).

| Feld | Vertrag |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| `text` | Akzeptierte Antwort oder englische Fehlermeldung |
| `runId` | Serverseitige Ausführungs-ID. Verwenden Sie es für [Checkpoint-Wiederherstellung](execution.md). |
| `output` | Validiertes Ergebnis nur auf einem abgeschlossenen [typisierter Lauf](invocation.md#get-a-typed-result) |
| `threadId` | ID versucht durch diesen Lauf. Eine fehlgeschlagene erste Gesprächsrunde erzeugt keine gespeicherte Konversation. |
| `usage` | `totalTokens` und USD `cost` dieses Laufs (jeweils unabhängig nullierbar) plus pro Inferenz `calls` |
| `budget` | Optionale Nachzahlung `limitTokens`, `usedTokens` und `remainingTokens` |
| `trace` | Serverseitige Routing-Entscheidungen, Aufrufe, Reviews und Tool-Aktivität |
| `errorCode` | Maschinenlesbarer Code auf einer fehlgeschlagenen Gesprächsrunde. [Übersetzen Sie es in Ihrer App](http.md#translate-assistant-errors). |
| `toResponse()` | Fetch Response mit dem [Kundenfelder](http.md#share-one-agent) oder einem HTTP-Fehler |

Lesen Sie `turn.usage.inputTokens` und `turn.usage.outputTokens` unabhängig voneinander. Eine fehlende Zählung bei jedem Aufruf macht diese Seite des gesamten `null`. Prüfen Sie den `usageStatus` jedes Aufrufs, bevor Sie die gemeldeten Summen als vollständige Abrechnung verwenden.

## Abschluss und Wiederherstellung

| FinishReason | Wert | Was zu tun |
| -------------- | ----------------- | ----------------------------------------------------------------------------- |
| Abgeschlossen | `completed` | Zeigen Sie die Antwort an und behalten Sie die ID |
| Unterbrochen | `interrupted` | Zeigen Sie `turn.interrupt.summary`, behalten Sie die Thread-ID und sammeln Sie eine explizite Entscheidung. |
| MaxSteps | `max_steps` | Bitten Sie um Klärung oder Überprüfung des Stufenlimits |
| Budgetüberschreitungen | `budget_exceeded` | Überprüfen Sie die verbleibenden Mittel vor einem weiteren Versuch |
| Annulliert | `cancelled` | Stoppen Sie die Anzeige von Fortschritten und berücksichtigen Sie die bereits geleistete Arbeit |
| Fehler | `error` | Prüfen Sie `errorCode`, z.B. `thread_not_found`, `unavailable` oder `internal_error` |

Abgeschlossene und unterbrochene Läufe bestehen ihren Zustand fort. Verwenden Sie Idempotenzschlüssel für Writes und [Versöhnen unsicherer Ergebnisse](confirmation.md#reconcile-an-uncertain-write). Eine abgelehnte Reservierung hat möglicherweise kein Gleichgewicht. Ein Abwicklungsfehler behält die beobachtete Nutzung bei, kann aber keinen Saldo bestätigen. Versöhnen Sie es mit Ihrem Shop.

Ungültige Konfiguration, fehlerhafte IDs, unbekannte Toolnamen und fehlerhafte Reservierungszuschüsse können ausgelöst werden. Behandeln Sie diese Integrationsfehler separat von einem fehlgeschlagenen RunResult. Eine gut ausgebildete ID unter dem falschen Umfang gibt `thread_not_found` zurück. Versuchen Sie diese Anfrage niemals unter einer nicht erfassten ID erneut.

## Streaming

Geben Sie die eingehende POST direkt an Ihren Agenten weiter, nachdem Sie den Aufrufer authentifiziert und die Anforderungsgröße begrenzt haben. Wählen Sie, wie Ihre Route reagiert.

```ts
// JSON
return (await agent.run(request)).toResponse();
```

```ts
// Server-Send-Events
return agent.runStreamed(request).toResponse();
```

Zeigen Sie auf dem Client den Fortschritt, während der Agent arbeitet. Die endgültige Antwort kommt nach den konfigurierten Überprüfungen. Der stream enthält keinen textentwurf oder token deltas.

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/api/chat' });
const result = await client.send(message, { onProgress: setProgress });
```

Siehe [HTTP](http.md) für Autorisierung, Session Storage und Migration. Für strukturierte Ausgabe übergeben Sie die gleiche explizite `serialize`-Funktion an `toResponse({ serialize })` wie für eine abgeschlossene Runde.

### Serverseitige Ereignisse beobachten

Verwenden Sie `events` für die benutzerdefinierte Lieferung oder [Lenkung und Aufhebung](execution.md). Wählen Sie einen Verbraucher pro Lauf, entweder `events` oder `toResponse()`. Beide lassen `result` verfügbar, ohne eine zweite Ausführung zu starten.

```js
const { events, result } = agent.runStreamed(message, options);
for await (const event of events) {
  if (event.type === 'stage.started') console.log(event.stage);
}
const turn = await result;
```

Jedes Ereignis enthält eine Versuchs-ID (`runId`), eine bei eins beginnende `sequence` und einen Unix-Zeitstempel in Millisekunden (`timestamp`). Sortieren Sie innerhalb eines Versuchs nach der Sequenz. Der Stream behält diese Nummern bei. Lücken können auf rein serverseitige Ereignisse hinweisen. Eine Wiederherstellung startet einen neuen Versuch. Gruppieren Sie mit `usage.recorded.entry.runId` die Kosten aller Versuche desselben Durchlaufs mit Prüfpunkt. Entfernen Sie Duplikate anhand von `entry.id`. Die Abrechnung verwendet das interne Hauptbuch auch bei ausgefallenem Beobachter oder ungelesenem Stream.

Ungültige Nachrichten und fehlerhafte Thread-IDs geben einen Fehler RunResult vor der Ausführung zurück. In diesem Fall liefert der Iterator nur `run.completed` und der Serverbeobachter erhält keine Ereignisse. Eine wohlgeformte unbekannte ID geht in die Ausführung für die Speichersuche ein und sendet beide Lebenszyklusereignisse aus. Keiner der beiden Fälle ruft ein Modell auf.

Die Ausführung beginnt sofort. Der Verbrauch von `events` ist optional. Ein gültiger Lauf sendet `run.started`, Progress und schließlich `run.completed` mit dem gleichen RunResult wie `result`. Überprüfen Sie den Endgrund auch nach Fertigstellung. Wenn die Ausführung abgelehnt wird, melden sowohl der Iterator als auch das Ergebnis den Fehler. Übergeben Sie ein Signal zum Abbrechen. Niemals das vollständige finale Ereignis an den Browser weiterleiten, da es Serverdiagnosen enthält.

## Eine Ausführung beobachten

Übergeben Sie `onEvent(event)` an `run`, `runStreamed` oder `handle`. Importieren Sie den schreibgeschützten diskriminierten Union-Typ `AgentEvent` vom selben Einstiegspunkt. Jeder akzeptierte Durchlauf erhält ein zufälliges `runId`. Gleichzeitige Durchläufe desselben Agenten können sich überlagern. Ordnen Sie mit dem Paar `(runId, stepId)` den Fortschritt `turn.trace` zu. IDs dienen nur zur Diagnose, nie als Anmeldedaten.

| Veranstaltung | Bedeutung |
| --- | --- |
| `run.started` | Der Run ging in die Ausführung. HTTP-Parsing- und Konfigurationsprüfungen liegen außerhalb des Laufs. |
| `route.selected` | Minimaler Schwierigkeitsgrad und ausgewählte Modellebene. |
| `stage.started` / `stage.completed` | Ein Klassifikations-, Erzeugungs-, Überprüfungs- oder Verdichtungsversuch. Die Fertigstellung umfasst den Status, die gemeldeten Token und das Modell, wenn bekannt. |
| `review.completed` | Der Überprüfungsschritt verknüpft sein Urteil mit einer Generation oder Zusammenfassung über `targetStepId`. Eine abgelehnte Generation kostet immer noch Token. |
| `tool.started` / `tool.completed` | Lokaler Versand nach Validierung und Überprüfung. Enthält integrierte Antwort-Tools. Die Fertigstellung unterscheidet zwischen abgeschlossen, vorgeschlagen, bestätigung_erforderlich, abgelehnt, fehlgeschlagen und abgesagt. |
| `usage.recorded` | Nur Server. Ein unveränderlicher Nutzungseintrag pro versuchtem Modellaufruf oder Tool-Aufruf. |
| `run.completed` | Ein endgültiger Status nach der Abrechnung und jede Geschichte schreiben, einschließlich Ausfälle und Stornierung. Enthält totalTokens und einen stabilen Fehlercode, wenn verfügbar. |

`startedAt` ist die Unix-Zeit in Millisekunden. `durationMs` misst verstrichene Zeit. Verschachtelte Arbeit kann auf ein umschließendes Tool mit `parentStepId` verweisen. Verwenden Sie `tool.completed.status`, um eine lokale Aktion zu überprüfen. Siehe [Bestätigung und Wiederaufnahme](confirmation.md).

Der Beobachter erhält nur Metadaten. Halten Sie Modell- und Tool-Namen frei von persönlichen Informationen. Argumente, prompter Text, Ausgaben, Thread-IDs, Umfangs- und Ausnahmedetails bleiben von Beobachterereignissen fern. Die Fortschrittsereignisse passen zu `runStreamed()`. Der vertrauenswürdige Stream trägt zusätzlich eine Thread-ID beim Start und ein RunResult beim Erfolg oder einem behobenen Fehler. HTTP SSE behält sein eigenes Übertragungsformat bei. Empfangende Header bedeuten keine Fertigstellung.

Callbacks laufen synchron in Event-Reihenfolge. Zurückgegebene Versprechen werden nicht erwartet. Misserfolge sind isoliert. Verwenden Sie einen schnellen Callback und arrangieren Sie bei Bedarf eine dauerhafte Auditprotokollierung innerhalb der Geschäftstransaktion. Die Autorisierung bleibt in der Politik und dem Tool. Verwenden Sie `turn.usage` für die Buchhaltung. Eine fehlgeschlagene Phase ohne gemeldete Nutzung kann null beobachtete Token haben.

### Eine Gesprächsrunde auf dem Server protokollieren

`summarizeRun(turn, imageUsage)` aus `@agent-inside/core` gibt `completedTools` (eindeutige Namen in der Reihenfolge der Spuren), `model` (die letzte Generation oder null), `inputTokens` und `outputTokens` zurück. Optionale zusätzliche Aufrufe bieten beide an. Übergeben Sie Null für eine unbekannte Zählung und undefiniert für einen übersprungenen Aufruf. Eine unbekannte Zählung macht nur diese Summe null. Dieser Bericht ändert niemals `turn.usage`, Kosten oder Budgetabrechnung. Behalten Sie die Toolnamen serverseitig.

## Schnittstelle auswählen

| Eingangsstelle | Werkzeugregistrierung | Zulassung |
| ------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `createAgent` | Verwenden Sie den Root `tool` Builder mit jedem Modelladapter. | `budget: { limitTokens }` oder ein [Anbieterspezifische Reservierung](providers/README.md) |
| [`run(request)` und `runStreamed(request)`](http.md) | JSON oder SSE bedienen | Authentifizierung und Begrenzung der Anforderungsgröße zuerst |
| [`run(message, { output })`](structured.md) | Dieselben Tools für typisierte Antworten verwenden | Eigene Anfragen in der App validieren |

## TypeScript einrichten

Der Root-Eintrag läuft direkt Anbieter mit Core allein. Importieren Sie `aiSdk` aus `@agent-inside/core/ai-sdk`, um ein SDK-Modell zu verpacken. Fügen Sie das passende `@types/node` in die Entwicklungsabhängigkeiten für Knoten-HTTP- und Puffertypen ein. Das erste Gespräch wird mit TypeScript 5.9, `strict` und `NodeNext` überprüft.

Da `exactOptionalPropertyTypes` ebenfalls aktiviert ist, meldet AI SDK 6.0.220 generische Tooltypfehler in seiner Deklarationsdatei. Wenn Ihr Projekt dies zulässt, überspringt `skipLibCheck` die Deklarationsüberprüfungen, während die Typprüfungen Ihrer Anwendung beibehalten werden. Der direkte `/structured`-Eintrag vermeidet die AI SDK-Abhängigkeit und wird mit genauen optionalen Eigenschaften und vollständigen Deklarationsüberprüfungen getestet.

Das [Quellkarte](../../sdk/typescript/core/src/README.md) verknüpft die öffentlichen APIs mit Routing-, Ausführungs-, Kontext- und Provider-Modulen.

Um den lokalen Build in einer separaten Anwendung, [Packen Sie den Core Workspace](../../CONTRIBUTING.md#try-the-package-in-another-project), auszuprobieren.

## Umfang der öffentlichen API

Beginnen Sie mit `@agent-inside/core` für Agenten, Tools, Berechtigungen, HTTP-Request-Parsing und Fehler. Verwenden Sie `/client` für Browseranforderungen, `/provider` zum Verbinden eines Modells und `/testing` zum Überprüfen von Anwendungsspeichern.

| Aufgabe | Einfuhr aus |
| --- | --- |
| Tool-Zuordnung binden oder Vorschau ableiten | `/tools` |
| Rückgabe typisierter Anwendungsdaten | [`/structured`](structured.md) |
| Transkripte speichern oder Checkpoints validieren | [`/context`, `/context/schema`](context.md) |
| Überprüfen Sie einen verifizierten Berechtigungs-Snapshot mit `scopeGrant` | `@agent-inside/core` |
| Verbinden Sie ein bestimmtes SDK-Modell | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## Kompatibilität vor Version 1.0

Der [Kontextleitfaden](context.md) führt öffentliche Hilfsfunktionen für Transkripte, Antworten und Speicherung auf. `screenStep` und `memorySchemas` in `/context/schema` sind experimentell. Interne Dateien sind von Paketexporten ausgeschlossen. Detaillierte Routingentscheidungen in `turn.trace` und die Struktur des monatlichen Hauptbuchs sind experimentell. Verwenden Sie `onEvent` für Lebenszyklusmeldungen. Für das versionierte Thread-Format gilt ein eigener [Speichervertrag](execution.md).

Der [API-Bericht](../../test/api/) listet den Status jedes Einstiegspunkts auf.

## Passende Pakete auswählen

Beginnen Sie mit `@agent-inside/core`. Installieren Sie alle Erweiterungen in der gleichen Version wie Core.

| Integration | Hinzufügen zu Core | Zusätzliche Abhängigkeiten |
| --- | --- | --- |
| MCP über HTTP | [`@agent-inside/mcp`](mcp.md) | `zod@^4.5.4` |
| Persönliche Token oder OAuth | [`@agent-inside/auth`](../../sdk/typescript/auth/) | `@cloudflare/workers-oauth-provider@^1.4.2` für Workers OAuth |
| OpenTelemetry | [`@agent-inside/otel`](../../sdk/typescript/otel/) | `@opentelemetry/api@^1.10.0` |

Für eine direkte Chat Completions-Verbindung genügt Core allein. Überprüfen Sie die Importe, die Sie für zusätzliche Abhängigkeiten verwenden.

| Core Import | Installieren Sie neben Core |
| --- | --- |
| Wurzel, `/client`, `/provider`, `/testing`, `/context`, `/structured` | Nichts |
| `/tools`, `/context/schema`, `/cloudflare` | `zod@^4.5.4` |
| `/ai-sdk`, `/vercel` | `ai@^6.0.191` und `zod@^4.5.4` |
| `/openrouter` | AI SDK 6, Zod 4 und [OpenRouter Peers](providers/openrouter.md) |

Tool-Schemata in der Root-API verwenden Standardschema und Standard JSON Schema. Installieren Sie Zod 4, wenn Ihre Tools Zod verwenden.
