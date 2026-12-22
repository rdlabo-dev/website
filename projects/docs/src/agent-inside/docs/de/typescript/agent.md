---
title: "Agent · TypeScript"
sourceRevision: a038f392327cee1c906ab9d78a65e2ce5d35f3a4a686b0c8873745621d9d7401
---

Ein Agent ermöglicht einem Modell, Ihre Tools aufzurufen. Hier entnimmt das Modell die Gästezahl der Frage und `tables` liefert die verfügbaren Zeiten.

## createAgent()

Setzen Sie `OPENAI_API_KEY` auf dem Server. Die Ausführung dieses Beispiels sendet kostenpflichtige Anfragen.

```sh
npm install @agent-inside/core@0.3.0 @ai-sdk/openai@4 zod@^4.5.4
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
if (result.finishReason === 'completed') console.log(result.text)
```

Speichern Sie das Beispiel als `chat.mjs` und führen Sie `node chat.mjs` mit Node.js 24 aus. Die Antwort sollte 19:00 und 20:00 enthalten.

| Option | Wann verwenden? |
| --- | --- |
| `model` | Modell mit Tool-Aufrufen verwenden. Bei Formularvorschlägen und Wiederherstellung weglassen. |
| `tools` | Ein Objekt mit benannten Tools. Stellen Sie nur die Vorgänge bereit, die dieser Agent benötigt. |
| `reviewer` | Standardmäßig prüft das Chatmodell die Aufrufe. [Anderes Modell wählen](models.md#choose-a-separate-reviewer). |
| `storage` | Gespräche über Anfragen hinweg erneut öffnen. Aktionen erfordern dauerhaften Speicher. |
| `version` | Gespeicherten Vertrag kennzeichnen. Für Aktionen erforderlich. |

<a id="async-run"></a>

## async agent.run()

Führen Sie eine Runde aus. Prüfen Sie vor Nutzung der Antwort `result.finishReason`.

| Wert | Vorgehen |
| --- | --- |
| `completed` | `text` oder das typisierte `output` lesen. Bei Schreibzugriffen `result.actionStatus` prüfen. |
| `interrupted` | Vorschau zeigen und Entscheidung abwarten. |
| `outcome_unknown` oder `thread_conflict` | Vor erneutem Versuch gespeicherten Stand prüfen. |
| `limit`, `max_steps` oder `error` | Abbruch behandeln, ohne vom Erfolg der Aufgabe auszugehen. |

Auch eine abgelehnte Aktion kann eine Runde erfolgreich beenden. Nur wenn `actionStatus` gleich `completed` ist, steht fest, dass der Schreibvorgang abgeschlossen wurde.

<a id="thread"></a>

## agent.thread()

`agent.thread()` startet ein Gespräch. Ein Agent ohne Modell kann nur ein gespeichertes Gespräch erneut öffnen.

### async thread.run()

Nutzen Sie für Rückfragen denselben Thread.

```ts
const thread = agent.thread()
await thread.run('Which times are available for four tonight?')
const followUp = await thread.run('What about six?')
```

Die erste Antwort sollte 19:00 und 20:00 enthalten. Für sechs passt nur 20:00.

### Wann wird ein Thread gespeichert?

| Aufruf | Lebensdauer |
| --- | --- |
| `agent.run` mit reinen Lesevorgängen | Kein Thread, auch bei konfiguriertem Speicher. Übergeben Sie Frage-Antwort-Paare als `prior` für den App-Verlauf. Wird `prior` an `thread.run` übergeben, lautet das Ergebnis `thread_conflict`. |
| `thread.run` | Standardmäßig im Arbeitsspeicher. Speicher konfigurieren, um das Gespräch später erneut zu öffnen. |
| `agent.run` mit verfügbaren Aktionen | Bei jedem Aufruf ein neuer Thread, auch bei Fragen. |

Öffnen Sie den Thread erneut mit `agent.thread({ id })`. Beschränken Sie den Speicherzugriff auf den authentifizierten Eigentümer und die Ressource. Stellen Sie für jede Anfrage die autorisierten Tools und den Kontext neu zusammen. Ein unterbrochener Modellaufruf lässt sich nicht an der Abbruchstelle fortsetzen.

## Freigabe und Wiederherstellung

Nur Threads mit [Aktionen](approval.md#define-an-action) unterstützen diese Methoden. Hier bezeichnet `context` die autorisierte Buchung.

### async thread.resume()

Übermitteln Sie die Entscheidung des Nutzers mit der Aktions-ID des angezeigten Angebots.

```ts
const result = await thread.resume({ actionId, approved }, { context })
```

### async thread.restore()

Geht eine Antwort verloren, prüfen Sie den letzten gespeicherten Stand, bevor Sie die Änderung erneut versuchen.

```ts
const result = await thread.restore({ context })
```

Bei ungewissem Ergebnis [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`return agent.handle(request, { context })` verarbeitet eine Fetch-Anfrage. Nutzen Sie einen gemeinsamen [HTTP-Endpunkt](../guides/http.md) für Chat, Freigabe und Wiederherstellung. Ohne Modell kann der Endpunkt gespeicherte Aktionen fortsetzen oder wiederherstellen. Fragen führen zu `thread_conflict` (HTTP 409 bei JSON).

[TypeScript-Referenz](../reference/@agent-inside.core.md#createagent) · [Kontext und Verlauf](../guides/context.md) · [Dateien und typisierte Antworten](inputs.md)
