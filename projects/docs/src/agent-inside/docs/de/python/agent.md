---
title: "Agent · Python"
sourceRevision: 8b3241ffdd1375c2d44557e6702cf7989efd95f4ed4400b31d3792ceb6519778
---

Ein Agent ermöglicht einem Modell, Ihre Tools aufzurufen. Hier entnimmt das Modell die Gästezahl der Frage und `tables` liefert die verfügbaren Zeiten.

## Agent()

Setzen Sie `OPENAI_API_KEY` auf dem Server. Die Ausführung dieses Beispiels sendet kostenpflichtige Anfragen.

```sh
python -m pip install agent-inside openai
```

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside.providers import create_openai
from agent_inside import Agent, tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        result = await agent.run("Which times are available for four tonight?")
        if result.status == "completed":
            print(result.output)

asyncio.run(main())
```

Die Antwort sollte 19:00 und 20:00 enthalten.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `model` | [Chatmodell](models.md) | Ja | — | Antwort erzeugen oder Aufrufe vorschlagen. |
| `tools` | Sequenz dekorierter Funktionen | Nein | Leer | Nur benötigte Vorgänge registrieren. |
| `reviewer` | [Prüfer](models.md#choose-a-separate-reviewer) | Nein | Chatmodell | Vorgeschlagene Aufrufe prüfen. |
| `version` | string | Bei Aktionen | Keine | Gespeicherten Vertrag identifizieren. |
| `logger` | [Logger](../guides/context.md#observing-calls) | Nein | Keine | Diagnosen protokollieren. |

<a id="async-run"></a>

## async agent.run()

Übergeben Sie eine Frage und die Optionen als Schlüsselwortargumente. [Kontext und Verlauf](../guides/context.md) zeigt, was das Modell sieht.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `question` | string | Runde mit Frage | — | Nutzernachricht. |
| `context` | Von der App festgelegt | Bei Bedarf der Tools | Keine | Aktuelle Rechte und Dienste übergeben. |
| `storage` | [Thread-Speicher](approval.md#thread-storage) | Aktionen oder gespeicherte Threads | Keine | Runden für den aktuellen Aufrufer speichern. |
| `thread_id` | UUID als Zeichenkette | Folgefrage | Neuer Thread mit Speicher | Gespeichertes Gespräch fortsetzen. |
| `prior` | Zeichenkettenpaare | Nein | Leer | Fragen und Antworten für die erste Runde vorgeben. |
| `instructions` | string | Nein | Keine | Vertrauenswürdige App-Vorgaben für diese Runde. |
| `ephemeral` | JSON-Objekt | Nein | Keine | Für das Modell sichtbare Fakten dieser Runde. |
| `files` | [Anhänge](inputs.md#files) | Nein | Leer | Dateien der Reihe nach senden. |
| `output` | Python-Typ | Nein | Text | Eine [typisierte Antwort](inputs.md#output) anfordern. |
| `on_progress` | Callback | Nein | Keine | `generate`, `review` oder `read` empfangen. |
| `token_budget` | Ganzzahl | Nein | Kein eigenes Budget | Tokens für Generierung und Prüfung begrenzen. |
| `preview` | Boolescher Wert | Nein | `True` | Menschliche Freigabe verlangen. Nur der Host darf dies ändern. |
| `approval_timeout_ms` | Ganzzahl | Nein | 900000 | Positive Gültigkeitsdauer pro Angebot in Millisekunden. |

### Entscheidungen

Lassen Sie die Frage weg. Übergeben Sie nur diese Felder, denselben eingeschränkten `storage` und aktuellen `context`. Siehe [Freigabe und Wiederherstellung](#approval-and-recovery).

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `action_id` | string | Ja | — | ID des angezeigten Angebots verwenden. |
| `action` | string | Ja | — | Nach der Auswahl `approve` oder `reject` senden. |

### Ergebnis

Bestimmen Sie anhand von `result.status` den nächsten Schritt der App.

| Status | Vorgehen |
| --- | --- |
| `completed` | Lesen Sie die Textantwort oder typisierte Antwort aus `result.output`. |
| `pending` | Zeigen Sie das Angebot und bitten Sie auch bei geänderten Bedingungen um eine Entscheidung. |
| `executed` | Zeigen Sie die öffentliche Bestätigung aus `output` und laden Sie den Datensatz neu. |
| `rejected` | Die Person hat abgelehnt. Lassen Sie den Datensatz unverändert. |
| `not_executed` | Der Dienst bestätigt, dass nichts geschrieben wurde. Aktualisieren Sie die Daten vor einem Änderungsvorschlag. |
| `outcome_unknown` | [Prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie es erneut versuchen. |

| Eigenschaft | Typ | Wann verfügbar |
| --- | --- | --- |
| `status` | string | Immer. Siehe die sechs Statuswerte oben. |
| `thread_id` | string | Wenn eine Thread-ID zum Speichern zurückgegeben wird. |
| `output` | Text oder typisierte Antwort | `completed` liefert die Antwort. `executed`, `rejected` und `not_executed` liefern den Belegtext. |
| `action_id` | string | Offenes Angebot oder Beleg. |
| `tool_id` | string | Nur bei offenem Angebot. Kennzeichnet die Aktionsdefinition. |
| `summary` | string | Nur bei offenem Angebot. |
| `changes` | Objekt | Nur bei offenem Angebot. |
| `warnings` | Liste von Zeichenketten | Optional bei offenem Angebot. |
| `expires_at` | Ganzzahl | Nur bei offenem Angebot. Unix-Zeit in Millisekunden. |

Fangen Sie `AgentError` aus `agent_inside` ab und prüfen Sie `reason` und `limit_reason`. Anwendungsausnahmen werden separat weitergereicht. [Wählen Sie einen Wiederherstellungsschritt](../guides/recovery.md#stopped-turns), bevor Sie einen Schreibvorgang wiederholen.

<a id="thread"></a>

## Folgefragen

Übergeben Sie `storage` zum Speichern des Gesprächs einschließlich reiner Leserunden. Lassen Sie `thread_id` zu Beginn weg. Übergeben Sie bei Folgefragen die in `thread_id` zurückgegebene UUID. Beschränken Sie den Speicher bei jedem Aufruf auf den authentifizierten Nutzer und die Ressource. Ein gemeinsamer Agent ist nur sicher, wenn Tools und Kontext diese Grenzen ebenfalls einhalten.

```python
first = await agent.run("Which times are available for four tonight?", storage=storage)
if first.thread_id:
    next_turn = await agent.run("What about six?", thread_id=first.thread_id, storage=storage)
    print(next_turn.output)
