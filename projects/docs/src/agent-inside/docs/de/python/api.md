---
title: "Python Agent API"
sourceRevision: cdf7d02809a5397b2a84f29dd19529a1e6d6d0cb5cfb80ef0df93f2035b748ba
---

Ein lauffähiges Beispiel finden Sie unter [Freie Tische suchen](README.md#ask-about-a-table).

## Agent

```python
from agent_inside import Agent

agent = Agent(model, reviewer=None, tools=(), actions=(), proposals=(),
              approve=None, contract_version=None, enabled=None, storage=None)
```

Nur `model` kann als Positionsargument übergeben werden. Übergeben Sie ein [Chat Completions-Modell](providers/README.md) oder einen [eigenen Anbieter](providers/README.md#implement-the-provider). Das Modell überprüft die Vorschläge standardmäßig. Übergeben Sie `reviewer`, um einen separaten Anbieter zu verwenden. `Agent(None)` kann ein Journal ohne Inferenz wieder aufnehmen und löst einen `TypeError` aus, wenn eine Generierung erforderlich ist.

- `tools` registriert [Lesefunktionen](tools.md). Binden Sie jeden an die autorisierten Dienste des Aufrufers.
- `enabled(name, context)` kann synchron oder asynchron sein. Geben Sie ausdrücklich `True` zurück, um das Tool anzubieten und den Aufruf zu erlauben. Prüfen Sie den Zugriff auf den konkreten Datensatz im Handler.
- `actions` registriert Schreibvorgänge, `proposals` registriert [Entwürfe](tools.md#draft-a-change). Die Namen müssen über alle Sammlungen hinweg eindeutig sein.
- `storage` ermöglicht [dauerhafte Threads](conversations.md#recover-after-a-restart) mit Sperren durch den Host.
- `approve(name, args)` muss `True` zurückgeben, damit ein unversionierter Schreibvorgang ausgeführt werden kann.
- Wenn `contract_version` auf eine nicht leere Zeichenfolge gesetzt ist, nimmt jede Aktion ein Keyword-only `expected_version`. Verwenden Sie [`approve(pending)` und ein Journal](confirmation.md), um die genaue Vorschau zu überprüfen.

## authorized_tools

`authorized_tools(requirements, *, current, scopes)` wählt Funktionen aus einer Zuordnung von Callables zu nicht leeren Berechtigungslisten aus. Der Aufrufer muss alle erforderlichen berechtigungen sowohl in den aktuellen mitgliedschafts- als auch in den anmeldebereichen haben. Verwenden Sie das Ergebnis für `Agent(..., tools=...)` oder [MCP Server](mcp.md).

## Agent.run

```python
result = await agent.run(question, context=None, output=None, max_steps=5, routing=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

Eine Frage als Text stellen. Alle anderen Argumente sind Keyword-only.

| Option | Zweck |
| --- | --- |
| `context` | Hostdienste für diese Ausführung. Ein nur per Schlüsselwort übergebbarer Parameter `context` eines Tools, einer Vorschau oder eines Freigabe-Callbacks erhält diesen Wert. |
| `output` | Ein [öffentlicher Ergebnistyp](tools.md#validate-a-read-result) für die endgültige Modellantwort. |
| `prior` | Liefern Sie frühere `(question, answer)`-Paare aus diesem Gespräch. |
| `max_steps`, `max_tokens`, `max_parallel_reads` | Begrenzen Sie Schritte, Token-Nutzung und gleichzeitige Lesevorgänge. Token Accounting erfordert gemessene Anbieter. |
| `routing`, `steering` | Konfigurieren Sie Modellauswahl oder Lieferkorrekturen während eines Laufs. Siehe [Bindungsprotokoll](../../runtime/README.md#use-the-installed-python-wheel). |
| `operation`, `journal` | Verwenden Sie die gleiche Operations-ID und das Journal in [Wiederherstellen einer verlorenen Antwort](../../runtime/README.md#recover-a-lost-write-response) wieder. |
| `budget` | Reservieren und begleichen Sie Gebühren gegen einen [Anwendungskonto](../../runtime/README.md#reserve-and-settle-a-private-test-account). |
| `on_event`, `run_id` | Beobachten Sie den Fortschritt und korrelieren Sie Ereignisse. Eine Run ID identifiziert einen Aufruf. Verwenden Sie `operation` für Write Recovery. |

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

## Agent.stream

Iterieren Sie mit `async for event in agent.stream(question, **options)`. Verwenden Sie die gleichen Optionen wie `run` außer `on_event`. Nur `run.completed` trägt das letzte `event["result"]`. Das Schließen des Iterators storniert unvollendete Arbeit. Siehe [Fortschrittsbeispiel](providers/README.md#progress-and-independent-review).

## Agent.handle

Geben Sie nach Installation von Starlette in einer authentifizierten POST-Route `await agent.handle(request, context=shop)` zurück. Senden Sie ein JSON-Objekt mit genau einer Zeichenfolge `message`. Der Adapter lehnt Anfragen mit mehr als 1 MiB Nutzdaten oder zusätzlichen Feldern ab. Wählen Sie SSE mit `Accept: text/event-stream`. Nur das letzte Ereignis enthält die Antwort.

Übergeben Sie für ein typisiertes Ergebnis `output` und eine synchrone Funktion `serialize`, die ein öffentliches Dictionary auswählt. Das [Inventarbeispiel](../../examples/python/screen.py) zeigt dieselbe Bestandskarte in beiden Formaten. Übergeben Sie zur Anzeige eines Entwurfs `serialize_proposal=lambda draft: draft["args"]` nur, wenn alle Argumente öffentlich sind. Wählen Sie sonst einzelne Felder aus. Standardmäßig verlassen keine Entwurfswerte den Server. Der Host übernimmt Authentifizierung, Ratenbegrenzung und anwendungsspezifisches Einlesen der Anfrage. Verwenden Sie für eigene Anfrageformate direkt `run` oder `stream`.

## Ergebnis

Überprüfen Sie `result.status`, bevor Sie `result.text` anzeigen. Eine ausstehende Bestätigung hat den Status `interrupted` und `finish_reason` von `confirmation_required`. Für Fehler prüfen Sie `finish_reason`, `error_code` und `retry_after_ms`. Verwenden Sie `run_id`, um das Ergebnis mit Fortschrittsereignissen zu korrelieren.

Lesen Sie `input_tokens`, `output_tokens`, `total_tokens` und `cost` aus `result.usage`. Ein fehlender Wert (`None`) bedeutet, dass der Betrag unbekannt ist.

Jeder Eintrag in `result.usage.calls` enthält die Phase, die Tokenzahl und, sofern bekannt, den USD-Betrag als Dezimalzeichenfolge. `result.trace` enthält die Laufzeitereignisse in ihrer Reihenfolge. Behalten Sie diese Daten auf dem Server.
