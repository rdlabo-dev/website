---
title: "Modellanbieter (Python)"
sourceRevision: f20a184f75abce16866ee782ff5ded39b24022b5a1af711e48190d146e96c2e4
---

Übergeben Sie in `Agent` das vom Anbieter zurückgegebene Modell als `model`. Optional können Sie ein separates Prüfobjekt als `reviewer` übergeben. Die Core-Referenz erläutert [Modellanforderungen und Auswahlreihenfolge der Prüfer](python-models.md).

## Anbieter erstellen

Die Hilfsfunktionen für Anbieter stehen in `agent_inside.providers`.

| Aufruf | Erforderliche Eingabe | Rückgabewert |
| --- | --- | --- |
| `create_openai(client)` | Asynchroner OpenAI-Client | Anbieter mit Chat und `decision_model(model)`. |
| `create_google(client)` | Asynchroner Google-Client | Anbieter mit Chat und `decision_model(model)`. |
| `chat(create, model=...)` | Aufrufobjekt für Chat Completions und Modell-ID | Chatadapter. |
| `decision(resource, model=...)` | Decisions-Ressource und Modell-ID | Auswahlprüfer. |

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

Testen Sie Funktionsaufrufe und Prüfantworten an Ihrem Endpunkt. Typisierte Antworten erfordern auch Unterstützung für JSON Schema. Prüfen Sie Dateiformate, Verbrauchsmeldungen und Abbruch für jeden Endpunkt. Chat-Kompatibilität garantiert keinen Decisions-Endpunkt.

Die [Transporttests](../../test/providers.py) nutzen offizielle SDKs mit lokalen Antworten.

## Unterstützung für Decisions-Endpunkte

Nutzen Sie `create_openai(client).decision_model(id)` für OpenAI-kompatible Decisions-Endpunkte einschließlich Vercel AI Gateway. Verwenden Sie für die Abbruchfunktion einen asynchronen Client.

## Eigene Anbieter

### Anbieter ohne API-Schlüssel ausprobieren

Dieses Offline-Beispiel kommt ohne Anbieterkonto aus. Es beantwortet eine einzige vorgegebene Frage und lehnt bei der Prüfung alle Vorschläge ab.

```python
from agent_inside import Agent, memory_storage

class Hours:
    async def generate(self, question, *, tools, system, history, output=None, files=()):
        if question != "When do you close?" or tools or output or files:
            return None, 0
        return {"text": "We close at 8 PM."}, 0

    async def review(self, question, proposal, *, system, history, description, files=()):
        return None, 0

storage = memory_storage()
answer = await Agent(Hours()).run("When do you close?", storage=storage)
assert answer.status == "completed" and answer.output == "We close at 8 PM."
```

### `generate` und `review` implementieren

| Argument | Verwendet von | Bedeutung |
| --- | --- | --- |
| `question` | Beide | Aktuelle Nutzernachricht. |
| `system` | Beide | Anweisungen für diesen Aufruf. |
| `history` | Beide | Gespräch und Toolergebnisse in Reihenfolge. |
| `files` | Beide, optional | [Anhänge](../python/agent.md#attach-images-and-pdfs), standardmäßig leer. |
| `tools` | `generate` | Jedes verfügbare Tool hat eine `description` und ein `inputSchema`. Nur Lesetools enthalten ein `outputSchema`. |
| `output` | `generate`, optional | Gewünschtes Antwortschema, fehlt bei einfachem Text. |
| `proposal` | `review` | Zu prüfender Vorschlag. |
| `description` | `review` | Beschreibung zur Prüfung. |
| `brief`, `verdict_request` | Erweiterte Prüfung | Zusätzlicher Kontext und Urteilsvorgaben, sofern unterstützt. |

Dialogeinträge können in `previousReads` eine Liste früherer Paare aus `call` und `result` enthalten. Ordnen Sie diese der ursprünglichen Frage zu und trennen Sie sie von aktuellen Nachweisen.

Leiten Sie bei einem echten Anbieter Systemanweisungen, Frage, Verlauf und [Dateien](../python/agent.md#attach-images-and-pdfs) bei jedem entsprechenden Aufruf weiter. Schließen Sie private App-Daten aus Modellanfragen aus.

| Methode | Rückgabewert |
| --- | --- |
| `generate` | `{"text": "..."}` oder `{"calls": [{"name": "tables", "args": {"guests": 4}}]}`. Nur bereitgestellte Tools anbieten. Bei vorhandenem `output` das schemakonforme JSON in `text` ablegen. |
| `review` | Das von `system` angeforderte Urteil zu Vorschlag und Beschreibung. Bei fehlgeschlagener Prüfung `None` zurückgeben. Auch angenommene Vorschläge benötigen weiterhin vorgeschriebene menschliche Freigaben. |

Geben Sie jeden Wert zusammen mit der Gesamtzahl der Tokens für diesen Aufruf zurück. Verwenden Sie `None` bei unbekanntem Verbrauch. Auch die integrierten Adapter geben weiterhin eine ganze Zahl oder `None` zurück. Eine gemeldete Aufschlüsselung finden Sie im Agentenergebnis unter `result.usage`. Fehlen die erforderlichen Verbrauchsangaben, stoppt eine Runde mit Tokenbudget. Lassen Sie Ihren asynchronen Client den Abbruch eines Tasks weiterreichen. Siehe die [Testfälle mit vorgegebenen Anbieterantworten](../../test/model.py).
