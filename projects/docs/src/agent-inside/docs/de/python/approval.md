---
title: "Freigabe (Python)"
sourceRevision: da2584adac911d198293eff3bebde70d2842eb6d3dbd9614f3c5072cf504a40b
---

Fragt ein Nutzer „Was würde es für vier kosten?“, sollte der Agent die Buchung nicht auf vier Gäste ändern.

Was aber, wenn er ausdrücklich sagt „Ändern Sie meine Buchung auf vier Gäste“?

Verdoppelt sich der Preis von 100 auf 200 $, möchte er vielleicht vor der Entscheidung den neuen Preis sehen.

Agent Inside kann vor dem Toolaufruf pausieren und die Freigabe des Nutzers einholen.

> Buchung B42 für heute Abend ändern?
> - Gäste 2 → 4
> - Gesamtpreis 100 $ → 200 $
>
> Genehmigen oder ablehnen

Bei Freigabe des Vorschlags prüft Agent Inside den Preis erneut. Ist er von 200 auf 220 $ gestiegen, liefert das SDK einen neuen Vorschlag zur Freigabe. Bis zur Zustimmung zum neuen Gesamtpreis bleibt es bei zwei Gästen.

Hier erfahren Sie, wie Sie die Änderung der Gästezahl freigeben lassen und den Vorgang zu den genehmigten Bedingungen fortsetzen.

[Preisänderung und zweite Freigabe ohne API-Schlüssel testen](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval&sdk=py)

## Vor der Toolausführung eine Freigabe anfordern

Ergänzen Sie das Tool um einen Callback `preview`, um vor der Buchungsänderung eine Freigabe anzufordern.

Das Tool trennt die Vorbereitung des Vorschlags von der Umsetzung der freigegebenen Änderung.

| Schritt | Zweck | Buchung von zwei auf vier Gäste ändern |
| --- | --- | --- |
| `preview` | Vorschlag für den Nutzer vorbereiten | Preisanstieg von 100 auf 200 $ zeigen und Buchung für zwei beibehalten |
| Funktionskörper | Freigegebene Änderung umsetzen | Freigegebene Bedingungen erneut prüfen und Buchung auf vier Gäste ändern |

### Änderung in der Vorschau anzeigen

B42 ist für zwei Gäste zu je 50 $ gebucht. Ihre App ermittelt die Buchung und prüft die Nutzerrechte. Übergeben Sie beides in den Feldern `booking` und `permission` von `Context`.

```python id=approval-booking
from dataclasses import dataclass
from typing import Literal

@dataclass
class Booking:
    id: str
    guests: int
    total: int
    price: int

@dataclass
class Context:
    booking: Booking
    permission: Literal["none", "readonly", "readwrite"]

booking = Booking(id="B42", guests=2, total=100, price=50)
```

Definieren Sie zuerst `quote()` zur Berechnung des neuen Gesamtpreises. Die Funktion liefert ein Dictionary mit drei Schlüsseln.

| Schlüssel | Zweck |
| --- | --- |
| `summary` | Kurze Beschreibung des Vorschlags für den Bestätigungsdialog |
| `changes` | Gästezahl und Preis vor und nach der vorgeschlagenen Änderung |
| `revision` | Zeichenkette aus Buchungs-ID sowie alter und neuer Gästezahl und Gesamtsumme. Die ID unterscheidet Buchungen mit gleicher Gästezahl und gleichem Preis |

```python id=approval-quote
def quote(booking: Booking, guests: int):
    total = guests * booking.price
    return {
        "revision": f"{booking.id}:{booking.guests}:{booking.total}:{guests}:{total}",
        "summary": f"Change booking {booking.id} for tonight?",
        "changes": {
            "guests": {"before": booking.guests, "after": guests},
            "total": {"before": booking.total, "after": total},
        },
    }
```

Prüfen Sie das Angebot für vier Gäste.

```python id=approval-inspect-quote
import json

print(json.dumps(quote(booking, 4), ensure_ascii=False, indent=2))
```

