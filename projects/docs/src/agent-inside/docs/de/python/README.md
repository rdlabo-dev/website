---
title: "Schnellstart (Python)"
sourceRevision: d597c1013a908119ada6bbb2f8af78af5f259febd5a04d1fc330a47f6e322b03
---

Definieren Sie `tables` einmal für die Frage „Haben Sie heute Abend Platz für vier?“ und verwenden Sie das Tool in Ihrer App, im Chat und über MCP.

## Installation

Installieren Sie Agent Inside.

```sh id=quickstart-install-core
python -m pip install agent-inside
```

## Tool definieren

Definieren Sie mit `@tool` die Funktion `tables`, die für eine bestimmte Gästezahl die heute Abend verfügbaren Zeiten liefert.

```python id=quickstart-define-tables
from agent_inside import memory_storage, tool
from pydantic import PositiveInt

storage = memory_storage()

@tool(enabled=True)
def tables(guests: PositiveInt) -> list[str]:
    """Check table availability tonight"""
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

## Tool verwenden
### 1. Tool direkt aufrufen

Fragen Sie mit `tables` die verfügbaren Zeiten für vier Gäste ab.

```python id=quickstart-call-tables
times = tables(4, storage=storage)
print(", ".join(times))  # 19:00, 20:00
```

### 2. Tool im Chat verwenden

Übergeben Sie ein OpenAI-Modell und `tables` an `Agent`, um dieselbe Frage im Chat zu stellen. Ihr Anbieter kann Modellaufrufe berechnen.

```sh id=quickstart-install-openai
python -m pip install openai
```

[Erstellen Sie einen OpenAI-API-Schlüssel](https://platform.openai.com/api-keys) und setzen Sie die Umgebungsvariable `OPENAI_API_KEY`.

```sh
export OPENAI_API_KEY='your-api-key'
```

Der Client `AsyncOpenAI` liest den Schlüssel automatisch aus dieser Variablen.

```python id=quickstart-chat
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        reply = await agent.run("Can you seat four tonight?", storage=storage)
        if reply.status == "completed":
            print(reply.output)

if __name__ == "__main__":
    asyncio.run(main())
```

Beispielantwort

> Wir haben Tische um 19 und 20 Uhr.

### 3. Tool über MCP anbieten

Übergeben Sie `tables` an `create_mcp_server()`, damit externe KI-Apps mit MCP-Unterstützung die Verfügbarkeit abfragen können. Der Server benötigt weder Modell noch API-Schlüssel.

```sh id=quickstart-install-mcp
python -m pip install "agent-inside[mcp]" uvicorn
```

```python id=quickstart-mcp-server
from agent_inside.mcp import create_mcp_server

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

Speichern Sie `tables` und `app` in `restaurant.py` und führen Sie `python -m uvicorn restaurant:app` aus. [Rufen Sie das Tool von einem MCP-Client aus](../examples/python-mcp.md#call-the-tool) unter `http://127.0.0.1:8000/mcp` auf und prüfen Sie, ob Sie für vier Personen `19:00` und `20:00` erhalten.

## Zusammenfassung

Ihre App, der Chatagent und der MCP-Server rufen dieselbe Funktion `tables` auf. Änderungen der Verfügbarkeitsregeln nehmen Sie an einer einzigen Stelle vor.

### Weitere Informationen

| Ziel | Leitfaden |
| --- | --- |
| Vorhandene Funktionen nutzen und Zugriff je Nutzer steuern | [Tools](tools.md) |
| KI-Chat in Ihre App integrieren | [Agenten](agent.md) |
| Gesprächsverlauf und Ausführungszustand in einer Datenbank speichern | [Speicher](storage.md) |
| Vor der Toolausführung eine Freigabe anfordern | [Freigabe](approval.md) |
| Zugriff auf Ihren MCP-Server steuern | [MCP-Authentifizierung und -Autorisierung](authorization.md) |
