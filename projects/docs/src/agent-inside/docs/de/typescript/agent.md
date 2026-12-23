---
title: "Agent · TypeScript"
sourceRevision: ce339656d442783dde84ace43efa13cc62dac92999500fae147570ae92fd47bc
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

Speichern Sie das Beispiel als `chat.mjs` und führen Sie `node chat.mjs` mit Node.js 24 aus. Die Antwort sollte 19:00 und 20:00 enthalten.

| Option | Wann verwenden? |
| --- | --- |
| `model` | Für den Chat erforderlich. Formulare rufen die Aktion direkt auf. |
| `tools` | Ein Objekt mit benannten Tools. Stellen Sie nur die Vorgänge bereit, die dieser Agent benötigt. |
| `reviewer` | Standardmäßig prüft das Chatmodell die Aufrufe. [Anderes Modell wählen](models.md#choose-a-separate-reviewer). |
| `version` | Gespeicherten Vertrag kennzeichnen. Für Aktionen erforderlich. |

<a id="async-run"></a>

## async agent.run()

Bestimmen Sie anhand von `result.status` den nächsten Schritt der App.

| Status | Vorgehen |
| --- | --- |
| `completed` | Lesen Sie die Textantwort oder typisierte Antwort aus `result.output`. |
| `pending` | Zeigen Sie das Angebot und bitten Sie auch bei geänderten Bedingungen um eine Entscheidung. |
| `executed` | Zeigen Sie die öffentliche Bestätigung aus `output` und laden Sie den Datensatz neu. |
| `rejected` | Die Person hat abgelehnt. Lassen Sie den Datensatz unverändert. |
| `not_executed` | Der Dienst bestätigt, dass nichts geschrieben wurde. Aktualisieren Sie die Daten vor einem Änderungsvorschlag. |
| `outcome_unknown` | [Prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie es erneut versuchen. |

Sichern Sie fehleranfällige Aufrufe mit `try/catch` ab. Ein Thread-Konflikt, ein erschöpftes Budget, das Erreichen des Schrittlimits oder eine ungültige Endantwort löst einen regulären `Error` aus. Details stehen im [Durchgangsprotokoll](../guides/context.md#observing-calls). Anwendungsausnahmen werden weitergereicht. Stellen Sie nach Antwortverlust vor einem weiteren Schreibversuch den Thread wieder her.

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

Übergeben Sie für [Aktionen](approval.md#define-an-action) bei jeder Anfrage autorisierten Kontext und Speicher. Zeigen Sie die vollständige Vorschau und senden Sie dann die ausdrückliche Entscheidung mit der angezeigten ID. Lesen Sie bei Antwortverlust den letzten gespeicherten Zustand mit `agent.restore`.

```ts
const result = await agent.run(message, { context, storage })
if (result.status === 'pending') {
  const approved = await confirmInApp(result)
  const decision = approved ? { approve: result.actionId } : { reject: result.actionId }
  return agent.run({ ...decision, context, storage })
}
```

Verwenden Sie `agent.run(question, { threadId, context, storage })` für Folgefragen und `agent.restore(threadId, { context, storage })` zur Wiederherstellung.

Bei ungewissem Ergebnis [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context, storage })` verarbeitet eine Fetch-Anfrage. Verwenden Sie einen [HTTP-Endpunkt](../guides/http.md) für Chat, Freigabe und Wiederherstellung. Entscheidungen und Wiederherstellung erfolgen ohne Modellaufrufe.

[TypeScript-Referenz](../reference/@agent-inside.core.md#createagent) · [Kontext und Verlauf](../guides/context.md) · [Dateien und typisierte Antworten](inputs.md)