```

Lassen Sie `storage` bei einer einzelnen Leserunde weg. Verwaltet die App bereits den Verlauf, übergeben Sie Frage-Antwort-Paare als `prior`. Diese gelten nur für die erste Runde. Mit Speicher sichert das SDK die neue Frage und Antwort, ohne die übergebenen Paare in den Thread zu kopieren. Eine Folgefrage mit `thread_id` liest den eigenen Verlauf und akzeptiert kein `prior`.

## Freigabe und Wiederherstellung

Verwenden Sie den [mit Ihrer Buchungsaktion konfigurierten Agenten](approval.md#request-approval-from-chat). Die App liefert den `context` des authentifizierten Gastes und den eingeschränkten `storage`.

```python
initial = await agent.run("Change my booking to four.", context=context, storage=storage)
```

Steht `initial.status` auf `pending`, benötigt die App eine Entscheidung. Zeigen Sie Ziel, Änderungen, Warnungen und Ablaufzeit an und speichern Sie Thread- und Aktions-ID zur Wiederherstellung. Warten Sie, bis der Gast **Genehmigen** oder **Ablehnen** wählt. Beim Schließen des Dialogs bleibt das Angebot offen.

[Senden Sie nach der Auswahl die Entscheidung](approval.md#confirm-or-decline) mit erneuertem Zugriff auf dieselbe Buchung. Verwenden Sie `agent.run(action_id=action_id, action=action, context=context, storage=storage)`. Bei geänderten Bedingungen zeigen Sie das neue Angebot und warten auf eine neue Entscheidung. Nur `executed` bestätigt den Schreibvorgang.

Verwenden Sie `agent.run(question, thread_id=thread_id, context=context, storage=storage)` für Folgefragen und `await agent.restore(thread_id, context=context, storage=storage)` zur Wiederherstellung.

Die Wiederherstellung benötigt nur Thread-ID, `context` und `storage`. Sie liefert das aktuelle Angebot, den Beleg, ein unbekanntes Ergebnis oder bei fehlendem Vorgang `None`.

Bei ungewissem Ergebnis [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

Verwenden Sie einen [HTTP-Endpunkt](../guides/http.md) für Chat, Freigabe und Wiederherstellung. Entscheidungen und Wiederherstellung erfolgen ohne Modellaufrufe.

`await agent.handle(scope, receive, send, context=context, storage=storage)` sendet die Antwort und gibt `None` zurück.

| Erforderliches ASGI-Argument | Typ | Zweck |
| --- | --- | --- |
| `scope` | Dictionary | Metadaten der HTTP-Anfrage. |
| `receive` | Asynchrones Aufrufobjekt | Anfrageereignisse lesen. |
| `send` | Asynchrones Aufrufobjekt | Antwortereignisse senden. |

Die Hostoptionen sind `context`, `storage`, `instructions`, `ephemeral`, `token_budget`, `preview` und `approval_timeout_ms` mit [denselben Standardwerten wie bei einer Frage](#async-run).

[Python-Referenz](../reference/python.md#agent) · [Kontext und Verlauf](../guides/context.md) · [Dateien und typisierte Antworten](inputs.md)
