---
title: "Tool-API-Referenz (Python)"
sourceRevision: a21d87b25f9f4e968534895dc240b1ca8cefdb8e45e3df06d09faec510daa467
---

## Tool-Definition

### Ein Tool mit `id` identifizieren

Beispielsweise bezeichnet `booking.get` über Anfragen hinweg denselben Vorgang. Für Abfragen ist die ID optional, für Tools mit Freigabeanforderung erforderlich. Modell und MCP-Client verwenden den Funktionsnamen für den Aufruf.

### Im Docstring erklären, wann das Tool aufzurufen ist

Die Angabe „nach ID“ hilft Modellen und MCP-Clients, eine Buchungsabfrage von einer Verfügbarkeitssuche zu unterscheiden. Geben Sie bei Preisen die Währung oder Einheit an.

### Zugriff mit `enabled` und `context` prüfen

Das SDK übergibt vor der Abfrage `context` aus Ihrer App an `enabled`. Ergibt die Prüfung `False`, löst der Aufruf `PermissionError` aus. Deklarieren Sie `context` nach `*`, um es von den Modellargumenten zu trennen. Leiten Sie die Berechtigungen aus der authentifizierten Anfrage ab und prüfen Sie den Zugriff in Ihrem Dienst erneut.

Lassen Sie `enabled` weg, um direkte Aufrufe und Chat standardmäßig zuzulassen. Agent Inside erfordert eine explizite Zugriffsregel, bevor ein Tool externen MCP-Clients zugänglich wird. Ohne Regel schlägt die Servererstellung selbst für Lesezugriffe fehl.

| `enabled` | Direkte Abfrage | Chat | MCP |
| --- | --- | --- | --- |
| Weggelassen | Erlaubt | Verfügbar | Registrierung schlägt fehl |
| `True` | Erlaubt | Verfügbar | Verfügbar |
| `False` | Verweigert | Verborgen | Verborgen |
| Prädikat | Erlaubt, wenn wahr | Sichtbar, wenn wahr | Sichtbar, wenn wahr |

Verwenden Sie `enabled=True` für öffentliche Daten. Behalten Sie bei privaten Daten die Berechtigungsprüfung bei, selbst wenn die App die zugehörige Schaltfläche ausblendet.

### Eingaben mit Parameterannotationen definieren

Das SDK prüft Argumente vor der Funktionsausführung anhand der annotierten Typen. Das Modell erkennt `booking_id` als erforderliche Zeichenkette. So kann es „B42“ beim Vorschlagen eines Aufrufs dem richtigen Feld zuordnen.

### Öffentliches Ergebnis per Rückgabeannotation definieren

Die integrierten Chat-Adapter nehmen das Rückgabeschema in die Tool-Beschreibung auf. `guests` und `total` helfen dem Modell, dieses Tool bei Fragen zu Gästezahl oder Preis zu wählen. Das SDK validiert das Ergebnis anhand von `Booking`. Geben Sie nur Felder zurück, die der Aufrufer sehen darf. Lassen Sie Personalnotizen und andere private Daten weg.

### Vorgang im Funktionsrumpf ausführen

In Ihrer App muss `find_booking` die ID unter den für den Gast zugänglichen Buchungen suchen. Ein synchroner Lesezugriff gibt direkt einen Wert zurück. Verwenden Sie `await` zum asynchronen Lesen.

### Funktionsname, `id` und `action_id`

| Kennung | Beispiel | Zweck |
| --- | --- | --- |
| Funktionsname | `update_booking` | Name, den ein Modell oder MCP-Client aufruft. |
| `id` | `"booking.update"` | Stabile Tool-ID. Für Aktionen erforderlich, für Lesezugriffe optional. |
| `action_id` | `result.action_id` | Kennzeichnet einen Vorschlag. Verwenden Sie die vom Nutzer geprüfte ID. |

Behalten Sie beim Fortsetzen eines Gesprächs Namen und ID bei. Agenten und MCP-Server lehnen doppelte IDs auch bei Abfragen ab.

## Optionen und Aufrufe

### Optionen von `@tool()` und Funktionsannotationen

