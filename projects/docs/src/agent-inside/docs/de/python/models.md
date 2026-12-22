---
title: "Modelle · Python"
sourceRevision: 6375854aef337654d2d8439737868ab49d694975d33dd30a5e9b794b1a052b63
---

Verwenden Sie für Tools ein Modell mit Unterstützung für Funktionsaufrufe. Standardmäßig prüft dasselbe Modell die vorgeschlagenen Aufrufe.

## Ein Modell anbinden

Setzen Sie `OPENAI_API_KEY` auf dem Server. Installieren Sie `openai` neben `agent-inside`. Das Beispiel verwendet Ihr vorhandenes Tool `tables`. Ein Aufruf von `ask` löst kostenpflichtige Anfragen aus.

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
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [Kompatibilitätsendpunkt](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Konfigurierten Chat Completions-Client verwenden |
| Workers AI | [Kontoendpunkt von Workers AI](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

`create_openai(client)` verwendet Chat Completions. Konfigurieren Sie für kompatible Endpunkte zuerst Basis-URL und API-Schlüssel des Clients. Für eine eigenständige Funktion wie `acompletion` von LiteLLM importieren Sie `chat` aus `agent_inside.providers`.

Der Funktionsumfang hängt von Modell und Endpunkt ab. Die [Transporttests](../../test/providers.py) verwenden die offiziellen SDKs mit lokalen Antworten.

## Separaten Prüfer wählen

Um vorgeschlagene Aufrufe mit Google zu prüfen, installieren Sie `google-genai` und setzen Sie neben `OPENAI_API_KEY` auch `GEMINI_API_KEY`. Dieses Beispiel verwendet Ihr Tool `tables`. Ein Aufruf von `ask` löst kostenpflichtige Anfragen aus.

```python
from openai import AsyncOpenAI
from google import genai
from agent_inside import Agent
from agent_inside.providers import create_google, create_openai

async def ask(question):
    async with AsyncOpenAI() as client, genai.Client().aio as gemini:
        model = create_openai(client)("gpt-4.1")
        google = create_google(gemini)
        reviewer = google("gemini-2.5-flash")
        agent = Agent(model, reviewer=reviewer, tools=[tables])
        return await agent.run(question)
```

Die Prüfung greift auf das gemeinsame Budget der Runde zurück. Der Prüfer sieht die Argumentbeschreibungen und bei Abfragen über mehrere Tools auch Namen und Felder anderer autorisierter Lesevorgänge. Änderungen erfordern weiterhin eine [Freigabe durch einen Menschen](../guides/approval.md).

### Entscheidungsmodelle

Ersetzen Sie für Textprüfungen die obige Zuweisung an `reviewer` durch `reviewer = google.decision_model("gemini-decision-2")`. Der Agent stellt die Fragen und prüft die Antworten.

Verwenden Sie `create_openai(client).decision_model(id)` für OpenAI-kompatible Decisions-Endpunkte einschließlich Vercel AI Gateway. Verwenden Sie für Abbruchunterstützung einen asynchronen Client. Bei unvollständiger oder verweigerter Prüfung endet die Runde ohne Modellwechsel.

Ein rein textbasierter Entscheidungsdienst kann keine Anhänge prüfen. Sind Tools sichtbar, weist das SDK Dateien vor der Generierung zurück. Wählen Sie ein Prüfmodell, das die Formate unterstützt, oder stellen Sie eine Frage ohne Tools. Implementieren Sie für eigene Anbindungen `generate` und `review`. Siehe [Modelltests](../../test/model.py).
