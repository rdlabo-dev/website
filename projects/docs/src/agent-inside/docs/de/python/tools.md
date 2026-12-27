---
title: "Tools (Python)"
sourceRevision: 673c34ae634c1e549daeaae59c8c13d967a931d6bf1cd5834697127a8e20c09a
---

Ein Tool ist eine App-Funktion mit Beschreibung sowie Ein- und Ausgabeschemas. Betrachten wir `tables` zur Tischabfrage.

```python id=tools-define-tables
from agent_inside import memory_storage, tool
from pydantic import PositiveInt

storage = memory_storage()

@tool(enabled=True)
def tables(guests: PositiveInt) -> list[str]:
    """Check table availability tonight"""
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

Dieser Leitfaden behandelt den Dekorator `@tool`, Funktionsannotationen sowie das Erweitern und Testen von Tools.

## Aufbau eines Tools

Das SDK erzeugt Ein- und Ausgabeschemas aus Typannotationen. Der Parameter `guests` verlangt über den Pydantic-Typ `PositiveInt` eine positive Ganzzahl.

| Definition | Zweck | Beispiel in `tables` |
| --- | --- | --- |
| Docstring | Chatmodellen und MCP-Clients die Aufgabe des Tools erklären | „Tischverfügbarkeit für heute Abend prüfen“ |
| `enabled` | Verfügbarkeit per booleschem Wert oder Funktion festlegen | `True` erlaubt allen die Verfügbarkeitsabfrage |
| Parameterannotation | Argumente vor Ausführung prüfen | Für `guests` eine positive Ganzzahl verlangen |
| Rückgabeannotation | Rückgabewert prüfen | Liste von Uhrzeiten als Zeichenketten erwarten. Eine leere Liste `[]` ist gültig, wenn kein Tisch frei ist |
| Funktionskörper | Vorgang mit geprüften Argumenten ausführen | Für vier Gäste `19:00` und `20:00`, für sechs nur `20:00` zurückgeben |

## Tool erweitern

### 1. Vorhandene Funktion nutzen

Angenommen, Ihre Buchungssuche nutzt bereits `find_tables`. Kopieren Sie die Regeln ins Tool, müssen Sie Änderungen an Öffnungszeiten oder maximaler Gästezahl an zwei Stellen vornehmen.

```python id=tools-find-tables
def find_tables(guests: int) -> list[str]:
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

Ersetzen Sie die Verfügbarkeitslogik in `tables` durch einen Aufruf von `find_tables`.

```diff id=tools-reuse-function
-     if guests > 6:
-         return []
-     return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
+     return find_tables(guests)
```

### 2. App-Daten über `context` übergeben

„Haben Sie heute Abend Platz für vier?“ nennt die Gästezahl. Ihre App entscheidet, ob der Nutzer die Verfügbarkeit prüfen darf. Übergeben Sie die Zahl an `tables` und die authentifizierten Nutzerdaten separat über `context`.

Definieren Sie einen Typ `Context` für ID und Rechte des angemeldeten Nutzers. Annotieren Sie `context` ausdrücklich, damit die Typprüfung fehlende Nutzer-IDs und falsch geschriebene Berechtigungen erkennt.

```python id=tools-context
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

context: Context = Context("U1", "readonly")
```

### 3. Zugriff mit `enabled` steuern

Steht `enabled` auf `True`, dürfen selbst Nutzer mit der Berechtigung `none` die Verfügbarkeit prüfen. Übergeben Sie eine Funktion, die das Leserecht jedes Nutzers prüft.

Das SDK übergibt den `context` Ihrer App an die als `enabled` angegebene Funktion.

```diff id=tools-restrict-access
- @tool(enabled=True)
+ @tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
  def tables(guests: PositiveInt) -> list[str]:
      """Check table availability tonight"""
      return find_tables(guests)
```

U1 hat das Recht `readonly`, daher liefert die Prüfung `True`. Das Tool ruft `find_tables` auf und liefert die freien Zeiten für vier Gäste.

```python id=tools-call-with-context
times = tables(4, context=context, storage=storage)
print(times)  # ['19:00', '20:00']
```

Beim Recht `none` liefert die Prüfung `False`. Ein direkter Aufruf von `tables` löst `PermissionError: Access denied` vor Ausführung von `find_tables` aus. Ein leeres Ergebnis `[]` bedeutet, dass die Abfrage erfolgreich war, aber kein Tisch frei ist.

## Nur öffentliche Felder zurückgeben

Angenommen, Ihre App benötigt eine Lieferanten-ID. Wer den Preis eines Weins abfragt, braucht dagegen nur dessen Namen und Preis. Behalten Sie den vollständigen Datensatz in der App. Wählen Sie die erlaubten Felder bereits beim Lesen aus, bevor das Ergebnis den Chat oder MCP erreicht. Ein Validator kann zusätzliche Felder akzeptieren und unverändert belassen.

