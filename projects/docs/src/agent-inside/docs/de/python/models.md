---
title: "Modell anbinden"
sourceRevision: e3abd15dfa5835c130b61f0a5814310a2c60a6df904a7294f0612e28223d243f
---

Beginnen Sie mit einem Modell. Standardmäßig prüft es auch vorgeschlagene Aufrufe. Wählen Sie für Tools ein Modell mit Funktionsaufrufen. Die Beispiele verwenden `OPENAI_API_KEY` aus Ihrer Serverumgebung und senden eine kostenpflichtige Anfrage. Unter [Einstieg](README.md#ask-in-chat) finden Sie Installation und eine Abfrage für Ihren Agenten.

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

async def main():
    async with AsyncOpenAI() as client:
        openai = create_openai(client)
        agent = Agent(openai("gpt-4.1"))
        reply = await agent.run('Translate "dinner" into Japanese.')
        if reply.finish_reason == "completed":
            print(reply.text)

asyncio.run(main())
```

Die folgenden Ausschnitte ersetzen die obige Frage. Lassen Sie Aufrufe im asynchronen Clientblock. Sie können `thread.run` mit denselben Optionen verwenden.

## Bild senden

Übergeben Sie JPEG-Bytes aus Ihrer App. Wählen Sie ein Modell, das Bilder akzeptiert.

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## Typisierte Antwort anfordern

Verwenden Sie `output` für die endgültige Modellantwort. Das Ergebnisschema des Tools beschreibt Dienstdaten. Für breite Kompatibilität verwenden Sie ein Objekt mit Pflichtfeldern ohne zusätzliche Eigenschaften.

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

Sie können `files` und `output` im selben Aufruf kombinieren. Prüfen Sie vor Nutzung der Ausgabe auf Unterbrechungen. Belege stammen vom Dienst und lösen keine weitere Generierung aus. Bei ungültiger typisierter Antwort wird im verbleibenden Budget einmal nur die Antwort erneut versucht. Ungültige Antworten werden nie gespeichert. Auch gültiges JSON kann falsche Angaben enthalten.

## Mehrere Dateien senden

Übergeben Sie Bilder, Audio und Dokumente gemeinsam in der gewünschten Reihenfolge als Paare aus MIME-Typ und Bytes.

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

Begrenzen Sie vor dem SDK-Aufruf in der App Anzahl, Größe und zulässige Inhalte der Dateien. Prüfen Sie, ob Modell und Prüfer jedes Format unterstützen. Der Chat Completions-Adapter sendet Bilder, WAV, MP3 und PDF. Der Google-Adapter sendet eingebettete Bytes. Anbietergrenzen gelten weiterhin.

Generierung und Prüfung erhalten die Dateien bei jeder Inferenz dieser Runde. Der Thread speichert den Dialog und kann aus den Dateien abgeleitete Details enthalten. Die Anhänge selbst speichert er nie. Übergeben Sie sie bei Bedarf erneut. Der JSON-Chatendpunkt akzeptiert nur Text.

## Verbindung wechseln

Halten Sie den Anbieterclient während der gesamten Lebensdauer des Agenten geöffnet.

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

## App-Daten für eine Runde bereitstellen

Belassen Sie private Dienste und Berechtigungen in `context`. Damit das Modell die aktuelle Auswahl sieht, übergeben Sie nur die benötigten öffentlichen Felder.

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

| Ziel | Übergabe |
| --- | --- |
| Dem Modell vertrauenswürdige Regeln vorgeben | `instructions`, etwa `"Quote in JPY"` |
| Daten für diese Anfrage teilen | `ephemeral`, etwa das obige Restaurant |
| Eigenes Gespräch an `agent.run()` übergeben | `prior`, geordnete Paare wie `[["Dinner?", "How many guests?"]]` |

Diese drei Eingaben dürfen serialisiert zusammen maximal 16 KiB umfassen. Generierung und Prüfung sehen sie. Der Speicher kopiert die Felder nicht in den Verlauf, doch Antworten und Vorschläge können sie wiederholen. Threads und HTTP verwenden ihren eigenen Verlauf. Setzen Sie `instructions` und `ephemeral` beim serverseitigen Aufruf von `handle`. Der Client kann sie nicht im Anfragekörper setzen.

## Separaten Prüfer wählen

Übergeben Sie mit den vorhandenen `model` und `tools` ein zweites Modell als `reviewer`. Beide Modelle teilen das Rundenbudget. Der Prüfer sieht Beschreibungen der übergebenen Argumente und bei Abfragen mit mehreren Tools auch Namen und Feldnamen anderer autorisierter Lesefunktionen. Änderungen erfordern weiterhin menschliche Freigabe. Für Google installieren Sie `google-genai`.

```python
from google import genai
from agent_inside.providers import create_google

async with genai.Client().aio as client:
    google = create_google(client)
    agent = Agent(model=model, reviewer=google("gemini-2.5-flash"), tools=tools)
    answer = await agent.run("What would four guests cost?")
```

Für Textprüfungen können Sie ein eigenes Entscheidungsmodell verwenden. Der Agent stellt die Fragen und prüft die Antworten. Halten Sie den Clientkontext während der Agentenausführung geöffnet.

```python
agent = Agent(model=model, reviewer=google.decision_model("gemini-decision-2"), tools=tools)
```

Verwenden Sie `openai.decision_model(id)` für OpenAI-kompatible Decisions-Endpunkte einschließlich Vercel AI Gateway. Verwenden Sie für Abbruchunterstützung einen asynchronen Client. Bei unvollständiger oder verweigerter Prüfung endet die Runde ohne Modellwechsel.

Dienste für Auswahlfragen können keine Anhänge prüfen. Ist ein Tool sichtbar, lehnt das SDK bei einem reinen Text-Auswahldienst Dateien vor der Generierung ab. Fragen mit Dateien ohne Tools funktionieren weiterhin. Wählen Sie einen Prüfer, der alle übergebenen Formate unterstützt. Implementieren Sie für eigene Verbindungen `generate` und `review`. Siehe [Modelltests](../../test/model.py).