```json id=approval-quote-result
{
  "revision": "B42:2:100:4:200",
  "summary": "Change booking B42 for tonight?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "total": { "before": 100, "after": 200 }
  }
}
```

Der erste Dialog liest die Frage aus dem Schlüssel `summary` und Gästezahlen und Gesamtpreise aus `changes`.

### Freigegebene Änderung umsetzen

Definieren Sie `update_booking` zum Ändern der Gästezahl. Geben Sie zu einem Callback `preview` auch eine stabile `id` für das Tool an.

```python id=approval-update-booking
from typing import Annotated, TypedDict
from pydantic import Field
from agent_inside import VersionConflictError, memory_storage, tool

type Guests = Annotated[int, Field(ge=1, le=4)]

class Receipt(TypedDict):
    status: Literal["completed"]
    text: str

def preview(guests: Guests, *, context: Context):
    return quote(context.booking, guests)

@tool(id="booking.update", enabled=lambda context: context.permission == "readwrite", preview=preview)
def update_booking(guests: Guests, *, context: Context, revision: str, action_id: str) -> Receipt:
    """Change the guest count on a booking."""
    if not revision or not action_id or context.permission != "readwrite":
        raise PermissionError("Approval and write access required")
    booking = context.booking
    current = quote(booking, guests)
    if revision != current["revision"]:
        raise VersionConflictError()
    booking.guests = guests
    booking.total = current["changes"]["total"]["after"]
    return {"status": "completed", "text": f"Guest count updated to {guests}. The total is ${booking.total}."}
```

Wenn das Restaurant keinen Platz für vier Personen hat, lösen Sie in `preview` einen Anwendungsfehler aus. Bei einem direkten Aufruf oder über `agent.run()` wird der Fehler weitergegeben. HTTP und MCP blenden die Details der Ausnahme aus. Schlägt bereits die erste Prüfung fehl, wird kein Vorschlag gespeichert. Schlägt sie bei der Freigabe fehl, bleibt die Buchung unverändert und der ursprüngliche Vorschlag bleibt offen.

Bei Freigabe ruft das SDK `preview` erneut auf und vergleicht `revision` mit dem ursprünglichen Wert. Da sich der Preis unmittelbar danach noch ändern kann, ruft der Funktionskörper `quote()` vor dem Speichern erneut auf.

| Prüfzeitpunkt | Bei geänderten Bedingungen |
| --- | --- |
| In `preview` bei Freigabe | Das SDK liefert einen neuen Vorschlag mit Status `pending`. Freigabe erneut anfordern |
| Im Funktionskörper direkt vor dem Speichern | Die App stoppt die Änderung und meldet `VersionConflictError`. Das SDK liefert dem Aufrufer `not_executed` |

Führen Sie die Prüfung von Verfügbarkeit und Preis zusammen mit dem Schreibvorgang als atomare Operation aus, auch bei `preview=False`. Melden Sie `VersionConflictError` nur, wenn sicher nichts geschrieben wurde. Ein direkter Aufruf mit sofortiger Ausführung (`preview=False`) reicht die Ausnahme an Ihre App weiter. Könnte der Schreibvorgang erfolgreich gewesen sein, prüfen Sie vor einem erneuten Versuch den ursprünglichen Vorgang.

## Preisänderung testen

Prüfen Sie mit Assertions, dass die Buchung bis zur Freigabe des neuen Preises unverändert bleibt. Führen Sie Beispiele mit `await` in einer asynchronen Funktion aus.

### Schreibzugriff prüfen

Rufen Sie `update_booking` direkt als Nutzer mit reinem Lesezugriff auf.

```python id=approval-test-permissions
storage = memory_storage()
reader: Context = Context(booking, "readonly")
try:
    await update_booking(4, context=reader, storage=storage)
except PermissionError:
    pass
else:
    raise AssertionError("A read-only user was able to request a change")
assert (booking.guests, booking.total) == (2, 100)
```

Mit der Berechtigung `readonly` löst der Aufruf `PermissionError: Access denied` aus. Es entsteht kein Vorschlag und die Buchung bleibt unverändert.