```python id=tools-public-fields
from typing import TypedDict

class Wine(TypedDict):
    id: int
    name: str
    price: int
    supplier_id: str

def find_wine(id: int) -> Wine:
    return {"id": id, "name": "Riesling", "price": 3200, "supplier_id": "internal"}

class PublicWine(TypedDict):
    name: str
    price: int

@tool(enabled=True)
def wine(id: int) -> PublicWine:
    """Look up a wine and its public price in JPY."""
    record = find_wine(id)
    return {"name": record["name"], "price": record["price"]}

print(wine(1))  # {'name': 'Riesling', 'price': 3200}
```

Auch ein direkter Aufruf des Tools gibt nur diese Felder zurück. Rufen Sie die ursprüngliche Funktion in dem Teil der App auf, der den vollständigen Datensatz benötigt und darauf zugreifen darf. Lassen Sie vertrauliche Namen, Beispiele und Standardwerte im öffentlichen Schema und in der Beschreibung weg. MCP-Clients können strukturierte Ergebnisse auch dann lesen, wenn Sie den angezeigten Text anpassen.

## Tool testen

### 1. Ohne Modell testen

Testen Sie per Direktaufruf von `tables` jede Gästezahl ohne Modell oder API-Schlüssel.

```python id=tools-test-availability
from pydantic import ValidationError

assert tables(4, context=context, storage=storage) == ["19:00", "20:00"]
assert tables(6, context=context, storage=storage) == ["20:00"]
assert tables(7, context=context, storage=storage) == []
try:
    tables(0, context=context, storage=storage)
except ValidationError:
    pass
else:
    raise AssertionError("The tool accepted a party size of zero")
```

Für sieben Gäste ist das Ergebnis leer, weil kein Tisch groß genug ist. Null ist ungültig, daher erwartet der Test eine Ausnahme.

### 2. Zugriffssteuerung testen

Der vorige Test nutzte das Recht `readonly`. Testen Sie dieselbe Anfrage für vier mit vollem Zugriff (`readwrite`) und ohne Zugriff (`none`).

```python id=tools-test-permissions
editor: Context = Context("U1", "readwrite")
denied: Context = Context("U1", "none")

assert tables(4, context=editor, storage=storage) == ["19:00", "20:00"]
try:
    tables(4, context=denied, storage=storage)
except PermissionError:
    pass
else:
    raise AssertionError("The tool allowed a lookup without read access")
```

## Mehrere Tools verwenden

Lassen Sie Nutzer neben der Verfügbarkeit auch eigene Buchungen abfragen. Das Buchungstool `get_booking` nutzt denselben Typ `Context` wie `tables`.

Prüfen Sie das Leserecht in `enabled` und den Buchungsinhaber im Funktionskörper. Der reine Schlüsselwortparameter `context` enthält die authentifizierten Nutzerdaten und bleibt außerhalb des Eingabeschemas.

```python id=tools-get-booking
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

Fassen Sie beide Funktionen in `tools` zusammen. Chat und MCP bieten sie unter den Namen `tables` und `get_booking` an.

```python id=tools-collect-tools
tools = [tables, get_booking]
```

Übergeben Sie `tools` an `Agent` oder `create_mcp_server()`, um beide Tools zu registrieren. Das Beispiel setzt ein Chatmodell namens `model` und eine Funktion `authenticated_guest` voraus, die für jede authentifizierte Anfrage einen `Context` liefert.

```python id=tools-register-tools
from agent_inside import Agent
from agent_inside.mcp import create_mcp_server

agent = Agent(model, tools=tools)
app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=authenticated_guest, allowed_hosts=["booking.example.com"],
)
```

Da beide Tools denselben Typ `Context` nutzen, genügen die authentifizierten Nutzerdaten einmal pro Anfrage.

- Übergeben Sie im Chat `context` und `storage` als Schlüsselwortargumente an `agent.run()`.
- Bei MCP liefert die Funktion `authenticated_guest`, übergeben als `context`, für jede Anfrage die authentifizierten Nutzerdaten.

Mit dem Recht `readonly` sieht U1 sowohl `tables` als auch `get_booking` in der MCP-Antwort `tools/list`. Bei `none` erscheint keines der Tools in der Liste und das Chatmodell erhält keines von beiden.

Um den gesamten Chat- und Freigabeprozess zu prüfen, [testen Sie Ihren Agenten offline](../testing.md).

## Zusammenfassung

Sie haben `find_tables` wiederverwendet, Ein- und Ausgaben validiert und Nutzerrechte geprüft. Alle drei Verhaltensweisen haben Sie ohne Modell oder API-Schlüssel getestet.

Jedes weitere Tool kann eigenes Verhalten und Zugriffsregeln festlegen. Dieselbe Implementierung und dieselben Tests decken direkte Aufrufe, Chat und MCP ab.
