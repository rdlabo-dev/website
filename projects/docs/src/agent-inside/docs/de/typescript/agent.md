---
title: "Agent · TypeScript"
sourceRevision: 021fc13b80b83b558003188936b3b63b5cda0cdaaa88c811b9ab1b514c1e16f5
---

Ein Agent ermöglicht einem Modell, Ihre Tools aufzurufen. Hier entnimmt das Modell die Gästezahl der Frage und `tables` liefert die verfügbaren Zeiten.

## createAgent()

Setzen Sie `OPENAI_API_KEY` auf dem Server. Die Ausführung dieses Beispiels sendet kostenpflichtige Anfragen.

```sh
npm install @agent-inside/core @ai-sdk/openai zod
```

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent, tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four tonight?')
if (result.status === 'completed') console.log(result.output)
```

Die Antwort sollte 19:00 und 20:00 enthalten.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `model` | [Chatmodell](models.md) | Ja | — | Antwort erzeugen oder Aufrufe vorschlagen. |
| `tools` | Zuordnung benannter Tools | Nein | Leer | Nur benötigte Vorgänge registrieren. |
| `reviewer` | [Prüfer](models.md#choose-a-separate-reviewer) | Nein | Prüfer des Modells oder Modell | Vorgeschlagene Aufrufe prüfen. |
| `version` | string | Bei Aktionen | Keine | Gespeicherten Vertrag identifizieren. |
| `logger` | [Logger](../guides/context.md#observing-calls) | Nein | Keine | Diagnosen protokollieren. |

<a id="async-run"></a>

## async agent.run()

Übergeben Sie eine Frage und bei Bedarf ein Optionsobjekt. [Kontext und Verlauf](../guides/context.md) zeigt, was das Modell sieht.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `question` | string | Runde mit Frage | — | Nutzernachricht. |
| `context` | Von der App festgelegt | Bei Bedarf der Tools | Keine | Aktuelle Rechte und Dienste übergeben. |
| `storage` | [Thread-Speicher](approval.md#thread-storage) | Aktionen oder gespeicherte Threads | Keine | Runden für den aktuellen Aufrufer speichern. |
| `threadId` | UUID als Zeichenkette | Folgefrage | Neuer Thread mit Speicher | Gespeichertes Gespräch fortsetzen. |
| `prior` | Zeichenkettenpaare | Nein | Leer | Fragen und Antworten für die erste Runde vorgeben. |
| `instructions` | string | Nein | Keine | Vertrauenswürdige App-Vorgaben für diese Runde. |
| `ephemeral` | JSON-Objekt | Nein | Keine | Für das Modell sichtbare Fakten dieser Runde. |
| `files` | [Anhänge](inputs.md#files) | Nein | Leer | Dateien der Reihe nach senden. |
| `output` | Objektschema | Nein | Text | Eine [typisierte Antwort](inputs.md#output) anfordern. |
| `onProgress` | Callback | Nein | Keine | `generate`, `review` oder `read` empfangen. |
| `tokenBudget` | Ganzzahl | Nein | Kein eigenes Budget | Tokens für Generierung und Prüfung begrenzen. |
| `preview` | Boolescher Wert | Nein | `true` | Menschliche Freigabe verlangen. Nur der Host darf dies ändern. |
| `approvalTimeoutMs` | Ganzzahl | Nein | 900000 | Positive Gültigkeitsdauer pro Angebot in Millisekunden. |
| `signal` | AbortSignal | Nein | Keine | Abbruch anfordern. |

### Entscheidungen

Lassen Sie die Frage weg. Übergeben Sie nur diese Felder, denselben eingeschränkten `storage`, aktuellen `context` und optional `signal`. Siehe [Freigabe und Wiederherstellung](#approval-and-recovery).

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `actionId` | string | Ja | — | ID des angezeigten Angebots verwenden. |
| `action` | string | Ja | — | Nach der Auswahl `approve` oder `reject` senden. |

### Ergebnis

Bestimmen Sie anhand von `result.status` den nächsten Schritt der App.

| Status | Vorgehen |
| --- | --- |
| `completed` | Lesen Sie die Textantwort oder typisierte Antwort aus `result.output`. |
| `pending` | Zeigen Sie das Angebot und bitten Sie auch bei geänderten Bedingungen um eine Entscheidung. |
| `executed` | Zeigen Sie die öffentliche Bestätigung aus `output` und laden Sie den Datensatz neu. |
| `rejected` | Die Person hat abgelehnt. Lassen Sie den Datensatz unverändert. |
| `not_executed` | Der Dienst bestätigt, dass nichts geschrieben wurde. Aktualisieren Sie die Daten vor einem Änderungsvorschlag. |
| `outcome_unknown` | [Prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie es erneut versuchen. |

| Eigenschaft | Typ | Wann verfügbar |
| --- | --- | --- |
| `status` | string | Immer. Siehe die sechs Statuswerte oben. |
| `threadId` | string | Wenn eine Thread-ID zum Speichern zurückgegeben wird. |
| `output` | Text oder typisierte Antwort | `completed` liefert die Antwort. `executed`, `rejected` und `not_executed` liefern den Belegtext. |
| `actionId` | string | Offenes Angebot oder Beleg. |
| `toolId` | string | Nur bei offenem Angebot. Kennzeichnet die Aktionsdefinition. |
| `summary` | string | Nur bei offenem Angebot. |
| `changes` | Objekt | Nur bei offenem Angebot. |
| `warnings` | Liste von Zeichenketten | Optional bei offenem Angebot. |
| `expiresAt` | Ganzzahl | Nur bei offenem Angebot. Unix-Zeit in Millisekunden. |

Fangen Sie `AgentError` aus `@agent-inside/core` ab und prüfen Sie `reason` und `limitReason`. Anwendungsausnahmen werden separat weitergereicht. [Wählen Sie einen Wiederherstellungsschritt](../guides/recovery.md#stopped-turns), bevor Sie einen Schreibvorgang wiederholen.

<a id="thread"></a>

## Folgefragen

Übergeben Sie `storage` zum Speichern des Gesprächs einschließlich reiner Leserunden. Lassen Sie `threadId` zu Beginn weg. Übergeben Sie bei Folgefragen die in `threadId` zurückgegebene UUID. Beschränken Sie den Speicher bei jedem Aufruf auf den authentifizierten Nutzer und die Ressource. Ein gemeinsamer Agent ist nur sicher, wenn Tools und Kontext diese Grenzen ebenfalls einhalten.

```ts
const first = await agent.run('Which times are available for four tonight?', { storage })
if (first.threadId) {
  const next = await agent.run('What about six?', { threadId: first.threadId, storage })
  console.log(next.output)
}
```

Lassen Sie `storage` bei einer einzelnen Leserunde weg. Verwaltet die App bereits den Verlauf, übergeben Sie Frage-Antwort-Paare als `prior`. Diese gelten nur für die erste Runde. Mit Speicher sichert das SDK die neue Frage und Antwort, ohne die übergebenen Paare in den Thread zu kopieren. Eine Folgefrage mit `threadId` liest den eigenen Verlauf und akzeptiert kein `prior`.

## Freigabe und Wiederherstellung

Wenn Sie Tools zur Laufzeit zusammenstellen und das Register Aktionen enthalten kann, setzen Sie `version` und übergeben Sie eingeschränkten Speicher. Derselbe Agent kann Entscheidungen annehmen und Angebote wiederherstellen. Ein Worker ohne Aktionen lehnt beides vor dem Öffnen des Speichers ab.

Verwenden Sie den [mit Ihrer Buchungsaktion konfigurierten Agenten](approval.md#request-approval-from-chat). Die App liefert den `context` des authentifizierten Gastes und den eingeschränkten `storage`.

```ts
const initial = await agent.run('Change my booking to four.', { context, storage })
```

Steht `initial.status` auf `pending`, benötigt die App eine Entscheidung. Zeigen Sie Ziel, Änderungen, Warnungen und Ablaufzeit an und speichern Sie Thread- und Aktions-ID zur Wiederherstellung. Warten Sie, bis der Gast **Genehmigen** oder **Ablehnen** wählt. Beim Schließen des Dialogs bleibt das Angebot offen.

[Senden Sie nach der Auswahl die Entscheidung](approval.md#confirm-or-decline) mit erneuertem Zugriff auf dieselbe Buchung. Verwenden Sie `agent.run({ actionId, action, context, storage })`. Bei geänderten Bedingungen zeigen Sie das neue Angebot und warten auf eine neue Entscheidung. Nur `executed` bestätigt den Schreibvorgang.

Verwenden Sie `agent.run(question, { threadId, context, storage })` für Folgefragen und `agent.restore(threadId, { context, storage })` zur Wiederherstellung.

Die Wiederherstellung benötigt nur Thread-ID, `context` und `storage`. Sie liefert das aktuelle Angebot, den Beleg, ein unbekanntes Ergebnis oder bei fehlendem Vorgang `null`.

Bei ungewissem Ergebnis [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

Verwenden Sie einen [HTTP-Endpunkt](../guides/http.md) für Chat, Freigabe und Wiederherstellung. Entscheidungen und Wiederherstellung erfolgen ohne Modellaufrufe.

`return agent.handle(request, { context, storage })` nimmt einen Fetch-`request` entgegen und liefert eine `Promise<Response>`.

Die Hostoptionen sind `context`, `storage`, `instructions`, `ephemeral`, `tokenBudget`, `preview` und `approvalTimeoutMs` mit [denselben Standardwerten wie bei einer Frage](#async-run).

[TypeScript-Referenz](../reference/@agent-inside.core.md#createagent) · [Kontext und Verlauf](../guides/context.md) · [Dateien und typisierte Antworten](inputs.md)
