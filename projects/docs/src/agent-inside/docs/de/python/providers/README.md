---
title: "Verbindung auswählen"
sourceRevision: 193f856a665f2368d66f614e8f72348116dc377df8d9a03315f42b7d3e446b7b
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

Binden Sie bei getrennten Endpunkten Generierung und Prüfung an die jeweiligen Anbieter. Senden Sie Gespräch und Belege nur an autorisierte Prüfer. Zur Wiederverwendung von HTTP-Verbindungen übergeben Sie `client=` mit einem anwendungseigenen `httpx.AsyncClient` an `openai_compatible`. Schließen Sie diesen Client in der App nach allen Durchläufen. Sonst erstellt und schließt der Adapter pro Anfrage einen Client.

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    class Provider:
        generate = model.generate
        review = reviewer.review

    agent = Agent(Provider())
    async for event in agent.run_streamed(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

Nur das finale Stream-Ereignis enthält das abgerechnete Ergebnis. Frühere Ereignisse zeigen Fortschrittsmetadaten. Verwenden Sie `contextlib.aclosing`, wenn Sie die Iteration vorzeitig beenden können. Python-Task-Cancellation erhöht immer noch `CancelledError`. Übergeben Sie ein vertrauenswürdiges undurchsichtiges `run_id` erneut, wenn Sie einen wiederhergestellten Lauf korrelieren. Betriebsidentität getrennt halten. Überprüfen Sie `status` auf `interrupted`, wenn eine Bestätigung erforderlich ist, oder `error` auf Fehler des Providers. Der detaillierte `finish_reason` bleibt verfügbar. Überprüfen Sie `error_code` und `retry_after_ms` für Details.

## Anbieter implementieren

Beide Methoden können synchron oder asynchron sein. Ihr Adapter ruft das Modell auf und wandelt seine Antwort in Python-Werte um. Die Hostanweisungen der jeweiligen Runde stehen in `system` und `rubric["instructions"]`. Halten Sie sie getrennt von Benutzernachrichten.

- `generate(question, *, tools, history, tier, system)` erhält die angebotenen Tools nach Namen. Deklarieren Sie den optionalen Schlüsselwortparameter `max_parallel_reads` für das Laufzeitlimit. Bei einem Limit von eins fordert der integrierte Chat Completions-Adapter serielle Aufrufe an. Ordnen Sie `tier` Ihrem Modell zu und übergeben Sie Anweisungen, Gespräch und Tools. Geben Sie einen Vorschlag wie `{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` oder `{"text": "12 red bottles"}` zurück. Die Laufzeit führt akzeptierte Aufrufe aus und übergibt ihre Ergebnisse bei der nächsten Generierung in `history`.
- `review(question, proposal, *, tools, history, rubric)` erhält **einen** Aufruf (`{"name": "stock", "args": {"sku": "red"}}`) oder eine Antwort (`{"text": "..."}`). Überprüfen Sie es gegen die Frage, Rubrik und Beweise. Geben Sie `"accept"` oder ein Korrektururteil wie `"retry"` zurück. Reservieren Sie `"arguments"` für Aufrufe. Ein Live-Adapter benötigt eine unabhängige Überprüfung. Die Zuordnung `tools` enthält nur die aktuell angebotenen Tools. Annotierte Lesezugriffe enthalten `outputSchema`.

Zur Stufenauswahl kann der Anbieter `classify(question)` implementieren. Bei Wiederherstellung oder erschöpftem Rundenbudget entfällt die Klassifizierung. Legen Sie feste Stufenpreise in `provider.rates` fest.

Für ein Tokenlimit verpacken Sie jede Klassifizierung, Generierung und Prüfung in `Metered(value, tokens)` aus `agent_inside`. Bei unvollständigen Zählungen ist die Gesamtzahl unbekannt. Die [SDK-Referenz](../../../runtime/README.md#use-the-installed-python-wheel) beschreibt Eingabetypen, Urteile, Preise, Anbieterfehler und frühere Runden.
