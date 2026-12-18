---
title: "Agent API"
sourceRevision: c6eacd96d1993a28faf814b1bd86f1a0e89b4380966a3e76c6f849caed935f97
---

Ein lauffähiges Beispiel finden Sie unter [Erstes Gespräch](README.md#ask-about-a-table). Hier erfahren Sie, wie Sie Tools registrieren, eine Gesprächsrunde ausführen und das Ergebnis auslesen.

## Einmalig registrieren

Importieren Sie `createAgent` aus `@agent-inside/core` für direkte Verbindungen, einschließlich [Chat Completions](providers/chat-completions.md), benutzerdefinierte Transporte und Workers AI. Die Wurzel exportiert auch die Typen `AgentOptions`, `AuthenticatedAgentOptions` und `Provider`. Für ein einzelnes [AI SDK-Modell](providers/README.md#ai-sdk) behalten Sie die Wurzelfabrik und übergeben Sie `model: aiSdk(languageModel)`. Für gehostete Tools oder gestuftes Routing, Übergeben Sie `model: aiSdk(provider, models)`. Presets beinhalten Standard-Tiers.

Für ein Gespräch ohne `request` oder `replies` verwenden Sie `type InventoryAgent = AgentOf<typeof options>` aus `@agent-inside/core` für die Abhängigkeitsinjektion. Verwenden Sie `satisfies`, um Konfigurationsliterale zu überprüfen, ohne Toolnamen oder Ausführungsflags zu erweitern. Für benutzerdefinierte Anfragen und kontrollierte Antworten, schließen Sie den Typ direkt mit `typeof agent` oder `ReturnType<typeof buildAgent>` auf Ihrer eigenen Fabrik. Geben Sie für einen benutzerdefinierten Antwortformatierer den Ergebnistyp an `createAgent<Reply>` an.

`AgentInput` akzeptiert Text oder [bestellte Inhaltsteile](client-input.md). Jeder Aufruf beginnt einen Run. Ein thread binds läuft zu einem besitzer und gespräch. Ein `RunResult` meldet das Ergebnis eines Laufs.

Ein Run ist ein Aufruf, einschließlich eines einmaligen Aufrufs oder einer delegierten Operation. Eine Gesprächsrunde ist die Frage und Antwort, die zusammen in der Konversationsgeschichte gespeichert sind. `StreamedRun` zeigt `RunEvent`-Werte. Lesen Sie das letzte `event.result` oder warten Sie auf `stream.result`. Serverseitige `AgentEvent`-Beobachter erhalten nur Status und Buchhaltung. Der Bildschirmhandler erhält einen separaten `RequestContext` mit Berechtigungen und Diensten, die auf die aktuelle HTTP-Anfrage abgestimmt sind.

Deklarieren Sie Dienste, bei denen ein Tool sie verwendet. Zum Beispiel annotieren seinen Handler als `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)`. Der Agent leitet die erforderlichen Kontext- und Toolnamen aus der Registry ab. Bestehen Sie die Dienste zur Ausführungszeit oder liefern Sie sie durch Autorisierung. Siehe [Typgenehmigungsbeispiel](invocation.mts).

Beide Methoden akzeptieren auch ein authentifiziertes [Anfrage abrufen](http.md) als erstes Argument. Für ein [Typisierte Bildschirmanforderung](screen.md) liefern `request: { schema, prepare }` zu `createAgent`. Es besitzt Validierung, Vorbereitung und Antwortzustellung. Gewöhnliche Textagenten können `turn.toResponse()` direkt zurückgeben. Ein abgeschlossenes [Strukturiertes Ergebnis](invocation.md#get-a-typed-result) erfordert einen Serializer.

### Modellprüfung

Behalten Sie den Standard für die vollständige Überprüfung. Um Modellaufrufe auf schreibintensive Workloads zu reduzieren, legen Sie `review` fest, wenn Sie einen direkten, AI SDK oder strukturierten Agent erstellen.

```ts
const agent = createAgent({ model, tools, review: 'writes' });
```

| Modus | Was der Prüfer überprüft |
| --- | --- |
| `all` (Standard) | Lookups, Operationen, Antworten und Gesprächszusammenfassungen |
| `writes` | Sonstige Vorgänge als bekannte Nachschlagewerke oder eingebaute Antworten sowie Zusammenfassungen von Gesprächen |
| `off` | Nichts, einschließlich konversationszusammenfassungen |

Durch das Überspringen der Überprüfung können ungenaue Antworten Benutzer erreichen. Eine ausgefüllte Antwort allein kann nicht feststellen, dass eine Buchung erfolgreich war. Verwenden Sie dafür den Ausführungsprotokoll der App. Klassifizierung, Einschränkungen, Autorisierung, erforderliche menschliche Genehmigung, Schemavalidierung und Budgetlimits gelten immer noch in jedem Modus.

## Agenten erstellen

Beginnen Sie mit `createAgent({ model, tools })` für ein [Direktanschluss](providers/README.md). Ordnet jeden Operationsnamen einem [Tool](conversations.md#actions-and-existing-tools) zu. Fügen Sie `storage` hinzu, um Gespräche fortzusetzen. Erstellen Sie den Agenten einmal und binden Sie den aktuellen Aufrufer bei jedem Durchlauf.

| Methode | Renditen | Wann man es benutzt |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | Starten Sie einen Chat oder geben Sie eine gespeicherte ID an |
| `agent.runStreamed(message, options?)` | `StreamedRun` | Beobachten Sie den Live-Fortschritt und warten Sie auf das Endergebnis |
| `agent.startThread({ scope }?)` | `Thread` | Halten Sie einen Griff mit einem neuen `id` |
| `agent.resumeThread(id, { scope }?)` | `Thread` | Binden Sie eine gespeicherte ID und überprüfen Sie den Besitz beim nächsten Lauf |
| `thread.run(message, options?)` | `Promise<RunResult>` | Weiter mit dem Besitzer und der ID des Handles |
| `thread.runStreamed(message, options?)` | `StreamedRun` | Weiter mit den Fortschrittsveranstaltungen |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | Mit Interrupts aktiviert. [Genehmigen oder ablehnen einer gespeicherten Aktion](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | Mit Checkpoints aktiviert. [Wiederherstellen einer gespeicherten Ausführung](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | Mit Checkpoints aktiviert. Verwerfen Sie einen berechtigten Lese-Checkpoint. |

Wenn Sie `storage.conversations` konfigurieren oder ein [Handwerkzeugkatalog](tools.md#share-a-catalog-across-requests) verwenden, geben Sie ein vom Server abgeleitetes `scope` an, wenn Sie einen Thread starten oder fortsetzen, oder bei jedem direkten Agentenlauf. Authentifizierte Agenten leiten den Besitzer stattdessen von `principal` ab. Eine thread-id wählt eine konversation aus. Ein Scope identifiziert, wer es verwenden darf.

Eine Fabrik, die einen breiten `AgentOptions` weiterleitet, kann Kontrollpunkte ermöglichen. Seine Aufrufer müssen einen umfang angeben und textwechsel verwenden. Verwenden Sie `satisfies AgentOptions`, um die genauen Fähigkeiten einer konkreten Konfiguration beizubehalten.

## Authentifizierte Agenten

Wenn ein Tool Berechtigungen deklariert, konfigurieren Sie den Agent mit [auth](../../sdk/typescript/auth/README.md). Wenn `createAuth` einen Berechtigungskatalog erhält, lehnen sowohl Agent als auch MCP unbekannte Werkzeugberechtigungen bei der Registrierung ab. Jeder Benutzer kann weiterhin eine Teilmenge des Katalogs erhalten. Übergeben Sie bei jedem Agentenlauf einen vertrauenswürdigen Principal oder binden Sie ihn einmal mit `agent.startThread({ principal })`. Die Police bietet die aktuellen Dienstleistungen, den Umfang und die Berechtigungen auf jeder Runde. Aufrufer können sie nicht überschreiben.

Für Dependency Injection validieren Sie extrahierte Einstellungen mit `satisfies`. Bewahren Sie die abgeleiteten Tool-Schlüssel und Diensttypen auf.

```ts
import { createAgent, type AuthenticatedAgentOptions, type AuthenticatedRunOptions } from '@agent-inside/core';
import type { Principal } from '@agent-inside/auth';

const options = { model, tools, auth } satisfies AuthenticatedAgentOptions<typeof tools, Principal>;
const agent = createAgent(options);
const request = { principal, threadId } satisfies AuthenticatedRunOptions<Principal>;
const turn = await agent.run(message, request);
```

Ein separater MCP-Dienst kann `AuthenticatedMcpServerOptions<typeof tools>` von `@agent-inside/mcp` verwenden. Seine Auth muss die Inhaberberechtigungen überprüfen. Eine In-App-Sitzungsrichtlinie allein kann das nicht.

## Ausführungsoptionen

Die folgenden Optionen beschreiben einen Agenten ohne Auth Policy. Für einen authentifizierten Agenten geben Sie `principal` plus optional `threadId`, `budget`, `limits`, `output` und `signal` an. Ein gebundener authentifizierter Thread besitzt bereits seine Identität. Verwenden Sie `ephemeral: { screen: 'inventory' }` für bis zu 16 KiB JSON-Daten zum Laufen, Streamen, Wiederherstellen oder Fortsetzen. Nur die Generation und ihre Überprüfung erhalten diese Daten. Liefern Sie es bei jedem Aufruf. Es wird niemals direkt in der Geschichte, Zusammenfassungen, Checkpoints oder Ereignissen gespeichert. Ein Modell kann es in eine gespeicherte Antwort oder ein Tool-Argument kopieren. Bewahre Geheimnisse im privaten `context`.

Authentifizierter Lebenslauf und Wiederherstellung akzeptieren `ephemeral`, `signal`, `limits` und, mit Checkpoints, `budget`. Übergeben Sie das ursprüngliche Budgetkonto. Read Recovery Meter neue Modellaufrufe.

Senden Sie eine nicht leere Zeichenfolge. Die Laufzeit stellt die Geschichte wieder her. TypeScript leitet die Toolnamen und den erforderlichen Servicekontext aus den registrierten Tools ab. Ein Thread-Handle akzeptiert nur seinen Besitzerumfang. Lieferberechtigungen, Dienste und Stornierungen bei jedem Lauf. Diese an den Konstruktor weiterzugeben oder ein Budget auf den Thread-Handle zu setzen, bevor ein Modell oder Tool aufgerufen wird.

| Option | Ausfall | Bedeutung |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | Neue UUID | Nur Agent. Speichern Sie die ID der abgeschlossenen Gesprächsrunde pro Chat. |
| `scope` | Optional für lokalen, nicht dauerhaften chat. | Erforderlich für konfigurierte Konversationsspeicher, manuelle Kataloge und eine dauerhafte Ausführung ohne Auth. Verwenden Sie vertrauenswürdige IDs wie `[tenantId, userId]`. |
| `context` | Keine Dienstleistungen | Privates objekt wurde an werkzeughandler übergeben. Erforderlich für Tools, die mit einem erforderlichen Kontext typisiert wurden. |
| `allowedTools` | Alle Tools | Explizite Liste der registrierten Namen. Übergeben Sie `[]`, um jedes App-Tool zu verweigern. Explizites `undefined` ist ungültig. |
| `budget` | Startbudget, sonst kein Kontolimit | Geben Sie beim Start oder pro Lauf eine Token-Zulage an. Verwenden Sie `{ limitTokens, usedTokens, accountId }`, um ein Guthaben zu teilen. |
| `limits` | Anlaufobergrenzen | [Schmale Schritte, Token, Retries, Output oder Timeout](invocation.md) für diesen Aufruf. |
| `output` | Text | Liefern Sie ein Standardschema mit einem JSON Schema Eingangswandler für einen [typisiertes Ergebnis](invocation.md#get-a-typed-result). |
| `signal` | Keine Löschung | Übergeben Sie einen `AbortSignal` von der Anforderung oder einen Abbruchcontroller. |

Der [Haushaltsmittel](usage.md) kann auch `maxTurnTokens`, einen transaktionalen `store`, [`holdTtlMs`](usage.md#abandoned-reservations) oder `monthlyTokens` anstelle von `limitTokens` angeben. Ohne Konto-ID folgt eine pro-Run-Zulage dem Eigentümerumfang. Eine Startzulage deckt den gesamten Agenten ab. Das Ändern einer Konversations-ID setzt niemals ein Konto zurück.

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

Jedes Ereignis trägt eine Versuchs-ID (`runId`), eine Root-Ausführungs-ID (`rootRunId`), einen einbasierenden `sequence` und einen Unix-Zeitstempel in Millisekunden (`timestamp`). Verwenden Sie die Sequenz für die Bestellung innerhalb eines Versuchs. Der stream behält diese zahlen bei, so dass eine lücke ein server-ereignis bedeuten kann. Eine Erholung beginnt einen neuen Versuch. Verwenden Sie `usage.recorded.entry.runId`, um Ladungen über Versuche des gleichen Checkpoint-Laufs zu gruppieren. Deduplizieren durch `entry.id`. Die Buchhaltung verwendet das interne Ledger, auch wenn der Beobachter versagt oder niemand den Stream liest.

Ungültige Nachrichten und fehlerhafte Thread-IDs geben einen Fehler RunResult vor der Ausführung zurück. In diesem Fall liefert der Iterator nur `run.completed` und der Serverbeobachter erhält keine Ereignisse. Eine wohlgeformte unbekannte ID geht in die Ausführung für die Speichersuche ein und sendet beide Lebenszyklusereignisse aus. Keiner der beiden Fälle ruft ein Modell auf.

Die Ausführung beginnt sofort. Der Verbrauch von `events` ist optional. Ein gültiger Lauf sendet `run.started`, Progress und schließlich `run.completed` mit dem gleichen RunResult wie `result`. Überprüfen Sie den Endgrund auch nach Fertigstellung. Wenn die Ausführung abgelehnt wird, melden sowohl der Iterator als auch das Ergebnis den Fehler. Übergeben Sie ein Signal zum Abbrechen. Niemals das vollständige finale Ereignis an den Browser weiterleiten, da es Serverdiagnosen enthält.

## Eine Ausführung beobachten

Übergeben Sie `onEvent(event)` zu `createAgent` mit `replies.onEvent` für benutzerdefinierte Antwortpläne. Importieren Sie die Readonly diskriminierte Vereinigung `AgentEvent` aus dem gleichen Einstiegspunkt. Jeder akzeptierte Lauf hat einen zufälligen `runId`. Concurrent Runs auf einem Shared Agent können ineinandergreifen. Verwenden Sie das Paar `(runId, stepId)`, um den Fortschritt mit `turn.trace` zu korrelieren. IDs sind diagnostische, niemals Anmeldeinformationen.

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
| `createAgent({ model, tools, request })` | Portable Tools von `prepare` | `allow` läuft nach Validierung und vor der Vorbereitung |
| `createAgent({ model, tools, replies })` | Benannt liest für Text, Terminal-Tools für typisierte Antworten | Token-Zulage oder Reservierung bei `maxOutputTokens` |

SDK-Adapter akzeptieren Tools, die mit dem Root `tool` Builder erstellt wurden. Für einen strukturierten Endpunkt authentifizieren und autorisieren Sie die Anforderung, bevor Sie [`assistant.handle(request)`](http.md#return-an-http-response) aufrufen.

## TypeScript einrichten

Der Root-Eintrag läuft direkt Anbieter mit Core allein. Importieren Sie `aiSdk` aus `@agent-inside/core/ai-sdk`, um ein SDK-Modell zu verpacken. Fügen Sie das passende `@types/node` in die Entwicklungsabhängigkeiten für Knoten-HTTP- und Puffertypen ein. Das erste Gespräch wird mit TypeScript 5.9, `strict` und `NodeNext` überprüft.

Da `exactOptionalPropertyTypes` ebenfalls aktiviert ist, meldet AI SDK 6.0.220 generische Tooltypfehler in seiner Deklarationsdatei. Wenn Ihr Projekt dies zulässt, überspringt `skipLibCheck` die Deklarationsüberprüfungen, während die Typprüfungen Ihrer Anwendung beibehalten werden. Der direkte `/structured`-Eintrag vermeidet die AI SDK-Abhängigkeit und wird mit genauen optionalen Eigenschaften und vollständigen Deklarationsüberprüfungen getestet.

Das [Quellkarte](../../sdk/typescript/core/src/README.md) verknüpft die öffentlichen APIs mit Routing-, Ausführungs-, Kontext- und Provider-Modulen.

Um den lokalen Build in einer separaten Anwendung, [Packen Sie den Core Workspace](../../CONTRIBUTING.md#try-the-package-in-another-project), auszuprobieren.

## Umfang der öffentlichen API

Beginnen Sie mit `@agent-inside/core` für Agenten, Tools, Berechtigungen, HTTP-Request-Parsing und Fehler. Verwenden Sie `/client` für Browseranforderungen, `/provider` zum Verbinden eines Modells und `/testing` zum Überprüfen von Anwendungsspeichern.

| Aufgabe | Einfuhr aus |
| --- | --- |
| Binden Sie eine Toolmap, leiten Sie eine Vorschau ab oder lesen Sie Guard | `/tools` |
| Rückgabe typisierter Anwendungsdaten | [`/structured`](structured.md) |
| Transkripte speichern oder Checkpoints validieren | [`/context`, `/context/schema`](context.md) |
| Überprüfen Sie einen verifizierten Berechtigungs-Snapshot mit `scopeGrant` | `@agent-inside/core` |
| Verbinden Sie ein bestimmtes SDK-Modell | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## Kompatibilität vor Version 1.0

Das [Kontextleitfaden](context.md) listet die öffentlichen Transkript-, Antwort- und Speicherhelfer auf. Andere Exporte von `/context` und `/context/schema` sind experimentell. Interne Dateien sind vom Paketexport ausgeschlossen. Detaillierte Routing-Entscheidungen in `turn.trace` und das monatliche Ledger-Layout sind experimentell. Verwenden Sie `onEvent` für Lifecycle-Benachrichtigungen. Das versionierte Thread-Format hat einen separaten [Lagerhaltungsvertrag](execution.md).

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
