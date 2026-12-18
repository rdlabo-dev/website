---
title: Python
sourceRevision: 3522cacaf3bd2be70ed56ff7ffb8afe57b7b579239308d2eacf529d0974ba304
---

Fragen Sie nach einem Tisch für vier heute Abend. Das Modell ruft eine Python-Funktion auf. Typhinweise beschreiben die Eingaben, der Docstring erklärt, wann der Aufruf sinnvoll ist.

## Nach einem Tisch fragen

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

Nach dem Offline-Beispiel sind die Abhängigkeiten bereits installiert.

```sh
# Im Stammverzeichnis mit installiertem Rust
python -m pip install './sdk/python[chat]'
```

Setzen Sie `OPENROUTER_API_KEY` und `OPENROUTER_MODEL` auf dem Server. Wählen Sie ein Modell, das die Vorgabe einer Funktion und `parallel_tool_calls` unterstützt. **Generierung und Prüfung sind kostenpflichtig.**

Datei: `first.py` → `python first.py`

```python
import asyncio
import os
from agent_inside import Agent
from agent_inside.providers import openai_compatible

def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    if guests > 6:
        return []
    return ["7 pm", "8 pm"] if guests <= 4 else ["8 pm"]

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
agent = Agent(model=model, tools=[tables])

async def main():
    thread = agent.start_thread()
    for question in ("A table for four tonight?", "For six?"):
        result = await thread.run(question)
        if result.finish_reason != "completed":
            raise RuntimeError(result.finish_reason)
        print(result.text)

asyncio.run(main())
```

Für vier gibt es 19 oder 20 Uhr, für sechs nur 20 Uhr. Der Wortlaut kann variieren. Ersetzen Sie `guests <= 4` durch `guests <= 6`, um beiden Gruppen dieselbe Auswahl zu geben.

Die zweite Frage greift auf den ersten Austausch im [Thread](conversations.md) zurück.

Fragen Sie nun „Für sechs morgen?“. Die Antwort sollte erklären, dass nur Zeiten für heute Abend bekannt sind, und keine Aussage zu morgen machen. [Prüfung](../architecture.md#the-turn-loop)

## In die App integrieren

Nutzen Sie eine [Suche mit den Rechten des Aufrufers](tools.md). Trennen Sie [Gespräche](conversations.md) pro Gast und teilen Sie die Suche über [MCP](mcp.md). Eine Suche reserviert keinen Tisch. Fordern Sie für Änderungen eine [Bestätigung](confirmation.md) an.

Für eine Bildschirmansicht können Sie [ein typisiertes Ergebnis](api.md#agenthandle) über JSON oder SSE bereitstellen.