| Definition | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `id` | string | Aktionen | Keine | Stabile, im Register eindeutige ID. |
| Docstring | str | Chat und MCP | Keine | Erklären, wann das Tool aufzurufen ist. |
| `enabled` | Boolescher Wert oder Prädikat | MCP | [Abhängig vom Aufrufer](#check-access-with-enabled-and-context) | Aktuellen Aufruferkontext prüfen. |
| Parameterannotationen | Python-Typen | Eingaben | — | Argumente prüfen. Parameterstandardwerte für optionale Werte nutzen. |
| Rückgabeannotation | Python-Typ | Ja | — | Öffentliches Ergebnis prüfen. |
| `preview` | Funktion | Aktionen | Kein Freigabeschritt | Berechnet einen [Vorschlag](../python/approval.md#ask-for-approval-before-running-a-tool) ohne Schreibzugriff. |

Übergeben Sie `id`, `enabled` und `preview` an den Dekorator. Docstring und Funktionsannotationen liefern Beschreibung und Schemas. Untersuchen Sie das Eingabemodell mit `inputs`. Siehe [Python-Referenz](../reference/python.md#tool).

### Argumente für `preview` und die Tool-Funktion

Die Vorschau erhält die benannten Eingaben und `context`. Deklarieren Sie die injizierten Werte `context`, `revision` und `action_id` bei Verwendung als reine Schlüsselwortparameter. Nur freigegebene Schreibzugriffe erhalten die beiden letzten Werte.

### Optionen für direkte Aufrufe

Übergeben Sie die Aktionssteuerung als Schlüsselwortargumente. Aktivieren Sie DEBUG im Logger `agent_inside.tools`, um direkte Lesezugriffe und Aktionen zu verfolgen. Asynchrone Handler nutzen den Aufgabenabbruch von Python.

| Argument | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `context` | Von der App festgelegt | Bei Bedarf | Keine | Aktuelle Rechte und Dienste. |
| `storage` | [Thread-Speicher](../python/storage.md) | Vorschlag, Entscheidung und Wiederherstellung | Keine | Auf Aufrufer und Ressource beschränken. |
| `version` | string | Nein | `id` des Tools | Vertragsversion gespeicherter Aktionen. |
| `preview` | Boolescher Wert | Nein | `True` | Freigabe für einen neuen Vorschlag anfordern. |
| `approval_timeout_ms` | Ganzzahl | Nein | 900000 | Positive Gültigkeitsdauer je Vorschlag in Millisekunden. |
| `action_id` | string | Entscheidung | — | Kennzeichnet den offenen Vorschlag. |
| `action` | string | Entscheidung | — | `approve` oder `reject`. |

### Argumente und Rückgabewerte direkter Aufrufe

Warten Sie bei Aktionen immer mit await auf das Ergebnis. Verwenden Sie für gespeicherten Vorschlag, Entscheidung und Wiederherstellung den aktuell authentifizierten `context` und denselben auf den Bereich beschränkten `storage`.

#### Buchung abfragen

`get_booking("B42", context=context, storage=storage)` gibt die validierte Buchung zurück. Lesezugriffe akzeptieren `context` bei entsprechender Deklaration und behalten die synchrone oder asynchrone Aufrufweise bei. Ein direkter Lesezugriff ignoriert das optionale `storage`, sofern Ihre Funktion es nicht als Eingabe deklariert. Mit `storage=` können statische Typprüfer ungültige Argumente oder ein fehlendes `context` übersehen. Die Laufzeitvalidierung bleibt aktiv.

#### Freigabe anfordern

`await update_booking(4, context=context, storage=storage)` gibt ein [Result](python-agent.md#result) zurück. Zeigen Sie den Vorschlag beim Status `pending` an. Übermitteln Sie JSON-Argumente. Validatoren können Pydantic-Modelle, Datumswerte, Datums- und Zeitangaben sowie endliche Dezimalzahlen erzeugen.

#### Freigeben oder ablehnen

`await update_booking(action_id=action_id, action="approve", context=context, storage=storage)` gibt ein [Result](python-agent.md#result) zurück. Lassen Sie die ursprünglichen Argumente weg. Verwenden Sie `"reject"` zur Ablehnung. Ein neues Ergebnis `pending` erfordert eine erneute Entscheidung. Nur `executed` bestätigt den Schreibvorgang.

#### Wiederherstellen

`await update_booking.restore(thread_id, context=context, storage=storage)` erhält die Thread-ID als erstes Argument und gibt das gespeicherte Ergebnis oder bei fehlendem aktuellem Vorgang `None` zurück.

#### Sofort ausführen

Der Callback `preview` berechnet den Vorschlag. Nur vertrauenswürdiger Hostcode darf `preview=False` zum Überspringen der Freigabe übergeben, wenn die App sofortige Ausführung erlaubt. Vergeben Sie Standardwerte für `revision` und `action_id` und berücksichtigen Sie deren Fehlen. Lassen Sie `version` und `approval_timeout_ms` weg. Der Aufruf gibt die validierte Ausgabe zurück. Löst der Handler `VersionConflictError` aus, fangen Sie die Ausnahme in der App ab. Nutzen Sie für dauerhafte Wiederherstellbarkeit die [Freigabe mit Speicher](../python/approval.md).

### Schemas

Bei Datensätzen kann ein [TypedDict](../../test/tools.py) verfügbare Zeiten und Preise offenlegen und private Notizen ausschließen.

Das SDK bewahrt die `Annotated`-Einschränkungen, Validatoren und Serialisierer von Pydantic. Direkte Python-Aufrufe verwenden Parameternamen und liefern validierte Python-Werte. Agenten und MCP-Aufrufer verwenden die Eingabealiase des Schemas und erhalten serialisierte Ergebnisse. Vermeiden Sie Nebenwirkungen in Validatoren und Standardwert-Factorys, da das SDK bei der Freigabe erneut validieren kann.

Verwenden Sie pro Eingabealias eine eindeutige, nicht leere Zeichenkette, die nicht nur aus Leerraum besteht. So akzeptiert `quantity: Annotated[int, Field(validation_alias="units")]` in Python `quantity=2` und über MCP `{"units": 2}`. Der Freigabeprozess speichert das ursprüngliche JSON und validiert es bei der Freigabe des Vorschlags erneut. Aliaspfade und Aliasalternativen werden nicht unterstützt.

Lassen Sie `context` des Aufrufers nur als Schlüsselwortargument zu. Das SDK übergibt es getrennt von den Modellargumenten.
