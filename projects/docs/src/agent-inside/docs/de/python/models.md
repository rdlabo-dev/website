---
title: "Modelle · Python"
sourceRevision: a545e25fb84fa9c2145dbc66930fc9de9f48468ef11d701b65c32b1502de69ed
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

Übergeben Sie beim Erstellen des Clients die API-Basis-URL, um denselben Adapter mit einem Chat-Completions-Dienst zu verbinden.

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

Schließen Sie den Client nach Gebrauch. Prüfen Sie Funktionsaufrufe und Prüfantworten am Zielendpunkt. Typisierte Antworten benötigen zusätzlich JSON-Schema-Unterstützung. Prüfen Sie Dateiformate, Verbrauchszahlen und Abbruch pro Verbindung. Eine kompatible Chatroute allein bietet keinen Decisions-Endpunkt.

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

Die Prüfung nutzt dasselbe Rundenbudget. Der Prüfer sieht Argumentbeschreibungen und bei Abfragen mit mehreren Tools auch Namen und Felder anderer autorisierter Lesezugriffe. Änderungen erfordern standardmäßig weiterhin eine [menschliche Freigabe](../guides/approval.md).

### Entscheidungsmodelle

Ersetzen Sie für Textprüfungen die obige Zuweisung an `reviewer` durch `reviewer = google.decision_model("gemini-decision-2")`. Der Agent stellt die Fragen und prüft die Antworten.

Verwenden Sie `create_openai(client).decision_model(id)` für OpenAI-kompatible Decisions-Endpunkte einschließlich Vercel AI Gateway. Verwenden Sie für Abbruchunterstützung einen asynchronen Client. Bei unvollständiger oder verweigerter Prüfung endet die Runde ohne Modellwechsel.

Ein reiner Textauswahldienst kann keine Anhänge prüfen. Bei sichtbaren Tools lehnt das SDK Dateien vor der Generierung ab. Wählen Sie einen Prüfer mit passender Formatunterstützung oder stellen Sie eine Frage ohne Tools.

Die Hilfsfunktionen für Anbieter stehen in `agent_inside.providers`.

| Aufruf | Erforderliche Eingaben | Rückgabewert |
| --- | --- | --- |
| `create_openai(client)` | Asynchroner OpenAI-Client | Anbieter mit Chat und `decision_model(model)`. |
| `create_google(client)` | Asynchroner Google-Client | Anbieter mit Chat und `decision_model(model)`. |
| `chat(create, model=...)` | Aufrufobjekt für Chat Completions und Modell-ID | Chatadapter. |
| `decision(resource, model=...)` | Decisions-Ressource und Modell-ID | Auswahlprüfer. |

## Eigene Verbindungen

| Argument | Verwendet von | Bedeutung |
| --- | --- | --- |
| `question` | Beide | Aktuelle Nutzernachricht. |
| `system` | Beide | Anweisungen für diesen Aufruf. |
| `history` | Beide | Gespräch und Toolergebnisse in Reihenfolge. |
| `files` | Beide, optional | [Anhänge](inputs.md#files), standardmäßig leer. |
| `tools` | `generate` | Verfügbare Tooldefinitionen. |
| `output` | `generate`, optional | Gewünschtes Antwortschema, fehlt bei einfachem Text. |
| `proposal` | `review` | Zu prüfender Vorschlag. |
| `description` | `review` | Beschreibung zur Prüfung. |
| `brief`, `verdict_request` | Erweiterte Prüfung | Zusätzlicher Kontext und Urteilsvorgaben, sofern unterstützt. |

Dieses Offline-Beispiel testet das SDK ohne Anbieterkonto. Es beantwortet eine feste Frage und lehnt jede Vorschlagsprüfung ab.

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 pm."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 pm."
```

Übermitteln Sie bei einer echten Verbindung die bereitgestellten Systemanweisungen, Frage, Verlauf und [Dateien](inputs.md#files) bei jedem relevanten Aufruf. Lassen Sie privaten App-Kontext aus Modellanfragen heraus.

| Methode | Rückgabewert |
| --- | --- |
| `generate` | `{"text": "..."}` oder `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`. Nur bereitgestellte Tools anbieten. Bei vorhandenem `output` das schemakonforme JSON in `text` ablegen. |
| `review` | Das von `system` angeforderte Urteil zu Vorschlag und Beschreibung. Bei fehlgeschlagener Prüfung `None` zurückgeben. Auch angenommene Vorschläge benötigen weiterhin vorgeschriebene menschliche Freigaben. |

Geben Sie jeden Wert zusammen mit der Tokenzahl des Aufrufs zurück. Verwenden Sie `None` bei unbekanntem Verbrauch. Fehlen erforderliche Verbrauchswerte, stoppt eine Runde mit Budget. Lassen Sie den Aufgabenabbruch durch den asynchronen Client durchlaufen. Siehe [Szenarien mit simuliertem Anbieter](../../test/model.py).
