---
title: "Python Agent API"
sourceRevision: 0080293febec8005b16fd6ddc8f55d19016a97f1b9d6c958a3fd89857f33f663
---

Die [Tischsuche](README.md#ask-about-a-table) ist ein ausführbares Beispiel. Alle öffentlichen Importe finden Sie im [generierten API-Index](reference.md).

## Agent

```python
from agent_inside import Agent

agent = Agent(model, tools=(),
              approve=None, contract_version=None)
```

Nur `model` kann als Positionsargument übergeben werden. Verwenden Sie ein [Chat Completions-Modell](providers/README.md) oder einen [eigenen Anbieter](providers/README.md#implement-the-provider). Dessen Methode `review` prüft Vorschläge. `Agent(None)` kann ein Journal ohne Inferenz fortsetzen und löst `TypeError` aus, falls eine Generierung nötig ist.

- `tools` registriert [Lesefunktionen](tools.md), Schreibzugriffe und Entwürfe gemeinsam. Binden Sie alle an die für den Aufrufer autorisierten Dienste.
- Setzen Sie `enabled` auf `@tool`. Das synchrone oder asynchrone Prädikat erhält den privaten Kontext. Nur der Rückgabewert `True` macht das Tool sichtbar und erlaubt den Aufruf. Prüfen Sie im Handler den Zugriff auf den einzelnen Datensatz.
- Einfache Funktionen sind Lesezugriffe. Markieren Sie Schreibzugriffe mit `@tool(kind=ToolKind.ACTION)` und [Entwürfe](tools.md#draft-a-change) mit `@tool(kind=ToolKind.PROPOSAL)`. Namen müssen eindeutig sein.
- `agent.threads(store)` liefert einen neuen Agenten für [dauerhafte Threads](conversations.md#recover-after-a-restart) mit Sperren durch den Host.
- `approve(name, args)` muss `True` zurückgeben, damit ein unversionierter Schreibvorgang ausgeführt werden kann.
- Wenn `contract_version` auf eine nicht leere Zeichenfolge gesetzt ist, nimmt jede Aktion ein Keyword-only `expected_version`. Verwenden Sie [`approve(pending)` und ein Journal](confirmation.md), um die genaue Vorschau zu überprüfen.

## Agent.run

```python
result = await agent.run(question, context=None, instructions=None, output=None,
                         max_steps=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

Eine Frage als Text stellen. Alle anderen Argumente sind Keyword-only.

| Option | Zweck |
| --- | --- |
| `context` | Hostdienste für diesen Durchlauf. Ein nur per Schlüsselwort übergebbarer Parameter `context` eines Tools, einer Vorschau oder eines Freigabe-Callbacks erhält diesen Wert. |
| `instructions` | Vertrauenswürdiger Text zur Generierung und Prüfung nur in dieser Runde. Private Dienste bleiben in `context`. |
| `output` | [Öffentlicher Ergebnistyp](tools.md#validate-a-read-result) für die endgültige Modellantwort. |
| `prior` | Frühere `(question, answer)`-Paare aus diesem Gespräch übergeben. |
| `max_steps`, `max_tokens`, `max_parallel_reads` | Schritte, Tokenverbrauch und parallele Lesezugriffe begrenzen. Die Tokenabrechnung erfordert Verbrauchsmessung beim Anbieter. |
| `steering` | Korrekturen während des Durchlaufs übergeben. Siehe [SDK-Protokoll](../../runtime/README.md#use-the-installed-python-wheel). |
| `operation`, `journal` | Dieselbe Vorgangs-ID und dasselbe Journal zur [Wiederherstellung einer verlorenen Antwort](../../runtime/README.md#recover-a-lost-write-response) verwenden. |
| `budget` | Kosten auf einem [Anwendungskonto](../../runtime/README.md#reserve-and-settle-a-private-test-account) reservieren und abrechnen. |
| `on_event`, `run_id` | Fortschritt beobachten und Ereignisse zuordnen. Eine Durchlauf-ID kennzeichnet einen Aufruf. Verwenden Sie `operation` zur Wiederherstellung von Schreibzugriffen. |

Pro Runde sind standardmäßig fünf Generierungsversuche einschließlich Entwürfen, Korrekturen und Transportwiederholungen erlaubt. Mit `max_steps=0` entfallen Modellaufrufe. Eine gespeicherte Freigabe lässt sich weiterhin fortsetzen. Das Maximum beträgt `2**32 - 1`.

## Parallele Lesezugriffe

Standardmäßig ist ein Lesezugriff je Modellschritt möglich. Für den bisherigen Standard von zwei übergeben Sie `max_parallel_reads=2` an `agent.run()`. Wählen Sie eine positive Ganzzahl bis `2**53 - 1`, die Ihre Dienste bewältigen können. Nur unabhängige Lesezugriffe laufen parallel. Die Laufzeit prüft den gesamten Stapel vor dem Aufruf. Ein zu großer Stapel verbraucht einen Schritt, ohne etwas auszuführen.

## Strukturierte Antworten

```python
from typing import TypedDict

class StockCard(TypedDict):
    sku: str
    available: int

async def inventory_card(agent, shop):
    result = await agent.run("How many red bottles?", context=shop, output=StockCard)
    return result.output
```

Das Modell erhält JSON-Anweisungen. Bei ungültigem JSON oder einer Schemaabweichung fordert die Laufzeit vor der Prüfung im Rahmen der verbleibenden Schritte und Token eine Korrektur an. Prüfen Sie nach Ausschöpfung des Budgets `finish_reason`. Die ungültige Antwort gelangt nie in den Verlauf. Entfernen Sie bisherige Wiederholungsschleifen, die bei einer fehlerhaften Modellantwort `ValueError` abfangen. Bei Erfolg steht das JSON in `text`, der geparste Wert in `output`. Bei einer Unterbrechung zur Freigabe und bei Schreibbelegen der Anwendung gibt es keine strukturierte Modellantwort. Prüfen Sie den Abschlussgrund. Die Strukturprüfung allein belegt keine geschäftliche Tatsache.

Mit einem [Thread](conversations.md) übernehmen Sie abgeschlossene Antworten in spätere Gesprächsrunden.

## Agent.run_streamed

Iterieren Sie mit `async for event in agent.run_streamed(question, **options)`. Es gelten die Optionen von `run` außer `on_event`. Nur `run.completed` enthält das endgültige `event["result"]`. Beim Schließen des Iterators werden offene Arbeiten abgebrochen. Siehe [Fortschrittsbeispiel](providers/README.md#progress-and-independent-review).

## Agent.handle

Geben Sie nach Installation von Starlette in einer authentifizierten POST-Route `await agent.handle(request, context=shop)` zurück. Senden Sie ein JSON-Objekt mit genau einer Zeichenfolge `message`. Der Adapter lehnt Anfragen mit mehr als 1 MiB Nutzdaten oder zusätzlichen Feldern ab. Wählen Sie SSE mit `Accept: text/event-stream`. Nur das letzte Ereignis enthält die Antwort.

Übergeben Sie für ein typisiertes Ergebnis `output` und eine synchrone Funktion `serialize`, die ein öffentliches Dictionary auswählt. Das [Bestandsbeispiel](../../examples/python/screen.py) zeigt dieselbe Bestandskarte in beiden Formaten. Übergeben Sie zur Entwurfsanzeige `serialize_proposal=lambda draft: draft["args"]` nur bei ausschließlich öffentlichen Argumenten. Wählen Sie andernfalls einzelne Felder aus. Standardmäßig verlassen keine Entwurfswerte den Server. Der Host übernimmt Authentifizierung, Ratenbegrenzung und anwendungsspezifisches Parsen. Verwenden Sie für eigene Anfrageformate direkt `run` oder `run_streamed`.

## Ergebnis

Überprüfen Sie `result.status`, bevor Sie `result.text` anzeigen. Eine ausstehende Bestätigung hat den Status `interrupted` und `finish_reason` von `confirmation_required`. Für Fehler prüfen Sie `finish_reason`, `error_code` und `retry_after_ms`. Verwenden Sie `run_id`, um das Ergebnis mit Fortschrittsereignissen zu korrelieren.

Lesen Sie `input_tokens`, `output_tokens`, `total_tokens` und `cost` aus `result.usage`. Ein fehlender Wert (`None`) bedeutet, dass der Betrag unbekannt ist.

Jeder Eintrag in `result.usage.calls` enthält die Phase, die Tokenzahl und, sofern bekannt, den USD-Betrag als Dezimalzeichenfolge. `result.trace` enthält die Laufzeitereignisse in ihrer Reihenfolge. Behalten Sie diese Daten auf dem Server.