### Bei Preisänderung erneut fragen

Rufen Sie nun `update_booking` für vier Gäste mit Schreibrechten auf. Der Status `pending` bedeutet, dass das Tool auf die Entscheidung wartet. Die Buchung gilt weiterhin für zwei.

```python id=approval-propose
context: Context = Context(booking, "readwrite")
initial = await update_booking(4, context=context, storage=storage)
assert initial.status == "pending"
assert (booking.guests, booking.total) == (2, 100)
print(initial.changes)  # Total $100 → $200
```

Angenommen, der Preis pro Gast steigt beim Lesen des 200-$-Vorschlags von 50 auf 55 $. Simulieren Sie die Auswahl „Genehmigen“ durch Übergabe der `action_id` des sichtbaren Vorschlags.

```python id=approval-reprice
booking.price = 55
revised = await update_booking(
    action_id=initial.action_id, action="approve", context=context, storage=storage,
)
assert revised.status == "pending"
assert revised.action_id != initial.action_id
assert (booking.guests, booking.total) == (2, 100)
print(revised.changes)  # Total $100 → $220
```

Der Status ist erneut `pending`. Der neue Vorschlag hat eine andere ID und die ursprüngliche Buchung bleibt unverändert.

### Genehmigen oder ablehnen

Zeigen Sie den neuen Preis. Bei Zustimmung übergeben Sie diesmal `revised.action_id`.

```python id=approval-approve
result = await update_booking(
    action_id=revised.action_id, action="approve", context=context, storage=storage,
)
assert result.status == "executed"
assert (booking.guests, booking.total) == (4, 220)
```

Ersetzen Sie zum Test der Ablehnung die letzte Freigabe durch den folgenden Code und starten Sie das Beispiel von vorn.

```python id=approval-reject
result = await update_booking(
    action_id=revised.action_id, action="reject", context=context, storage=storage,
)
assert result.status == "rejected"
assert (booking.guests, booking.total) == (2, 100)
```

Vergleichen Sie bei jedem Schritt den Vorschlag mit dem tatsächlichen Buchungspreis. Die letzten beiden Zeilen zeigen die möglichen Ergebnisse für den Vorschlag über 220 $.

| Nutzeraktion | Status | Gebuchte Gäste | Buchungspreis | Vorgeschlagener Gesamtpreis |
| --- | --- | ---: | ---: | ---: |
| Vor Änderungen | — | 2 | $100 | — |
| Änderung auf vier Gäste anfordern | `pending` | 2 | $100 | $200 |
| Vorschlag über 200 $ nach Preisanstieg genehmigen | `pending` | 2 | $100 | $220 |
| Vorschlag über 220 $ genehmigen | `executed` | 4 | $220 | — |
| Vorschlag über 220 $ ablehnen | `rejected` | 2 | $100 | — |

## Freigabe in Ihrer App anfordern

