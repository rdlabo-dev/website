---
title: "Python · Schnellstart"
sourceRevision: ecb61c360ac6310c377f5416f1cdaaab53889c655244348449a889decafd6b79
---

Definieren Sie ein Tool einmal und rufen Sie es direkt, über einen Chatagenten oder über einen MCP-Server auf. Alle drei Wege nutzen dieselbe Berechtigungsprüfung und dieselben Freigaberegeln.

## 1. Ein Tool erstellen

`@tool()` macht eine Python-Funktion für Agenten und MCP-Clients verfügbar. Das SDK prüft Argumente und Ergebnis anhand der Parameter- und Rückgabeannotationen.

Hier berechnet ein Restaurant `$50` pro Gast. Das Beispiel ändert eine Buchung im Arbeitsspeicher ohne Modell oder API-Schlüssel von zwei auf vier Gäste.

```sh
python -m pip install agent-inside
```

<!-- quickstart python -->

```python
from agent_inside import tool

booking = {"guests": 2}

def total(guests: int) -> int:
    return guests * 50

@tool(
    id="booking.update",
)
def update_booking(guests: int) -> str:
    """Change the number of guests on my booking."""
    booking["guests"] = guests
    return f"${total(guests)}"

result = update_booking(4)
print(result)  # $200
```

Der Aufruf von `update_booking` ändert die Buchung sofort und liefert `$200`. Die nächsten beiden Schritte ergänzen eine Berechtigungsprüfung und die Möglichkeit zur Preiskontrolle.

## 2. Zugriff mit `enabled` steuern

Mit `enabled` legen Sie fest, wer ein Tool ausführen darf. Beim Aufruf kann Ihre App die ID oder Rechte des angemeldeten Nutzers in `context` übergeben. Das SDK ruft `enabled` mit diesem Kontext auf.

```diff
  @tool(
      id="booking.update",
+     enabled=lambda guest: guest.can_change,
  )
- def update_booking(guests: int) -> str:
+ def update_booking(guests: int, *, context) -> str:
```

Geben Sie `True` zum Zulassen oder `False` zum Ablehnen des Aufrufs zurück. Hier hat die App die Berechtigung des Gastes bereits geprüft und in `context.can_change` gespeichert.

```diff
- result = update_booking(4)
+ result = update_booking(4, context=context)
```

Ist `can_change` gleich `False`, löst der direkte Aufruf vor der Buchungsänderung `PermissionError: Access denied` aus.

## 3. Änderung in der Vorschau anzeigen

Auch ein zur Änderung berechtigter Gast möchte vielleicht den Preis prüfen. Ergänzen Sie `preview`, damit die Änderung auf seine Freigabe wartet.

```diff
+ def preview(guests, *, context):
+     return {
+         "revision": str(booking["guests"]),
+         "summary": "Change my booking?",
+         "changes": {"guests": guests, "total": total(guests)},
+     }

  @tool(
      id="booking.update",
      enabled=lambda guest: guest.can_change,
+     preview=preview,
  )
```

Geben Sie zur Prüfung durch den Gast eine kurze `summary` und die vorgeschlagenen `changes` zurück. Das SDK erkennt Buchungsänderungen anhand der privaten `revision`. Hier kann sich nur die Gästezahl ändern. Jedes folgende Beispiel beginnt mit der ursprünglichen Buchung für zwei.

| | Aktuell | Vorgeschlagen |
| --- | ---: | ---: |
| Gäste | 2 | 4 |
| Gesamt | $100 | $200 |

Nehmen Sie bei einer echten Buchung alle angebotsrelevanten Bedingungen in die Revision auf. [Prüfen Sie diese beim Speichern erneut](approval.md#define-an-action) und schreiben Sie höchstens einmal pro Aktions-ID.

## 4. Das Tool direkt aufrufen

Ein Formular kann die Gästezahl direkt an `update_booking` übergeben. Bei aktiviertem `preview` verwendet das SDK einen [auf diesen Gast beschränkten `storage`](approval.md#thread-storage), um das Angebot bis zur Entscheidung zu speichern.

```python
result = await update_booking(4, context=context, storage=storage)
```

Steht `result.status` auf `pending`, gilt die Buchung weiterhin für zwei Personen. Zeigen Sie `result.summary`, `result.changes`, etwaige Warnungen und die Ablaufzeit an. Wählt der Gast „Genehmigen“, übergeben Sie die `action_id` des angezeigten Angebots derselben Funktion.

```python
result = await update_booking(
    action_id=result.action_id, action="approve", context=context, storage=storage
)
```

Verwenden Sie bei Ablehnung `reject`. Steht `result.status` wieder auf `pending`, zeigen Sie das neue Angebot und warten Sie auf eine neue Entscheidung mit der neuen `action_id`. Nur `executed` bestätigt die Änderung.

## 5. Das Tool im Chat verwenden

Registrieren Sie `update_booking` in `tools`, damit das [Chatmodell](agent.md) aus einer Nachricht eine Gästezahl vorschlagen kann. Ihre App liefert weiterhin `context` und `storage`. Verwenden Sie beim erneuten Öffnen gespeicherter Angebote dieselbe `version`.

```python
from agent_inside import Agent

agent = Agent(model, tools=[update_booking], version="booking-v1")
result = await agent.run("Change my booking to four.", context=context, storage=storage)
```

[Im Playground ausprobieren](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval&sdk=py). Wählen Sie beim Angebot über `$200` „Genehmigen“. Die Demo erhöht den Preis auf `$220`, kurz bevor das SDK das Angebot erneut prüft.

Tool und Argumente bleiben unverändert. Der neue Preis braucht eine Freigabe, da der Gast `$200` zugestimmt hat. Die Zahl der Schreibvorgänge bleibt bei 0, bis der Gast „Genehmigen $220“ wählt.

## 6. Das Tool über MCP anbieten

Registrieren Sie dasselbe Tool auf einem [MCP-Server](mcp.md#approve-a-change-in-the-host), damit ein Client eine Buchungsänderung anfordern kann. Der Client liefert die Gästezahl. Ihre App behält die Kontrolle über die Freigabe.

```python
from agent_inside.mcp import create_mcp_server

server = create_mcp_server(
    "restaurant", version="booking-v1", tools=[update_booking],
    storage=storage_for, approve=confirm_booking_change,
    context=authenticated_guest, allowed_hosts=["example.org"],
)
```

Ihre App stellt die Callbacks bereit. `authenticated_guest` identifiziert den Aufrufer, `storage_for` wählt dessen Speicher und `confirm_booking_change` bittet den Gast um Freigabe oder Ablehnung.

[Tooloptionen](tools.md) · [Freigabe und Speicher](approval.md) · [Unterstützte Laufzeitumgebungen](../README.md#runtime-support)
