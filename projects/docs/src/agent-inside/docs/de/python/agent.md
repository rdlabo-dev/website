---
title: "Agenten (Python)"
sourceRevision: 836e52e5d79d5900ea16b3a1cb0a86547c66d88b2c1945eed48d9a23cc36179a
---

Agent Inside verfügt über einen integrierten [Agent Harness](../concepts/agent-loop.md).

Agent Harness koordiniert Modell und Tools bei der Bearbeitung einer Anfrage. So läuft die Frage „Haben Sie heute Abend Platz für vier?“ ab.

1. Der Agent sendet Nutzernachricht und verfügbare Tooldefinitionen an das Modell.
2. Das Modell wählt das Verfügbarkeitstool `tables` und schlägt die Argumente `guests=4` vor.
3. Der Agent prüft die Zugriffsrechte und validiert die Argumente anhand des Toolschemas. Er führt `tables` aus und gibt das Ergebnis `['19:00', '20:00']` an das Modell zurück.
4. Anhand des Ergebnisses antwortet das Modell „Wir haben Tische um 19 und 20 Uhr.“

Braucht das Modell ein weiteres Tool, wiederholt der Agent den Vorgang. Dieser Zyklus aus Nachfragen beim Modell und Ausführen ausgewählter Tools ist die Agentenschleife.