Nutzen Sie das direkt aufgerufene Tool `update_booking` auch in einem [bestehenden Formular](#request-approval-in-a-form), [KI-Chat](#request-approval-in-chat) oder [MCP-Server](#request-approval-over-mcp).

Das Tool berechnet bereits den neuen Preis und prüft die freigegebenen Bedingungen. Jede Oberfläche muss den Vorschlag anzeigen und die Entscheidung ans Tool zurückgeben können.

Testen Sie jedes Beispiel einzeln ab der [Definition von `update_booking`](#ask-for-approval-before-running-a-tool). Setzen Sie die Buchung nach dem Preistest auf zwei Gäste zu je 50 $, insgesamt 100 $, zurück.

### Bestätigungsdialog erstellen

Kennzeichnen Sie bei Status `pending` die Buchung auf dem Bildschirm und zeigen Sie mit `summary` und `changes` den Dialog aus der Einführung. Zeigen Sie vorhandene `warnings` an und wandeln Sie `expires_at` in Datum und Uhrzeit um, damit der Ablaufzeitpunkt erkennbar ist.

Dialog und Tool verwenden unterschiedliche Werte zur Identifizierung des Vorschlags und Prüfung seiner Bedingungen.

| Feld | Definition oder Fundort | Was der Wert kennzeichnet |
| --- | --- | --- |
| `id` | Tooldefinition mit `@tool` | Das Tool, hier `booking.update` |
| `tool_id` | Offenes Ergebnis | Tool, das den Vorschlag erstellt hat |
| `thread_id` | Ergebnis | Vorgangsfolge von der Anfrage bis zum Abschluss |
| `action_id` | Offenes Ergebnis | Konkreter angezeigter Vorschlag |
| `revision` | Von `preview` zurückgegeben und an den Funktionskörper übergeben | Buchung und freizugebende Bedingungen |

Ein Ersatzvorschlag erhält auch im selben Thread eine neue `action_id`. Das an die Oberfläche übergebene offene Ergebnis enthält kein `revision`.

Prüfen Sie bei jedem Lesen und Schreiben den Buchungszugriff des authentifizierten Nutzers. Speichern Sie vor dem Öffnen des Dialogs Thread-ID und ID des angezeigten Vorschlags in seiner Sitzung. Beim Schließen ohne Entscheidung bleibt der Vorschlag offen.

Nutzen Sie bei mehreren Anfragen [dauerhaften Speicher](storage.md#choose-a-storage-format). Erstellen Sie `context` bei jeder Anfrage aus den aktuellen Rechten des authentifizierten Nutzers und der Zielbuchung neu.

### Freigabe im Formular anfordern

Lesen Sie bei „Änderungen prüfen“ die Gästezahl aus dem Formular in `guests` und übergeben Sie sie an `update_booking`. Erstellen Sie Freigabe- und Ablehnungsargumente auf dem Server. Leiten Sie Modellausgaben oder rohe Anfragekörper nie direkt an `update_booking` weiter.

```python id=approval-form-offer
storage = memory_storage()
context: Context = Context(booking, "readwrite")
guests = 4

offer = await update_booking(guests, context=context, storage=storage)
if not offer.thread_id:
    raise ValueError("Missing thread ID")
```

Rufen Sie beim Absenden den gespeicherten Vorschlag `offer` aus der Sitzung ab. Setzen Sie `submitted_action_id` auf die im Formular angezeigte ID und den booleschen Wert `approved` auf die Nutzerentscheidung. Liefert das Tool einen weiteren offenen Vorschlag, ersetzen Sie Vorschlag und ID in der Sitzung, bevor Sie den Dialog aktualisieren.

```python id=approval-form-decision
if offer.status == "pending":
    if submitted_action_id != offer.action_id or not isinstance(approved, bool):
        raise ValueError("Review the current proposal")
    decision = await update_booking(
        action_id=offer.action_id, action="approve" if approved else "reject",
        context=context, storage=storage,
    )
    if decision.status == "pending":
        offer = decision
    print(decision.status)
```

### Freigabe im Chat anfordern

Registrieren Sie `update_booking` beim Chatagenten. Hat ein Tool einen Callback `preview`, benötigt `Agent` eine `version`.

Hier kennzeichnet `booking-v1` den Toolvertrag. Bei der Freigabe gleicht das SDK den Vertrag mit dem der Vorschlagserstellung ab. Die Thread-Version steigt bei jedem Speichern, während `revision` die Angebotsbedingungen wiedergibt.

```python id=approval-chat-agent
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

storage = memory_storage()
context: Context = Context(booking, "readwrite")
client = AsyncOpenAI()
model = create_openai(client)("gpt-4.1")
agent = Agent(model, tools=[update_booking], version="booking-v1")
chat_result = await agent.run("Change my booking to four guests.", context=context, storage=storage)
```

Um [eine verlorene erste Antwort wiederherzustellen](storage.md#recover-a-missing-first-reply), speichern Sie vor dem Senden der Frage eine UUID und übergeben Sie sie als `new_thread_id`. Stellen Sie den Thread mit derselben ID wieder her, bevor Sie eine weitere Anfrage senden. Bei sofortigen Schreibvorgängen über einen Agenten oder MCP übergibt das SDK eine `action_id` ohne `revision`. Suchen Sie bei ungewissem Ausgang den Beleg anhand dieser ID. Direkte Aufrufe mit sofortiger Ausführung erfordern eine eigene Anfrage-ID Ihrer App. Ein Thread kann mehrere Vorgänge enthalten.

Zeigen Sie den Vorschlag nur der entscheidungsberechtigten Person. Registrieren Sie für Fragen wie „Was würde es für vier kosten?“ ein eigenes Lesetool mit derselben Preislogik wie `update_booking`.

Solange der Status `pending` lautet, ruft `decide()` die App-Funktion `confirm_booking_change()` zum Öffnen des Dialogs auf. Sie soll bei Freigabe `True`, bei Ablehnung `False` und beim Schließen ohne Entscheidung `None` liefern.

```python id=approval-chat-decide
async def decide(result, confirm_booking_change):
    while result.status == "pending":
        approved = await confirm_booking_change(result)
        if not isinstance(approved, bool):
            break
        result = await agent.run(
            action_id=result.action_id, action="approve" if approved else "reject",
            context=context, storage=storage,
        )
    return result
```

Übergeben Sie das Ergebnis von `agent.run()` und Ihren Callback `confirm_booking_change()` an `decide()`.

```python id=approval-chat-result
try:
    chat_decision = await decide(chat_result, confirm_booking_change)
    if chat_decision.status == "executed":
        print(chat_decision.output)
finally:
    await client.close()
```

Liefert das Tool erneut `pending`, zeigt der nächste Schleifendurchlauf den neuen Vorschlag. Das Schließen des Dialogs beendet die Schleife ohne Entscheidung.

Das Beispiel wartet im selben Prozess auf die Entscheidung. Trifft sie in einer separaten Anfrage ein, übergeben Sie `agent.run()` einen neuen `context` mit den aktuellen Nutzerrechten.

### Freigabe über MCP anfordern

Ein MCP-Server fragt nur einmal pro Toolaufruf nach einer Entscheidung. Bei Preisänderungen behandelt jede Oberfläche den neuen Vorschlag anders.

| Oberfläche | Bei einer Preisänderung |
| --- | --- |
| Formular | Dialog mit dem neuen Vorschlag von `update_booking` aktualisieren |
| Chat | `decide()` öffnet den Dialog erneut mit dem neuen Vorschlag von `agent.run()` |
| MCP | Der Client erhält einen Toolfehler. Der Host ruft den neuen Vorschlag aus dem ursprünglichen Thread ab und zeigt ihn an |

Übergeben Sie zur Registrierung von `update_booking` auf einem MCP-Server zwei App-Funktionen.

- `storage_for` liefert einen auf den authentifizierten Nutzer und die Zielbuchung beschränkten Speicher.
- `approve` zeigt diesem Nutzer den Vorschlag und liefert bei Freigabe `True` oder bei Ablehnung `False`. Lösen Sie beim Schließen des Dialogs eine Ausnahme aus, um die Entscheidung abzubrechen. Der MCP-Client erhält einen Toolfehler und der Vorschlag bleibt offen.

```python id=approval-mcp-server
from agent_inside.mcp import create_mcp_server

version = "booking-v1"

def create_booking_server(storage_for, approve, authenticated_guest):
    return create_mcp_server(
        "restaurant", version=version, tools=[update_booking],
        storage=storage_for, approve=approve,
        context=authenticated_guest, allowed_hosts=["booking.example.com"],
    )
```

Übergeben Sie beide Funktionen an `create_booking_server()` sowie die Funktion `authenticated_guest`, die für jede authentifizierte Anfrage einen `Context` liefert. Der Callback `approve` erhält `offer` und `context` als Schlüsselwortargumente.

Der Host muss die Entscheidung über eine Oberfläche einholen, die nur der berechtigte Nutzer bedienen kann. Toolargumente oder Angaben des MCP-Clients allein belegen keine Freigabe. Speichern Sie vor dem Öffnen des Dialogs Tool-ID, Serverversion, Thread-ID und Vorschlags-ID für Nutzer und Buchung.

#### Bei geänderten Bedingungen erneut um Freigabe bitten

Verursacht eine Preisänderung einen Toolfehler, liegt der neue Vorschlag bereits im ursprünglichen Thread. Der Host sollte ihn mit `update_booking.restore()` abrufen. Senden Sie `tools/call` nicht erneut.

Übergeben Sie der folgenden Funktion die gespeicherte Thread-ID, nach erneuter Nutzer- und Buchungsprüfung einen neuen `context`, die Speicherauswahl `storage_for` und einen Callback `confirm_offer`. Lassen Sie `confirm_offer` den neuesten Vorschlag zeigen und bei Freigabe `True`, bei Ablehnung `False` oder beim Schließen des Dialogs `None` zurückgeben. Nutzen Sie die `version` des ursprünglichen Servers für Wiederherstellung und Entscheidung.

```python id=approval-mcp-review
async def review_booking(thread_id: str, context: Context, storage_for, confirm_offer):
    access = {"context": context, "storage": storage_for(context), "version": version}
    result = await update_booking.restore(thread_id, **access)
    while result.status == "pending":
        approved = await confirm_offer(result)
        if not isinstance(approved, bool):
            break
        result = await update_booking(
            action_id=result.action_id, action="approve" if approved else "reject", **access,
        )
    return result
```

Lassen Sie `confirm_offer` die neue Vorschlags-ID vor der Anzeige speichern. Beenden Sie beim Schließen des Dialogs den Ablauf ohne Entscheidung. Ergibt eine Entscheidung erneut `pending`, bitten Sie um Prüfung der neuesten Bedingungen. Bei unklarem Ergebnis [prüfen Sie den ursprünglichen Vorgang](#recover-when-no-response-arrives-after-approval).

## Offene Vorschläge verwalten

Kehren Sie zum [Formularbeispiel](#request-approval-in-a-form) direkt nach Anzeige des Vorschlags für vier Gäste zurück.

### Nutzer einen Vorschlag bearbeiten lassen

Der Nutzer möchte nun drei Gäste. Lesen Sie die neue Zahl in `edited_guests`, lehnen Sie den Vorschlag für vier ab und erstellen Sie einen für drei.

```python id=approval-edit
if offer.status == "pending":
    discarded = await update_booking(
        action_id=offer.action_id, action="reject", context=context, storage=storage,
    )
    if discarded.status != "rejected":
        raise RuntimeError("Restore the original thread")
    offer = await update_booking(edited_guests, context=context, storage=storage)
    if not offer.thread_id:
        raise ValueError("Missing thread ID")
```

Ersetzen Sie nach Erstellung des neuen Vorschlags Thread- und Vorschlags-ID in der Sitzung und zeigen Sie den Gesamtpreis für drei an. Bei unklarer Ablehnung prüfen Sie vor einer neuen Anfrage den ursprünglichen Thread.

### Offenen Vorschlag wiederherstellen

Lädt der Nutzer die Seite vor der Entscheidung neu, übergeben Sie die Thread-ID der Sitzung an `update_booking.restore()`. Prüfen Sie die Änderungsberechtigung erneut und nutzen Sie den Speicher dieser Buchung.

```python id=approval-restore
pending_offer = await update_booking.restore(thread_id, context=context, storage=storage)
if pending_offer.status == "pending":
    print(pending_offer.summary, pending_offer.changes)
```

Öffnen Sie bei Status `pending` den Dialog mit der ID des wiederhergestellten Vorschlags erneut.

### Freigabefrist festlegen

Setzen Sie für eine Gültigkeit von nur fünf Minuten `approval_timeout_ms` beim [Erstellen des Vorschlags](#request-approval-in-a-form).

```diff id=approval-timeout
- offer = await update_booking(guests, context=context, storage=storage)
+ offer = await update_booking(guests, context=context, storage=storage, approval_timeout_ms=5 * 60 * 1000)
```

Die Freigabefrist beträgt standardmäßig 15 Minuten.

## Änderungen in einem Buchungsdienst speichern

Bisher änderte das Tool Gästezahl und Gesamtpreis direkt in `booking`. Im echten Betrieb kann während der Prüfung ein anderer Gast den letzten Tisch buchen oder ein Mitarbeiter den Preis ändern.

### Rechte und Bedingungen prüfen

Trotz Freigabe einer Buchung für vier zu 220 $ können beim Speichern nur zwei Plätze übrig sein. Prüfen Sie Verfügbarkeit und Preis aus `preview` unmittelbar vor der Datenbankänderung erneut.

Nehmen Sie in die `revision` aus `quote()` alle freigaberelevanten Bedingungen auf. Neben Buchungs-ID, Gästezahlen und Preisen können das Verfügbarkeit und Gebühren sein. Sperren Sie im Funktionskörper die Buchungs-, Verfügbarkeits- und Preiszeilen und prüfen Sie Schreibrechte und aktuelle Bedingungen in derselben Transaktion.

Ist kein Platz mehr für vier, lassen Sie die Buchung unverändert und melden Sie `VersionConflictError`. Die App erhält `not_executed` und informiert den Nutzer, dass sich die Buchung nicht geändert hat.

Prüfen Sie bei Bedingungen wie „Nur bei voller Erstattung stornieren“ die Bedingung sowohl bei der Vorschlagserstellung als auch direkt vor dem Speichern.

### Doppelte Schreibvorgänge verhindern

Auch bei zweimaliger Auswahl von „Genehmigen“ darf derselbe Vorschlag die Buchung höchstens einmal ändern. Das SDK [prüft die Thread-Version](storage.md#prevent-conflicting-updates), damit nur eine Anfrage den Funktionskörper ausführen kann.

Auch der Buchungsdienst muss Änderungen auf eine pro Vorschlag begrenzen. Legen Sie etwa in PostgreSQL eine Eindeutigkeitsbedingung für das Spaltenpaar `scope_id` (Berechtigungsbereich) und `action_id` (Vorschlags-ID) an. Fügen Sie das Paar zu Beginn der Buchungstransaktion ein.

```sql
INSERT INTO booking_changes (scope_id, action_id, booking_id)
VALUES ($1, $2, $3)
ON CONFLICT (scope_id, action_id) DO NOTHING
RETURNING action_id;
```

Die erste Einfügung liefert die Vorschlags-ID, sodass Sie fortfahren können. Bei vorhandenem Paar liefert sie keine Zeile. Prüfen Sie das ursprüngliche Ergebnis und beenden Sie den Vorgang ohne erneute Änderung.

### Beleg speichern

Der Buchungsdienst hält fest, welcher Vorschlag welche Buchung wie geändert hat. Diese Aufzeichnung des Ergebnisses ist ein Beleg.

Setzen Sie im zurückgegebenen Dictionary `text` auf die Bestätigungsnachricht und `status` auf `completed`. Nehmen Sie beide Schlüssel ins Ausgabeschema auf. Lassen Sie private Angaben in der Bestätigung weg.

Bei Änderungen, die in einem Thread festgehalten werden, darf `text` in UTF-8 höchstens 4.096 Byte (4 KiB) umfassen. Ist der Text leer, besteht er nur aus Leerraum oder überschreitet er das Limit, ersetzt die Meldung „Action completed.“ die gesamte Bestätigung in der Antwort und im gespeicherten Thread. Der Schreibvorgang bleibt abgeschlossen.

Speichern Sie hier die Änderung von zwei auf vier Gäste und den Endpreis von 220 $ in der eingefügten Zeile. Schreiben Sie Buchungsänderung und Beleg gemeinsam fest. Bei einem Fehler kann die Transaktion beide Schreibvorgänge einschließlich der Vorschlags-ID zurückrollen.

| Speicher | Inhalt |
| --- | --- |
| SDK-Speicher über `ThreadStorage` | Verlauf, offene Vorschläge, Ausführungszustand des Agenten und Ergebnisse |
| Datenbank des Buchungsdienstes | Bestätigte Gästezahl und Preis sowie Beleg je Vorschlags-ID |

Das SDK [speichert den Thread](storage.md#save-even-when-there-are-no-new-messages) in einer eigenen Transaktion, getrennt von der Speicherung von Buchung und Beleg durch den Buchungsdienst.

## Ergebnis bei fehlender Antwort nach Freigabe wiederherstellen

Bricht die Verbindung direkt nach der Freigabe ab, kann sich die Buchung auch ohne sichtbare Bestätigung bereits geändert haben.

Prüfen Sie im Formular vor dem erneuten Senden einer Änderung den ursprünglichen Vorgang mit der vor dem Öffnen des Dialogs gespeicherten Thread-ID.

```python id=approval-recover
saved = await update_booking.restore(thread_id, context=context, storage=storage)
print(saved.status)
```

Nutzen Sie im Chat [`agent.restore()`](agent.md#retrieve-a-conversation). [Geben Sie bei MCP die ursprüngliche Serverversion an](#request-approval-again-when-the-terms-change), wenn Sie `update_booking.restore()` aufrufen.

| Wiederhergestellter Status | Bedeutung |
| --- | --- |
| `pending` | Der letzte Vorschlag wartet auf die Nutzerentscheidung |
| `executed` | Die Buchungsänderung ist bestätigt |
| `rejected` | Der Nutzer hat den Vorschlag abgelehnt |
| `not_executed` | Die Buchung blieb nachweislich unverändert |
| `outcome_unknown` | Ob die Buchung geändert wurde, ist unklar |

Nach Ablauf eines Vorschlags kann `update_booking.restore()` ein Ergebnis mit `status` gleich `None` liefern. Bei unklarem Ausgang [prüfen Sie den ursprünglichen Vorgang](#check-an-operation-with-an-unknown-outcome).

### Bestätigte Änderung anzeigen

Gleichen Sie die wiederhergestellte Vorschlags-ID mit der gesendeten ab. Zeigen Sie bestätigte Gästezahl und Preis aus dem Dienstbeleg an. Scheitert der Abruf der aktuellen Buchungsdaten, wiederholen Sie nur den Lesezugriff.

### Vorgang mit unbekanntem Ergebnis prüfen

Stoppt der Server direkt nach dem Commit des Buchungsdienstes, speichert das SDK möglicherweise kein Ergebnis. Der Thread enthält dann nur den Ausführungsbeginn und die Wiederherstellung liefert `outcome_unknown`.

Vergleichen Sie die wiederhergestellte `action_id` mit der vor dem Öffnen des Dialogs gespeicherten Vorschlags-ID. Suchen Sie im Buchungsdienst anhand dieser ID nach dem Beleg. Fehlt er noch, läuft der Vorgang möglicherweise weiter. Warten Sie, bis Sie [den ursprünglichen Ausgang prüfen](../reference/errors.md#when-the-outcome-is-unknown) können, bevor Sie die Änderung erneut senden.

## Zusammenfassung

Mit der Vorschau- und Änderungslogik auf `update_booking` nutzen Formulare, KI-Chat und MCP dieselben Preisregeln und prüfen dieselben freigegebenen Bedingungen.

Der [Speicher](storage.md) bewahrt Vorschlag und Ausführungszustand. Auch nach Schließen der App können Nutzer zurückkehren, die aktuellen Bedingungen prüfen und vor Ablauf entscheiden.

Prüfen Sie im Buchungsdienst die freigegebenen Bedingungen direkt vor dem Speichern und erlauben Sie nur eine Änderung pro Vorschlags-ID. Suchen Sie bei fehlender Antwort zuerst den Beleg mit dieser ID und entscheiden Sie dann über das weitere Vorgehen.

- [Vorschaufelder und Freigabeparameter](../reference/python-approval.md)
