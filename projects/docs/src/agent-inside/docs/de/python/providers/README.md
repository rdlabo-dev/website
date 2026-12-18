---
title: "Verbindung auswählen"
sourceRevision: 6e371b72852323fad231f2ff12265f79737136a76af6401cf9fd7b505db4bb49
---

Verwenden Sie bei einem Modellwechsel [dieselben Tools](../tools.md). Nutzen Sie den Chat Completions-Adapter für einen kompatiblen Endpunkt oder implementieren Sie `generate` und `review` für Ihren eigenen Transport.

## Ein Chat Completions-Modell anbinden

[Installieren Sie den `chat` extra](../README.md) und setzen `OPENROUTER_API_KEY` und `OPENROUTER_MODEL` auf dem Server. Übergeben Sie die Verbindung zu `Agent(model=model, tools=[tables])` wie in der [Abfrage freier Tische](../README.md). Live-Anfragen können Gebühren verursachen.

```python
import os
from agent_inside.providers import openai_compatible

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
```

Das Modell muss Funktionsaufrufe, erzwungene Funktionsauswahl und `parallel_tool_calls=False` unterstützen. Jede Überprüfung verwendet eine separate Anforderung mit der Runtime-Rubrik. Stellen Sie `reviewer="another-model-id"` so ein, dass es mit einem anderen Modell am selben Endpunkt überprüft wird. Verwenden Sie eine vertrauenswürdige HTTPS API-Root einschließlich der Version. Der Adapter fügt `/chat/completions` hinzu.

Siehe [Ergebnisfelder und Nutzung](../api.md#result) für Token Counts und Kosten.

## Fortschritt und unabhängige Prüfung

Für separate Endpunkte übergeben Sie zwei Provider an `Agent(model=primary, reviewer=judge)`. Senden Sie nur Gespräche und Beweise an einen autorisierten Prüfer. Um HTTP-Verbindungen wiederzuverwenden, übergeben Sie `client=` mit einem anwendungseigenen `httpx.AsyncClient` an `openai_compatible`. Schließen Sie diesen Client in der Anwendung, sobald alle Ausführungen abgeschlossen sind. Ohne einen Client erstellt und schließt der Adapter einen pro Anfrage.

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    agent = Agent(model=model, reviewer=reviewer)
    async for event in agent.stream(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

Nur das finale Stream-Ereignis enthält das abgerechnete Ergebnis. Frühere Ereignisse zeigen Fortschrittsmetadaten. Verwenden Sie `contextlib.aclosing`, wenn Sie die Iteration vorzeitig beenden können. Python-Task-Cancellation erhöht immer noch `CancelledError`. Übergeben Sie ein vertrauenswürdiges undurchsichtiges `run_id` erneut, wenn Sie einen wiederhergestellten Lauf korrelieren. Betriebsidentität getrennt halten. Überprüfen Sie `status` auf `interrupted`, wenn eine Bestätigung erforderlich ist, oder `error` auf Fehler des Providers. Der detaillierte `finish_reason` bleibt verfügbar. Überprüfen Sie `error_code` und `retry_after_ms` für Details.

## Anbieter implementieren

Beide Verfahren können synchron oder asynchron sein. Ihr Adapter ruft das Modell auf und wandelt seine Antwort in Python-Werte um.

- `generate(question, *, tools, history, tier, system)` erhält die angebotenen Tools mit Namen. Map `tier` zu Ihrem Modell und übergeben Sie die Anweisungen, Konversation und Tools an sie. Geben Sie einen Vorschlag wie `{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` oder `{"text": "12 red bottles"}` zurück. Die Laufzeit führt akzeptierte Aufrufe aus und liefert ihre Ergebnisse in `history` für die nächste Generation.
- `review(question, proposal, *, tools, history, rubric)` erhält einen **1**-Aufruf (`{"name": "stock", "args": {"sku": "red"}}`) oder eine Antwort (`{"text": "..."}`). Überprüfen Sie es gegen die Frage, Rubrik und Beweise. Geben Sie `"accept"` oder ein Korrektururteil wie `"retry"` zurück. Reservieren Sie `"arguments"` für Aufrufe. Der [SQLite Beispiel](../examples.md) akzeptiert immer seine festen Vorschläge. Ein Live-Adapter benötigt eine unabhängige Überprüfung. Die Zuordnung `tools` enthält nur die aktuell angebotenen Tools. Annotierte Lesezugriffe enthalten `outputSchema`.

Um ein Token-Limit zu erhalten, wickeln Sie jede Generation ein und überprüfen Sie sie in `Metered(value, tokens)` aus `agent_inside`. Ohne vollständige Zählungen ist die Gesamtzahl der Token unbekannt. Siehe [verbindlicher Verweis](../../../runtime/README.md#use-the-installed-python-wheel) für Eingabetypen, Urteile, Preise, Anbieterausfälle und vorherige Gesprächsrunden.
