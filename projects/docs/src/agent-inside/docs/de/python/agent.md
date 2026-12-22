---
title: "Agent · Python"
sourceRevision: 9af3eee2abfb423cb61120a8ebd9b3f35ed5aadae1b85e2a3f7367e932eb2379
---

Ein Agent ermöglicht einem Modell, Ihre Tools aufzurufen. Hier entnimmt das Modell die Gästezahl der Frage und `tables` liefert die verfügbaren Zeiten.

## Agent()

Setzen Sie `OPENAI_API_KEY` auf dem Server. Die Ausführung dieses Beispiels sendet kostenpflichtige Anfragen.

```sh
python -m pip install agent-inside==0.3.0 openai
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
        if result.finish_reason == "completed":
            print(result.text)

asyncio.run(main())
```

Speichern Sie den Code als `chat.py` und führen Sie `python chat.py` mit Python 3.12+ aus. Die Antwort sollte 19:00 und 20:00 enthalten.

| Option | Wann verwenden? |
| --- | --- |
| `model` | Modell mit Tool-Aufrufen verwenden. Bei Formularvorschlägen und Wiederherstellung weglassen. |
| `tools` | Liste dekorierter Funktionen. Nur die benötigten Vorgänge dieses Agenten übergeben. |
| `reviewer` | Standardmäßig prüft das Chatmodell die Aufrufe. [Anderes Modell wählen](models.md#choose-a-separate-reviewer). |
| `storage` | Gespräche über Anfragen hinweg erneut öffnen. Aktionen erfordern dauerhaften Speicher. |
| `version` | Gespeicherten Vertrag kennzeichnen. Für Aktionen erforderlich. |

<a id="async-run"></a>

## async agent.run()

Führen Sie eine Runde aus. Prüfen Sie vor Nutzung der Antwort `result.finish_reason`.

| Wert | Vorgehen |
| --- | --- |
| `completed` | `text` oder das typisierte `output` lesen. Bei Schreibzugriffen `result.action_status` prüfen. |
| `interrupted` | Vorschau zeigen und Entscheidung abwarten. |
| `outcome_unknown` oder `thread_conflict` | Vor erneutem Versuch gespeicherten Stand prüfen. |
| `limit`, `max_steps` oder `error` | Abbruch behandeln, ohne vom Erfolg der Aufgabe auszugehen. |

Auch eine abgelehnte Aktion kann eine Runde erfolgreich beenden. Nur wenn `action_status` gleich `completed` ist, steht fest, dass der Schreibvorgang abgeschlossen wurde.

<a id="thread"></a>

## agent.thread()

`agent.thread()` startet ein Gespräch. Ein Agent ohne Modell kann nur ein gespeichertes Gespräch erneut öffnen.

### async thread.run()

Verwenden Sie für Folgefragen denselben Thread. Führen Sie den Code bei geöffnetem Client im Block `async with` aus.

```python
thread = agent.thread()
await thread.run("Which times are available for four tonight?")
follow_up = await thread.run("What about six?")
```

Die erste Antwort sollte 19:00 und 20:00 enthalten. Für sechs passt nur 20:00.

### Wann wird ein Thread gespeichert?

| Aufruf | Lebensdauer |
| --- | --- |
| `agent.run` mit reinen Lesevorgängen | Kein Thread, auch bei konfiguriertem Speicher. Übergeben Sie Frage-Antwort-Paare als `prior` für den App-Verlauf. Wird `prior` an `thread.run` übergeben, lautet das Ergebnis `thread_conflict`. |
| `thread.run` | Standardmäßig im Arbeitsspeicher. Speicher konfigurieren, um das Gespräch später erneut zu öffnen. |
| `agent.run` mit verfügbaren Aktionen | Bei jedem Aufruf ein neuer Thread, auch bei Fragen. |

Öffnen Sie den Thread erneut mit `agent.thread(id=id)`. Beschränken Sie den Speicherzugriff auf den authentifizierten Eigentümer und die Ressource. Stellen Sie für jede Anfrage die autorisierten Tools und den Kontext neu zusammen. Ein unterbrochener Modellaufruf lässt sich nicht an der Abbruchstelle fortsetzen.

## Freigabe und Wiederherstellung

Nur Threads mit [Aktionen](approval.md#define-an-action) unterstützen diese Methoden. Hier bezeichnet `context` die autorisierte Buchung.

### async thread.resume()

Übermitteln Sie die Entscheidung des Nutzers mit der Aktions-ID des angezeigten Angebots.

```python
result = await thread.resume(action_id=action_id, approved=approved, context=context)
```

### async thread.restore()

Geht eine Antwort verloren, prüfen Sie den letzten gespeicherten Stand, bevor Sie die Änderung erneut versuchen.

```python
result = await thread.restore(context=context)
```

Bei ungewissem Ergebnis [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

`await agent.handle(scope, receive, send, context=context)` verarbeitet eine ASGI-Anfrage. Nutzen Sie einen gemeinsamen [HTTP-Endpunkt](../guides/http.md) für Chat, Freigabe und Wiederherstellung. Ohne Modell kann der Endpunkt gespeicherte Aktionen fortsetzen oder wiederherstellen. Fragen führen zu `thread_conflict` (HTTP 409 bei JSON).

[Python-Referenz](../reference/python.md#agent) · [Kontext und Verlauf](../guides/context.md) · [Dateien und typisierte Antworten](inputs.md)
