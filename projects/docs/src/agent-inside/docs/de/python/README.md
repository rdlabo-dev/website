---
title: "Einstieg in Python"
sourceRevision: cfef100b9ba2f6a62659285da1efa0a668f967b68b19b8660581a4a90ba9cf37
---

Berechnen Sie den Preis eines Abendessens für vier. Verwenden Sie `total` anschließend im Chat oder über MCP.

## Eigene Funktion einbinden

Die Wheels unterstützen Standard-CPython 3.12+ unter Linux mit glibc 2.17+ (x86-64 und arm64), macOS arm64 und Windows x86-64. Verwenden Sie eine virtuelle Umgebung. Speichern Sie den Code als `lookup.py` und führen Sie `python lookup.py` aus.

```sh
python -m pip install agent-inside==0.3.0
```

```python
from agent_inside import tool

@tool()
def total(guests: int) -> int:
    """Dinner price in yen"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return guests * 5000

print(total(4))
```

Die Ausgabe ist **20000**. Ihre App kann dieses [Lesetool](../concepts/tools.md) ohne Modell aufrufen.

## Im Chat fragen

[Probieren Sie den Chat im Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) mit dem simulierten Modell aus. Sie benötigen keinen API-Schlüssel.

Für ein kostenpflichtiges Modell setzen Sie `OPENAI_API_KEY` auf Ihrem Server und hängen dieses Beispiel an die Datei mit der Abfrage an.

`python -m pip install openai`

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        agent = Agent(openai("gpt-4.1"), tools=[total])
        reply = await agent.run("What would dinner for four cost in yen?")
        if reply.finish_reason != "completed":
            raise RuntimeError(reply.finish_reason)
        print(reply.text)

asyncio.run(main())
```

Führen Sie die Datei erneut aus. Die Antwort sollte 20.000 ¥ nennen. Das Modell wählt den Wortlaut. Beginnen Sie für Folgefragen mit `thread = agent.thread()` und verwenden Sie `await thread.run(question)` in jeder Runde. Siehe [Funktionsweise der Agentenschleife](../concepts/agent-loop.md). Lassen Sie diese Aufrufe im Clientblock. [Verwenden Sie gemeinsamen Speicher](../concepts/agent-loop.md#choose-a-conversation-lifetime), um Threads über Anfragen hinweg erneut zu öffnen.

## Dieselbe Abfrage über MCP anbieten

Beginnen Sie mit der [ursprünglichen Abfrage](#wrap-your-own-function) und lassen Sie den Chatblock weg, damit beim Laden des Servers kein kostenpflichtiger Modellaufruf startet. Ändern Sie für diesen öffentlichen Preis `@tool()` in `@tool(enabled=True)`. Private Tools benötigen eine Rechteprüfung für den authentifizierten Aufrufer. Hängen Sie die Serverkonfiguration an die Abfragedatei an.

`python -m pip install "agent-inside[mcp]==0.3.0"`

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("dinner", version="1", tools=[total], allowed_hosts=["example.org"])
```

Ersetzen Sie `example.org` durch Ihren Host und binden Sie `app` als ASGI-App ein. [Authentifizieren Sie Anfragen](mcp.md), bevor Sie den Endpunkt bereitstellen. Ein MCP-Client kann `total` mit `{"guests": 4}` aufrufen und erhält 20.000 ¥.

## Änderung freigeben und wiederherstellen

Beginnen Sie mit den [Buchungstools](../../test/booking.py). [Zeigen Sie die Änderung als Vorschau, bitten Sie um Freigabe und stellen Sie verlorene Antworten wieder her](drafts.md#from-a-question-to-a-confirmed-change). Bestätigen Sie Schreibzugriffe anhand des Dienstbelegs.

## Vorhandenen Server verwenden

Binden Sie `agent.handle` als ASGI-Handler für HTTP-Anfragen ein. Übergeben Sie bei privaten Tools mit jeder Anfrage den Kontext des angemeldeten Benutzers. Siehe [ASGI-Beispiel](../../test/app_http.py) für JSON- und Streaming-Antworten.

Senden Sie JSON per POST. Fordern Sie `text/event-stream` für Fortschrittsereignisse an. Der Handler berücksichtigt `Accept`-Gewichtungen, verwendet standardmäßig JSON und liefert vor der Agentenausführung 406, wenn keines der Formate akzeptiert wird.

## Python-Typen wiederverwenden

Deklarieren Sie das öffentliche Ergebnis in der Rückgabetypannotation. Das [Buchungsbeispiel](../../test/booking.py) verwendet ein `TypedDict` für den Beleg. Übergeben Sie `context` des Hosts nur per Schlüsselwort, damit es nicht in Modellargumente gelangt.

## Nächste Schritte

- [Änderung in einem vorhandenen Formular entwerfen, bearbeiten und freigeben](drafts.md)
- [Modellverbindungen, Dateien und typisierte Antworten](models.md)
- [MCP schützen und Änderungen freigeben](mcp.md)
- [Ergebnisse seitenweise abrufen und Gesprächsgrenzen verstehen](../../BUILD.md#paging-and-conversation-limits)
- [Chat über HTTP anbieten](../../BUILD.md#app-http-endpoint)
- [Unterschiede zum vorherigen SDK](migration.md)