Agent Inside führt diese Schleife für Sie aus. Übergeben Sie ein Modell und [das Tool `tables`](README.md#define-a-tool) an `Agent`.

```python id=agent-create-agent
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

client = AsyncOpenAI()
model = create_openai(client)("gpt-4.1")
agent = Agent(model, tools=[tables])
```

Führen Sie Beispiele mit `await` im asynchronen Handler Ihrer App aus. Schließen Sie den Client anschließend mit `await client.close()`. Hier erfahren Sie, wie Sie `Agent` konfigurieren, den Agenten ausführen und ein Gespräch fortsetzen.

## Agent konfigurieren

| Argument | Zweck | In diesem Beispiel |
| --- | --- | --- |
| `model` | Toolaufrufe vorschlagen und Ergebnisse in Antworten umwandeln | Modell aus `create_openai()` verwenden |
| `tools` | Aufrufbare Tools des Agenten registrieren | `tables` zur Verfügbarkeitsprüfung registrieren |
| `limits` | [Schritte pro Frage begrenzen](#limit-steps-per-question) | Standardwert von fünf Schritten beibehalten |
| `router` | Bei drei Modellstufen [ein Modell zur Klassifizierung auswählen](#route-questions-by-difficulty) | Bei einem einzelnen Modell weglassen |
| `version` | Beim Fortsetzen eines gespeicherten Vorgangs den Toolvertrag abgleichen | Bei Abfragen weglassen. Für [Buchungsänderungen](approval.md#request-approval-in-chat) setzen |
| `logger` | Modell- und Toolaufrufe protokollieren | Bei Bedarf [Protokollierung aktivieren](#log-calls-and-token-usage) |

## Agent ausführen

Rufen Sie `agent.run()` bei jeder Nutzernachricht auf. Übergeben Sie zur Fortsetzung die `thread_id` aus dem vorigen Ergebnis.

Angenommen, nach der Abfrage für vier Personen kommen zwei Freunde hinzu.

> Nutzer — Haben Sie heute Abend Platz für vier?
>
> Agent — Wir haben Tische um 19 und 20 Uhr.
>
> Nutzer — Und für sechs?
>
> Agent — Für sechs haben wir um 20 Uhr Platz.

So bilden Sie diesen Austausch im Code ab.

```python id=agent-conversation
messages = ["Can you seat four tonight?", "What about six?"]
thread_id: str | None = None

for message in messages:
    reply = await agent.run(message, storage=storage, thread_id=thread_id)
    thread_id = reply.thread_id
    if reply.status == "completed":
        print(reply.output)
```

Ein Thread entspricht einem Gespräch. Beim ersten Aufruf ist `thread_id` gleich `None`, daher erstellt das SDK einen Thread. Der zweite Aufruf verwendet die ID der ersten Antwort. So erkennt das Modell, dass „Und für sechs?“ die heutige Verfügbarkeit betrifft.

Die `for`-Schleife simuliert Nutzernachrichten. Führen Sie in einer Chat-App den Schleifenrumpf bei jeder eingehenden Nachricht aus.

Eine Runde beginnt mit einer Nutzernachricht und endet mit der Agentenantwort. Dieses Gespräch hat einen Thread und zwei Runden. Jede Runde durchläuft die oben beschriebene Agentenschleife.

| Argument für `agent.run()` | Wert |
| --- | --- |
| `storage` | Derselbe Gesprächsspeicher für beide Aufrufe |
| `thread_id` | `None` beim ersten Aufruf, danach Thread-ID aus der ersten Antwort |

### Agentenschleife verfolgen

Verfolgen Sie mit `agent.stream()` den Weg einer Frage durch die Agentenschleife. Der Stream meldet Fortschritte und kann beim Schreiben einen Entwurf anzeigen.

```diff id=agent-progress
-     reply = await agent.run(message, storage=storage, thread_id=thread_id)
+     streamed = agent.stream(message, storage=storage, thread_id=thread_id)
+     draft = ""
+     async for event in streamed.stream:
+         if event["type"] == "progress":
+             print(message, event["stage"], event.get("description", ""))
+             continue
+         draft = "" if event["type"] == "reset" else draft + event["text"]
+         print(draft)
+     reply = await streamed.result
```

Hängen Sie jeden `text`-Abschnitt an den Entwurf an. Beginnt das Modell nach einer Einleitung einen Toolaufruf, löscht `reset` den Entwurf. Ersetzen Sie ihn am Rundenende durch das Endergebnis. Verwerfen Sie ihn bei einem Fehler.

Bei „Und für sechs?“ erzeugt ein Aufruf von `tables` diese Abfolge.

| Phase | Aufgabe des Agenten |
| --- | --- |
| `generate` | Frage und verfügbare Tools an das Modell senden und nächsten Schritt erfragen |
| `tool` | Ausgewählten Toolaufruf streamen oder erstellen |
| `read` | `tables` zur Verfügbarkeitsprüfung aufrufen |
| `generate` | Ergebnis an das Modell senden und Antwort anfordern |

In der ersten Phase `generate` schlägt das Modell vor, `tables` mit `guests=6` aufzurufen. In der zweiten wandelt es `['20:00']` in eine Antwort um.

Wenn Sie `async for` vorzeitig verlassen, rufen Sie `await streamed.close()` auf. Der Aufruf verwirft ungelesene Ereignisse, bricht eine noch laufende Runde ab und wartet auf die Bereinigung. Ist die Runde bereits beendet, können Sie weiterhin auf `streamed.result` warten.

### Gespräch abrufen

Rufen Sie beim erneuten Öffnen des Chats mit `agent.restore()` den [Chatverlauf](../reference/python-storage.md#what-restore-returns) ab.

```python id=agent-restore
if thread_id:
    saved = await agent.restore(thread_id, storage=storage)
    for message in saved.history:
        speaker = "User" if message["role"] == "user" else "Agent"
        print(speaker, message["content"])
```

Das Feld `history` enthält Fragen und Antworten in zeitlicher Reihenfolge. Verwenden Sie `role` für die Auswahl der Sprechblase und `content` für deren Text.

Die Methode `agent.restore()` ruft weder Modell noch Tools auf. Die Zeiten zeigen die Verfügbarkeit zum Zeitpunkt der Frage.

Übergeben Sie zur Fortsetzung denselben Speicher und dieselbe Thread-ID an `agent.run()`. Der Verlauf wird automatisch geladen.

### Das Modell zwischen Tools wählen lassen

Derselbe Chat soll „Für wie viele Gäste gilt die Buchung B42?“ beantworten. Definieren Sie `get_booking`, um die eigene Buchung des angemeldeten Nutzers abzurufen. Im Beispiel hat U1 unter B42 einen Tisch für zwei gebucht.

Das Modell entnimmt der Frage die Buchungs-ID. Die App übergibt dem Tool ID und Rechte des authentifizierten Nutzers über `context`.

```python id=agent-get-booking
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

context: Context = Context("U1", "readonly")

from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID"""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}
```

Registrieren Sie `tables` und `get_booking` und fragen Sie nach der Gästezahl der Buchung.

```python id=agent-booking-agent
booking_agent = Agent(model, tools=[tables, get_booking])
booking_reply = await booking_agent.run("How many guests are on booking B42?", context=context, storage=storage)
if booking_reply.status == "completed":
    print(booking_reply.output)
```

Der Agent antwortet „Buchung B42 gilt für zwei Gäste.“ Stellen Sie demselben Agenten die früheren Verfügbarkeitsfragen. Das Modell schlägt je nach Frage einen anderen Aufruf vor.

| Nutzerfrage | Vorgeschlagenes Tool | Argumente |
| --- | --- | --- |
| Haben Sie heute Abend Platz für vier? | `tables` | `guests=4` |
| Und für sechs? | `tables` | `guests=6` |
| Für wie viele Gäste gilt die Buchung B42? | `get_booking` | `booking_id="B42"` |

Ihre App muss die Fragen nicht selbst auswerten und einer Funktion zuordnen.

## Agent erweitern

Der Nutzer wählt auf der Buchungsseite vier Gäste. Soll das Tool immer vier verwenden oder soll das Modell die Frage anhand dieser Auswahl deuten?

| Argument | Zweck | Beispiel auf der Buchungsseite |
| --- | --- | --- |
| [`context`](tools.md#2-pass-app-data-through-context) | Dem Tool von der App festgelegte Werte übergeben | Verfügbarkeit für genau vier Gäste prüfen |
| `instructions` | Dem Modell Entscheidungsregeln vorgeben | Gewählte Gästezahl als Ausgangspunkt für Änderungen nutzen |
| [`time_zone`](../reference/context.md#local-time) | Dem Modell lokales Datum, Uhrzeit und Wochentag mitteilen | „Morgen“ in der Zeitzone des Restaurants interpretieren |
| `ephemeral` | Dem Modell Informationen für diese Frage geben | Mit der Auswahl von vier Personen „Was ist, wenn zwei weitere dazukommen?“ deuten |

### Dem Modell Anweisungen geben

Geben Sie dem Modell mit `instructions` Regeln vor. Legen Sie etwa fest, wie es bei unklarer Gästezahl vorgeht.

```python id=agent-instructions
instructions = (
    "Use the party size selected on the booking screen as the starting point for changes. "
    "If the party size is unclear, ask the user."
)
answer = await agent.run("What time can you seat us tonight?", storage=storage, instructions=instructions)
if answer.status == "completed":
    print(answer.output)
```

> Wie viele Personen sind Sie?

Die Frage enthält keine Gästezahl und das Modell hat die Bildschirmauswahl nicht gesehen. Daher fragt es nach.

### Dem Modell Informationen aus der App geben

Ein Nutzer wählt vier Gäste und fragt „Wann haben Sie heute Abend Platz für uns, wenn zwei weitere dazukommen?“ Übergeben Sie die aktuelle Auswahl in `ephemeral`, damit das Modell die Gästezahl berechnet.

```python id=agent-ephemeral
selected = await agent.run(
    "What time can you seat us tonight if two more join us?",
    storage=storage, instructions=instructions, ephemeral={"guests": 4},
)
if selected.status == "completed":
    print(selected.output)
```

> Für sechs haben wir um 20 Uhr Platz.

Das Modell addiert zwei zu den ausgewählten vier und schlägt vor, `tables` mit `guests=6` aufzurufen. Auf der Buchungsseite steht weiterhin vier.

Muss die Abfrage immer die am Bildschirm bestätigte Zahl verwenden, übergeben Sie diese in `context` und lesen Sie sie im Tool.

Das SDK sendet `context` nicht direkt an das Modell. Nutzen Sie `context` für App-Vorgaben und `ephemeral` für Informationen, die das Modell in dieser Runde deuten soll. Senden Sie die Auswahl bei Bedarf mit der nächsten Frage erneut.

### Bilder und PDFs anhängen

Ermitteln Sie den Namen eines Gerichts durch Vergleich eines Fotos mit der Speisekarte. Übergeben Sie Foto und PDF der Karte zusammen in `files` beim Aufruf von `agent.run()`.

Prüfen Sie Dateitypen und Größen in der App. Vergewissern Sie sich, dass alle Modelle, die Fragen beantworten, [die Formate unterstützen](../reference/python-inputs.md#check-file-support-before-sending).

`photo_bytes` und `menu_pdf` enthalten die rohen Dateidaten als Python-`bytes`.

```python id=agent-attachments
from agent_inside import Attachment

files: list[Attachment] = [
    {"media_type": "image/jpeg", "data": photo_bytes},
    {"media_type": "application/pdf", "data": menu_pdf, "filename": "menu.pdf"},
]
match = await agent.run("Which menu item matches the photo?", storage=storage, files=files)
if match.status == "completed":
    print(match.output)
```

> Das Gericht auf dem Foto entspricht der Pizza Margherita auf der Karte.

Der Thread speichert keine Anhänge. Hängen Sie das Foto bei einer weiteren Frage dazu erneut an.

### Typisierte Antwort erhalten

Geben Sie zum Befüllen eines Auswahlfelds mit dem Gerichtsnamen ein Schema in `output` an. Dann lässt sich der Name direkt aus dem Ergebnis lesen. Ändern Sie den letzten Aufruf so, dass `dish_name` bei fehlender Übereinstimmung `None` sein darf.

```python id=agent-structured-output
from pydantic import BaseModel, ConfigDict

class MenuMatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dish_name: str | None

dish = await agent.run(
    "Which menu item matches the photo? Return null for the name if none match.",
    files=files, output=MenuMatch, storage=storage,
)
if dish.status == "completed" and isinstance(dish.output, MenuMatch):
    print(dish.output.dish_name or "No match")
```

Bei einem Treffer sehen Sie etwa `Margherita`. Sie können `output` auch für reine Textfragen ohne Anhänge nutzen.

## Modell für die Aufgabe auswählen

Die folgenden Einstellungen sind optional. Beginnen Sie mit dem Verfügbarkeitsagenten vom Anfang dieses Leitfadens. Wechseln Sie den Anbieter mit `model`. Bei mehreren Stufen wählen Sie mit `router` das Modell aus, das jede Frage klassifiziert.

### Anbieter wechseln

Lassen Sie `tables` registriert und wechseln Sie das Modell. Installieren Sie für Google `google-genai` und setzen Sie die Umgebungsvariable `GEMINI_API_KEY`.

```python id=agent-provider
from google import genai
from agent_inside.providers import create_google

google_client = genai.Client().aio
gemini = create_google(google_client)("gemini-2.5-flash")
alternate = Agent(gemini, tools=[tables])
answer = await alternate.run("Can you seat four tonight?", storage=storage)
```

### Fragen nach Schwierigkeit weiterleiten

Eine Verfügbarkeitsprüfung erfordert weniger Planung als ein Abendessen unter Zeit- und Budgetvorgaben. Konfigurieren Sie in `model` drei Stufen, damit der Agent pro Frage ein Modell auswählt. Das nennt man Routing. Registrieren Sie [beide Tools aus dem vorigen Beispiel](#let-the-model-choose-between-tools).

```python id=agent-routing
openai = create_openai(client)
routed = Agent({
    "routine": openai("gpt-4.1-nano"),
    "reasoning": openai("gpt-4.1-mini"),
    "advanced": openai("gpt-4.1"),
}, router=gemini, tools=[tables, get_booking])

await routed.run(
    "When can you seat us tonight if two more join booking B42?",
    context=context, storage=storage,
)
await google_client.aclose()
```

Das Modell `gemini` aus dem vorherigen Beispiel klassifiziert jede Frage nach ihrem Schwierigkeitsgrad. Dabei sieht es nur die aktuelle Frage. Gesprächsverlauf, Anhänge und Tooldefinitionen bleiben bei diesem Schritt außen vor.

| Stufe | Typische Aufgabe | Beispielfrage |
| --- | --- | --- |
| `routine` | Eine Information abfragen | Haben Sie heute Abend Platz für vier? |
| `reasoning` | Ergebnisse vergleichen oder eines für eine zweite Abfrage nutzen | Wann haben Sie heute Abend Platz, wenn zu Buchung B42 zwei weitere Personen kommen? |
| `advanced` | Unter mehreren Vorgaben planen | Planen Sie drei Abendessen unter Berücksichtigung unseres Budgets und der Vorlieben aller Gäste. |

Angenommen, der Klassifikator ordnet die zweite Frage `reasoning` zu.

1. `gpt-4.1-mini` schlägt `get_booking` vor und der Agent fragt die Gästezahl für B42 ab.
2. Nachdem feststeht, dass B42 für zwei gilt, schlägt dasselbe Modell vor, `tables` mit `guests=4` aufzurufen.
3. Das Modell antwortet anhand des Ergebnisses „Für vier haben wir um 19 oder 20 Uhr Platz.“

Muss ein Vorschlag überarbeitet werden, kann der Agent in derselben Runde eine höhere Stufe wählen. Die Regeln stehen unter [Modellauswahl](../reference/python-models.md#how-the-sdk-selects-a-model).

Der Agent klassifiziert jede neue Frage, auch im selben Thread. Der zusätzliche Modellaufruf zählt zum [Tokenbudget](#set-a-token-budget).

Ein einzelnes Modell bearbeitet jede Frage direkt. Wenn Sie drei Stufen einrichten, können Sie ein separates, leichtgewichtiges Modell als `router` übergeben. Es dient nur der Klassifizierung. Lassen Sie es weg, übernimmt `routine` die Klassifizierung. Das Modell der Stufe `routine` komprimiert auch den Verlauf.

[Anbieter und Routing](../reference/python-models.md)

## Agentenausführung steuern

Schon eine einfache Verfügbarkeitsprüfung kann getrennte Modellaufrufe für die Toolauswahl und die Antwort erfordern. Messen Sie zunächst den Tokenverbrauch für eine Frage.

### Aufrufe und Tokenverbrauch protokollieren

Lesen Sie `result.usage` nach `agent.run()` oder nachdem Sie auf das Ergebnis eines Streams gewartet haben. `requests` zählt die Modellaufrufe dieser Runde einschließlich Routing, Komprimierung und Wiederholungsversuchen. Bei einem einzelnen Modell benötigen eine Abfrage und die anschließende Antwort zwei Anfragen. Die Ausführung des Tools selbst zählt nicht mit.

Prüfen Sie `usage.input_tokens`, `usage.output_tokens` und `usage.total_tokens` unabhängig voneinander. Fehlt eine Angabe oder ist sie ungültig, hat das betreffende Feld für diese Runde den Wert `None`. Manche Anbieter melden nur die Gesamtsumme. Bei Aufrufen ohne Modellanfragen wie `restore` sind alle Zählwerte null. Das SDK lässt Verbrauchsdaten in gespeicherten Threads, HTTP-Antworten, Server-Sent Events und MCP-Antworten weg.

Übergeben Sie einen Logger an `Agent` über `logger`. Stellen Sie die Stufe auf `DEBUG`, um pro Generierung ein Ereignis `generate` sowie die Zusammenfassung der gesamten Runde zu erfassen.

```python id=agent-logger
import logging

logging.basicConfig()
logger = logging.getLogger("agent")
logger.setLevel(logging.DEBUG)
traced = Agent(model, tools=[tables], logger=logger)
await traced.run("Can you seat four tonight?", storage=storage)
```

Angenommen, die erste Generierung verbraucht 320 Tokens und die zweite 270, insgesamt also 590. Lesen Sie diese Werte aus dem Attribut `agent_inside` jedes Protokolleintrags.

```json
[{"event":"generate","tokens":320},{"event":"turn","operation":"run","totalTokens":590}]
```

Das Feld `tokens` zählt die Tokens eines Modellaufrufs. Das Feld `totalTokens` umfasst die ganze Runde.

### Schritte pro Frage begrenzen

Standardmäßig kann der Agent pro Frage bis zu fünf Schritte ausführen. Das Modell kann mehrere voneinander unabhängige Abfragen gemeinsam anfordern. Das SDK führt sie der Reihe nach aus und gibt die Ergebnisse gemeinsam zurück. Jede Abfrage zählt als ein Schritt. Abfragen, die das Limit überschreiten würden, führt das SDK nicht aus. Muss Ihr Agent häufig [mehrere Seiten lesen](../reference/context.md#pagination), setzen Sie `limits["max_steps"]` beim Erstellen des Agenten auf eine ganze Zahl von 1 bis 255.

```python id=agent-step-limit
search = Agent(model, tools=[tables], limits={"max_steps": 10})
```

Für jede Frage über `run()`, `stream()` oder `handle()` beginnt die Zählung von vorn. Eine Korrektur kostet einen weiteren Schritt. Modellrouting, Komprimierung des Verlaufs und Freigabeentscheidungen verbrauchen keine Schritte.

Schließt das Modell im letzten Schritt eine Abfrage ab oder wiederholt es eine in dieser Runde bereits beantwortete Abfrage, erhält es eine weitere Anfrage, um ohne Tools zu antworten. Es kann erklären, welche Angaben fehlen, oder nachfragen. Bei einem Limit von 1 benötigt ein einzelnes Modell zwei Anfragen für eine Verfügbarkeitsabfrage und die Antwort. Eine direkte Antwort oder ein Änderungsvorschlag erfordert keine zusätzliche Generierung.

Benötigt der Agent einen weiteren Schritt, löst das SDK `AgentError` mit `reason` gleich `max_steps` aus. Das Tokenbudget gilt weiterhin für jede Anfrage einschließlich der abschließenden Antwort.

### Tokenbudget festlegen

Setzen Sie für ein Budget von 4.000 Tokens pro Frage `token_budget` beim Aufruf von `agent.run()`.

```python id=agent-token-budget
limited = await agent.run("Can you seat four tonight?", storage=storage, token_budget=4000)
```

Das SDK prüft vor jedem Modellaufruf den Verbrauch. Nach 3.900 Tokens erhöht ein Aufruf mit 200 die Summe auf 4.100. Braucht der Agent noch einen Aufruf, stoppt das SDK die Runde und löst `AgentError` mit `reason` gleich `limit` und `limit_reason` gleich `token_budget` aus.

Ist ein Budget festgelegt und meldet der Anbieter eine ungültige Tokenzahl, etwa einen negativen Wert, stoppt das SDK die Runde mit demselben Fehler, bevor es anhand der Antwort ein Tool aufruft oder eine Antwort speichert. Verwerfen Sie bei `reset` den bisher gestreamten Entwurf. Fehlen die Verbrauchsangaben des Anbieters und lässt sich die Gesamtzahl nicht ermitteln, kann die aktuelle Antwort noch verwendet werden. Das SDK blockiert dann aber weitere Modellaufrufe. Ohne Budget gilt die Gesamtzahl bei einer ungültigen Tokenzahl als unbekannt und die Runde kann fortgesetzt werden.

### Zeitlimit setzen

Stoppen Sie die Abfrage und benachrichtigen Sie den Nutzer, wenn der Agent nach 15 Sekunden noch nicht geantwortet hat.

```python id=agent-timeout
import asyncio

try:
    async with asyncio.timeout(15):
        reply = await agent.run("Can you seat four tonight?", storage=storage)
        if reply.status == "completed":
            print(reply.output)
except TimeoutError:
    print("The request timed out.")
```

`asyncio.timeout()` erwartet Sekunden. Fangen Sie `TimeoutError` außerhalb des Blocks `async with` ab.

### Anfrage abbrechen

Erlauben Sie Nutzern, eine Verfügbarkeitsabfrage während der Wartezeit abzubrechen.

```python id=agent-cancel
import asyncio

pending = asyncio.create_task(agent.run("Can you seat four tonight?", storage=storage))

# When the user cancels
pending.cancel()
try:
    reply = await pending
    if reply.status == "completed":
        print(reply.output)
except asyncio.CancelledError:
    print("Availability check canceled.")
    raise
```

Fordern Sie mit `pending.cancel()` den Abbruch an. Lösen Sie nach der Bereinigung die Ausnahme `asyncio.CancelledError` aus `await pending` erneut aus.

Ein begonnener Schreibvorgang wie eine Buchungsänderung kann noch abgeschlossen werden. [Prüfen Sie den ursprünglichen Vorgang](approval.md#recover-when-no-response-arrives-after-approval) vor einem neuen Versuch.

[Abbruchschaltfläche im Browser hinzufügen](../examples/http.md#add-a-cancel-button)

### Abgebrochene Runde behandeln

Scheitert die erste Abfrage, fehlt dem Modell möglicherweise der Kontext für „Und für sechs?“. Passen Sie die Schleife `for` unter [Agent ausführen](#run-the-agent) an, um vor der nächsten Frage den Abbruchgrund zu prüfen.

```python id=agent-errors
from agent_inside import AgentError

for message in messages:
    try:
        reply = await agent.run(message, storage=storage, thread_id=thread_id)
        thread_id = reply.thread_id
        if reply.status == "completed":
            print(reply.output)
    except AgentError as error:
        if error.reason == "thread_conflict" and thread_id:
            saved = await agent.restore(thread_id, storage=storage)
            print(saved.history)
        elif error.reason == "limit":
            print(error.limit_reason)
        else:
            raise
        break
```

| `reason` von `AgentError` | Aufgabe Ihrer App |
| --- | --- |
| `thread_conflict` | Zeigen Sie den aktuellen Verlauf. Scheitert der Abruf, prüfen Sie Nutzerzugriff und Thread-ID. |
| `limit` | Steht `limit_reason` auf `request_size`, kürzen Sie die Eingabe. Prüfen Sie bei `token_budget` vor einer Budgetänderung den Verbrauch. |

Vermeiden Sie in beiden Fällen das automatische erneute Senden derselben Frage.

## Zusammenfassung

Der Agent kann „Und für sechs?“ jetzt anhand des Verlaufs beantworten. Bei vier ausgewählten Gästen löst „Was ist, wenn zwei weitere dazukommen?“ dieselbe Abfrage für sechs aus. In beiden Fällen bleibt `tables` unverändert.

Mit denselben Tools können Sie Fragen nach Schwierigkeit weiterleiten und Laufzeit und Tokenverbrauch steuern.

Zum Fortsetzen von Gesprächen nach Serverneustarts siehe [Speicher](storage.md).
