---
title: "Agent · Python"
sourceRevision: 684559322b49f93e3c027e3d58f2dcb04d7952176a24e920bf6f5743782fab6a
---

Ein Agent verwendet ein Modell, um Fragen zu beantworten und Tools aufzurufen. Dieses Beispiel nutzt ein [konfiguriertes Modell](models.md) und die [Funktion tables Ihrer App](README.md#read) in einem asynchronen Handler.

## run

```python
from agent_inside import Agent

agent = Agent(model, tools=[tables])
result = await agent.run("Which times are available for four?")
if result.finish_reason == "completed":
    print(result.text)
```

Mit reinen Lesetools erstellt `run` selbst mit Speicher keinen Thread. Übergeben Sie autorisierte Frage-Antwort-Paare als `prior`, um den App-Verlauf zu nutzen.

Geben Sie für einen Agenten mit Aktionen Speicher und Vertragsversion an. Jeder Aufruf von `agent.run` startet einen Thread, selbst bei einer Frage. Eine abgeschlossene Runde allein bestätigt keinen Schreibzugriff. Prüfen Sie `result.action_status`.

## thread

```python
thread = agent.thread()
await thread.run("A table for four?")
await thread.run("How about six?")
```

Ein Thread hält den Verlauf standardmäßig im Arbeitsspeicher. Mit konfiguriertem Speicher öffnen Sie ihn über `agent.thread(id=id)` erneut. Begrenzen Sie den Speicher auf den authentifizierten Eigentümer und die Ressource und erstellen Sie den Kontext bei jeder Anfrage neu. Mit [gemeinsamem Speicher](../../test/worker.py) kann eine andere Instanz an einem gespeicherten Stand fortsetzen. Laufende Modellaufrufe lassen sich nicht mittendrin fortsetzen.

## Freigabe und Wiederherstellung

Übergeben Sie bei einer Aktion die Entscheidung zum angezeigten Angebot an `await thread.resume(action_id=action_id, approved=approved)`. Geht die Antwort verloren, verwenden Sie vor einem erneuten Versuch `await thread.restore()`. Ein [Agent ohne Modell](drafts.md#draft-a-change-in-an-existing-form) kann eine benannte Aktion vorschlagen und ihren Thread per ID erneut öffnen.

## handle

`await agent.handle(scope, receive, send, context=context)` verarbeitet eine ASGI-Anfrage. [HTTP](../guides/http.md) verwendet eine einzige authentifizierte POST-Route für Chat, Freigabe und Wiederherstellung.

[Python-Referenz](../api/python.md#agent) · [Gesprächsgrenzen](../../BUILD.md#paging-and-conversation-limits)
