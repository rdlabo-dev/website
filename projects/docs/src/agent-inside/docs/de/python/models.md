---
title: "Modelle · Python"
sourceRevision: 28241c43a8ec656128675b38002f87a0d2e23c8e30a6df17b2e81715dcf32d81
---

Verwenden Sie für Tools ein Modell mit Unterstützung für Funktionsaufrufe. Standardmäßig prüft dasselbe Modell die vorgeschlagenen Aufrufe.

## Ein Modell anbinden

Setzen Sie `OPENAI_API_KEY` auf dem Server. Installieren Sie `openai` neben `agent-inside`. Verwenden Sie einen asynchronen Handler und halten Sie den Client während der Nutzung des Agenten offen. Das Beispiel verwendet Ihr vorhandenes Tool `tables`. Ein Aufruf von `ask` löst kostenpflichtige Anfragen aus.

```python
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def ask(question):
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        return await agent.run(question)
```

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>
<a id="request-a-typed-reply"></a>
<a id="supply-app-facts-for-one-turn"></a>

[Dateien und typisierte Antworten](inputs.md) · [Anfragekontext](../guides/context.md)

## Verbindung wechseln

| Anbieter | Verbindung |
| --- | --- |
| OpenAI | `openai(id)` |
| Anthropic | [Kompatibilitätsendpunkt](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | Mit `create_google(client)` den Anbieter erstellen und `google(id)` aufrufen |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Konfigurierten Chat Completions-Client verwenden |
| Workers AI | [Kontoendpunkt von Workers AI](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` verwendet Chat Completions. Konfigurieren Sie für kompatible Endpunkte zuerst Basis-URL und API-Schlüssel des Clients. Für eine eigenständige Funktion wie `acompletion` von LiteLLM importieren Sie `chat` aus `agent_inside.providers`.

Der Funktionsumfang hängt von Modell und Endpunkt ab. Die [Transporttests](../../test/providers.py) verwenden die offiziellen SDKs mit lokalen Antworten.

## Separaten Prüfer wählen

Übergeben Sie ein zweites Modell als `reviewer`, um vorgeschlagene Aufrufe zu prüfen. Es teilt sich das Budget der Runde mit dem ersten Modell und sieht die Argumentbeschreibungen. Bei Abfragen über mehrere Tools sieht es auch Namen und Felder anderer autorisierter Lesetools. Änderungen erfordern weiterhin eine [Freigabe durch einen Menschen](../concepts/approval.md). Installieren Sie für Google `google-genai`.

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

### Entscheidungsmodelle

Ein spezialisiertes Entscheidungsmodell kann Text prüfen. Der Agent stellt die Fragen und prüft die Antworten. Halten Sie den Client-Kontext während der Ausführung des Agenten offen.

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

Verwenden Sie `openai.decision_model(id)` für OpenAI-kompatible Decisions-Endpunkte einschließlich Vercel AI Gateway. Verwenden Sie für Abbruchunterstützung einen asynchronen Client. Bei unvollständiger oder verweigerter Prüfung endet die Runde ohne Modellwechsel.

Ein rein textbasierter Entscheidungsdienst kann keine Anhänge prüfen. Sind Tools sichtbar, weist das SDK Dateien vor der Generierung zurück. Wählen Sie ein Prüfmodell, das die Formate unterstützt, oder stellen Sie eine Frage ohne Tools. Implementieren Sie für eigene Anbindungen `generate` und `review`. Siehe [Modelltests](../../test/model.py).
