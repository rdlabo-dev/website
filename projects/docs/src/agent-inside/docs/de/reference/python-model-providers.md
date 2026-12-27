---
title: "Modellanbieter (Python)"
sourceRevision: c866c48428e067a8c7acc70739c7c1467422f4bdf8a4db932ae3e98c2177dbc4
---

Übergeben Sie das vom Anbieter zurückgegebene Modell an `Agent`. Mit denselben Anbieter-Factories können Sie [einen Router und drei Modelle](python-models.md#route-questions-by-difficulty) erstellen.

## Anbieter erstellen

Die Hilfsfunktionen für Anbieter stehen in `agent_inside.providers`.

| Aufruf | Erforderliche Eingabe | Rückgabewert |
| --- | --- | --- |
| `create_openai(client)` | Asynchroner OpenAI-Client | Eine Factory, die eine Modell-ID entgegennimmt und einen Chatadapter zurückgibt. |
| `create_google(client)` | Asynchroner Google-Client | Eine Factory, die eine Modell-ID entgegennimmt und einen Chatadapter zurückgibt. |
| `chat(create, model=...)` | Aufrufobjekt für Chat Completions und Modell-ID | Chatadapter. |

## Anbieter wechseln

Ersetzen Sie `id` durch die Modell-ID Ihres Anbieters.

| Anbieter | Verbindung |
| --- | --- |
| OpenAI | `create_openai(client)(id)` |
| Anthropic | [Kompatibler Endpunkt](https://platform.claude.com/docs/en/api/openai-sdk) |
| Google | `create_google(gemini)(id)` |
| OpenRouter | `base_url="https://openrouter.ai/api/v1"` |
| Vercel | Ein konfigurierter Chat Completions-Client |
| Workers AI | [Kontospezifischer Workers AI-Endpunkt](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/) |
| LiteLLM | `chat(acompletion, model=id)` |

Die Funktion `create_openai(client)` verwendet Chat Completions. Konfigurieren Sie für kompatible Endpunkte zunächst Basis-URL und API-Schlüssel des Clients.

Um denselben Adapter mit einem anderen Chat Completions-Dienst zu verbinden, übergeben Sie beim Erstellen des Clients die Stamm-URL der API.

```python
import os
from openai import AsyncOpenAI
from agent_inside.providers import create_openai

client = AsyncOpenAI(base_url=os.environ["CHAT_BASE_URL"], api_key=os.environ["CHAT_API_KEY"])
model = create_openai(client)(os.environ["CHAT_MODEL"])
```

Schließen Sie den Client nach Gebrauch.

### Funktionen des Endpunkts prüfen

Prüfen Sie für jeden Endpunkt die Unterstützung für Funktionsaufrufe, Dateiformate, Verbrauchsmeldungen und Abbrüche. Typisierte Antworten erfordern außerdem Unterstützung für JSON Schema. Ein separater Router benötigt nur Textgenerierung, um Stufe und Konfidenzwert als JSON zurückzugeben.

Die [Transporttests](../../test/providers.py) nutzen offizielle SDKs mit lokalen Antworten.

## Eigene Anbieter

### Anbieter ohne API-Schlüssel ausprobieren

Dieses Beispiel beantwortet lokal eine fest vorgegebene Frage.

```python
import asyncio
from agent_inside import Agent

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

answer = asyncio.run(Agent(Hours()).run("When do you close?"))
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### `generate` implementieren

Bei einem eigenen Anbieter rufen sowohl `Agent.run()` als auch `Agent.stream()` die Methode `generate` auf. Mit `stream()` können Sie den Fortschritt verfolgen und auf die endgültige Antwort warten. Eine Methode `generate_stream` eines eigenen Anbieters ignoriert der Agent. Um Textentwürfe zu streamen, verwenden Sie einen der integrierten Adapter mit einem Streaming-Endpunkt.

| Argument | Bedeutung |
| --- | --- |
| `question` | Aktuelle Nutzernachricht oder zu verarbeitender Text einer internen Anfrage. |
| `system` | Anweisungen für diesen Aufruf. |
| `history` | Gesprächsverlauf und Toolergebnisse in zeitlicher Reihenfolge. |
| `files` | Optionale [Anhänge](../python/agent.md#attach-images-and-pdfs). |
| `tools` | Jedes verfügbare Tool hat eine `description` und ein `inputSchema`. Nur Lesetools enthalten ein `outputSchema`. |
| `output` | Optionales Antwortschema. |

Dialogeinträge können in `previousReads` eine Liste früherer Paare aus `call` und `result` enthalten. Ordnen Sie diese der ursprünglichen Frage zu und trennen Sie sie von aktuellen Nachweisen.

Leiten Sie die übergebenen Anweisungen, die Frage, den Verlauf und die Dateien weiter. Bieten Sie nur die übergebenen Tools an. Halten Sie private App-Daten aus Modellanfragen heraus.

Geben Sie die Antwort und die Gesamtzahl der für den Aufruf verbrauchten Tokens als Paar zurück. Verwenden Sie bei unbekanntem Verbrauch `None`.

| Antwort | Beispiel |
| --- | --- |
| Text | `{"text": "We close at 8 PM."}` |
| Vorgeschlagener Toolaufruf | `{"calls": [{"name": "tables", "args": {"guests": 4}}]}` |
| Klassifizierung | `{"text": '{"tier":"routine","confidence":0.9}'}` |

Geben Sie für eine typisierte Antwort in `text` JSON zurück, das dem Schema `output` entspricht. Folgen Sie zur Klassifizierung den Anweisungen in `system` und geben Sie die Stufe und den Konfidenzwert in `text` zurück.

Die gemeldete Aufschlüsselung des Tokenverbrauchs finden Sie unter `result.usage`. Fehlen Verbrauchsangaben, kann eine Runde mit Tokenbudget keinen weiteren Modellaufruf ausführen. Lassen Sie Ihren asynchronen Client den Abbruch eines Tasks weiterreichen. Siehe die [Testfälle mit vorgegebenen Anbieterantworten](../../test/model.py).
