---
title: "Agent · TypeScript"
sourceRevision: 1f3b7c528042069d7a0abe9ccad2c741f157e1506cdb8204f205faa31d1a7946
---

Ein Agent verwendet ein Modell, um Fragen zu beantworten und Tools aufzurufen. Dieses Beispiel nutzt ein [konfiguriertes Modell](models.md) und die [Funktion tables Ihrer App](README.md#read).

## run

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four?')
if (result.finishReason === 'completed') console.log(result.text)
```

Mit reinen Lesetools erstellt `run` selbst mit Speicher keinen Thread. Übergeben Sie autorisierte Frage-Antwort-Paare als `prior`, um den App-Verlauf zu nutzen.

Geben Sie für einen Agenten mit Aktionen Speicher und Vertragsversion an. Jeder Aufruf von `agent.run` startet einen Thread, selbst bei einer Frage. Eine abgeschlossene Runde allein bestätigt keinen Schreibzugriff. Prüfen Sie `result.actionStatus`.

## thread

```ts
const thread = agent.thread()
await thread.run('A table for four?')
await thread.run('How about six?')
```

Ein Thread hält den Verlauf standardmäßig im Arbeitsspeicher. Mit konfiguriertem Speicher öffnen Sie ihn über `agent.thread({ id })` erneut. Begrenzen Sie den Speicher auf den authentifizierten Eigentümer und die Ressource und erstellen Sie den Kontext bei jeder Anfrage neu. Mit [gemeinsamem Speicher](../../examples/typescript/serverless-nestjs/README.md#continue-on-another-instance) kann eine andere Instanz an einem gespeicherten Stand fortsetzen. Laufende Modellaufrufe lassen sich nicht mittendrin fortsetzen.

## Freigabe und Wiederherstellung

Übergeben Sie bei einer Aktion die Entscheidung zum angezeigten Angebot an `await thread.resume({ actionId, approved })`. Geht die Antwort verloren, verwenden Sie vor einem erneuten Versuch `await thread.restore()`. Ein [Agent ohne Modell](drafts.md#draft-a-change-in-an-existing-form) kann eine benannte Aktion vorschlagen und ihren Thread per ID erneut öffnen.

## handle

`return agent.handle(request, { context })` verarbeitet eine Fetch-Anfrage. [HTTP](../guides/http.md) verwendet eine einzige authentifizierte POST-Route für Chat, Freigabe und Wiederherstellung.

[TypeScript-Referenz](../api/@agent-inside.core.md#createagent) · [Gesprächsgrenzen](../../BUILD.md#paging-and-conversation-limits)
