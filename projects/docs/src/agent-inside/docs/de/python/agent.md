---
title: "Agent · Python"
sourceRevision: 93bdf91b27ccb26de1c9a982ee2ce567be98533655d0ed3e4e749a208cd89459
---

Ein Agent ermöglicht einem Modell, Ihre Tools aufzurufen. Hier entnimmt das Modell die Gästezahl der Frage und `tables` liefert die verfügbaren Zeiten.

## Agent()

Setzen Sie `OPENAI_API_KEY` auf dem Server. Die Ausführung dieses Beispiels sendet kostenpflichtige Anfragen.

```sh
python -m pip install agent-inside openai
```

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside.providers import create_openai
from agent_inside import Agent, tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        result = await agent.run("Which times are available for four tonight?")
        if result.status == "completed":
            print(result.output)

asyncio.run(main())
```

Speichern Sie den Code als `chat.py` und führen Sie `python chat.py` mit Python 3.12+ aus. Die Antwort sollte 19:00 und 20:00 enthalten.

| Option | Wann verwenden? |
| --- | --- |
| `model` | Für den Chat erforderlich. Formulare rufen die Aktion direkt auf. |
| `tools` | Liste dekorierter Funktionen. Nur die benötigten Vorgänge dieses Agenten übergeben. |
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

Sichern Sie fehleranfällige Aufrufe mit `try/except` ab. Ein Thread-Konflikt, ein erschöpftes Budget, das Erreichen des Schrittlimits oder eine ungültige Endantwort löst einen regulären `RuntimeError` aus. Details stehen im [Durchgangsprotokoll](../guides/context.md#observing-calls). Anwendungsausnahmen werden weitergereicht. Stellen Sie nach Antwortverlust vor einem weiteren Schreibversuch den Thread wieder her.

<a id="thread"></a>

## Folgefragen

Übergeben Sie `storage` zum Speichern des Gesprächs einschließlich reiner Leserunden. Lassen Sie `thread_id` zu Beginn weg. Übergeben Sie bei Folgefragen die in `thread_id` zurückgegebene UUID. Beschränken Sie den Speicher bei jedem Aufruf auf den authentifizierten Nutzer und die Ressource. Ein gemeinsamer Agent ist nur sicher, wenn Tools und Kontext diese Grenzen ebenfalls einhalten.

```python
first = await agent.run("Which times are available for four tonight?", storage=storage)
if first.thread_id:
    next_turn = await agent.run("What about six?", thread_id=first.thread_id, storage=storage)
    print(next_turn.output)
```

Lassen Sie `storage` bei einer einzelnen Leserunde weg. Verwaltet die App bereits den Verlauf, übergeben Sie Frage-Antwort-Paare als `prior`. Diese gelten nur für die erste Runde. Mit Speicher sichert das SDK die neue Frage und Antwort, ohne die übergebenen Paare in den Thread zu kopieren. Eine Folgefrage mit `thread_id` liest den eigenen Verlauf und akzeptiert kein `prior`.

## Freigabe und Wiederherstellung

Übergeben Sie für [Aktionen](approval.md#define-an-action) bei jeder Anfrage autorisierten Kontext und Speicher. Zeigen Sie die vollständige Vorschau und senden Sie dann die ausdrückliche Entscheidung mit der angezeigten ID. Lesen Sie bei Antwortverlust den letzten gespeicherten Zustand mit `agent.restore`.

```python
result = await agent.run(message, context=context, storage=storage)
if result.status == "pending":
    approved = await confirm_in_app(result)
    return await agent.run(**{"approve" if approved else "reject": result.action_id}, context=context, storage=storage)
```

Verwenden Sie `agent.run(question, thread_id=thread_id, context=context, storage=storage)` für Folgefragen und `await agent.restore(thread_id, context=context, storage=storage)` zur Wiederherstellung.

Bei ungewissem Ergebnis [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context, storage=storage)` verarbeitet eine ASGI-Anfrage. Verwenden Sie einen [HTTP-Endpunkt](../guides/http.md) für Chat, Freigabe und Wiederherstellung. Entscheidungen und Wiederherstellung erfolgen ohne Modellaufrufe.

[Python-Referenz](../reference/python.md#agent) · [Kontext und Verlauf](../guides/context.md) · [Dateien und typisierte Antworten](inputs.md)
