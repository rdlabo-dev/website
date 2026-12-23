---
title: "Tool · Python"
sourceRevision: a034f02fec19861fbab823b4e8e065b86f87c0b7ebcdb26ce252322d2a7e11da
---

## @tool()

Der Funktionsname wird zum Toolnamen für Chat und MCP.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `id` | string | Aktionen | Keine | Stabile, im Register eindeutige ID. |
| `enabled` | Boolescher Wert oder Prädikat | MCP | [Je nach Aufrufer](#context-and-permissions) | Aktuellen Aufruferkontext prüfen. |
| `preview` | Funktion | Aktionen | Nur Lesen | Das [Angebot](approval.md#define-an-action) ohne Schreibzugriff berechnen. |
| `Docstring` | str | Chat und MCP | Keine | Erklären, wann das Tool aufzurufen ist. |
| `Parameter annotations` | Python-Typen | Eingaben | — | Argumente prüfen. Parameterstandardwerte für optionale Werte nutzen. |
| `Return annotation` | Python-Typ | Ja | — | Öffentliches Ergebnis prüfen. |

Übergeben Sie die ersten drei Einstellungen dem Dekorator. Prüfen Sie das Eingabemodell mit `inputs`. Die Vorschau erhält die benannten Eingaben und `context`. Der Funktionskörper führt den Vorgang aus. Deklarieren Sie injizierte `context`, `revision` und `action_id` bei Verwendung als reine Schlüsselwortparameter.

## Schemata

Bei Datensätzen kann ein [TypedDict](../../test/tools.py) verfügbare Zeiten und Preise offenlegen und private Notizen ausschließen.

Das SDK behält die Einschränkungen, Validatoren und Serialisierer von Pydantic `Annotated` bei. Direkte Python-Aufrufe verwenden Parameternamen und geben validierte Python-Werte zurück. Agenten und MCP verwenden die Eingabealiase des Schemas und erhalten serialisierte Ergebnisse. Überprüfen Sie beim Upgrade vorhandene Annotationen, besonders zuvor ignorierte Validatoren oder Aliase. Verwenden Sie Validatoren und Fabrikfunktionen für Standardwerte ohne Seiteneffekte. Bei der Fortsetzung kann die Freigabe eine erneute Validierung auslösen.

Verwenden Sie für jeden Eingabealias eine eindeutige, nicht leere Zeichenkette. Beispielsweise akzeptiert `quantity: Annotated[int, Field(validation_alias="units")]` in Python `quantity=2` und über MCP `{"units": 2}`. Die Freigabe speichert das ursprüngliche JSON und prüft es beim Wiederherstellen des Vorschlags erneut. Aliaspfade und Aliasalternativen werden nicht unterstützt.

Lassen Sie `context` des Aufrufers nur als Schlüsselwortargument zu. Das SDK übergibt es getrennt von den Modellargumenten.

## Kontext und Berechtigungen

| `enabled` | Direkte Abfrage | Chat | MCP |
| --- | --- | --- | --- |
| Weggelassen | Erlaubt | Verfügbar | Registrierung schlägt fehl |
| `True` | Erlaubt | Verfügbar | Verfügbar |
| `False` | Verweigert | Verborgen | Verborgen |
| Prädikat | Erlaubt, wenn wahr | Sichtbar, wenn wahr | Sichtbar, wenn wahr |

Verwenden Sie `True` für öffentliche Daten. Leiten Sie bei privaten Buchungen [`context`](../guides/context.md) vom angemeldeten Gast ab und prüfen Sie die Rechte im Dienst erneut.

```python
@tool(enabled=lambda ctx: ctx.allowed)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

booking(context=context)
```

## Direkte Aufrufe

Lesezugriffe akzeptieren `context`, sofern deklariert. Die übrigen Einstellungen gelten für Aktionen.

Übergeben Sie die Funktionsargumente und nutzen Sie Schlüsselwortargumente für die folgenden Einstellungen. Lassen Sie bei Entscheidungen die ursprünglichen Argumente weg. Zur Wiederherstellung übergeben Sie die Thread-ID der Methode `restore` der Aktion. Aufrufe mit Freigabeanforderung liefern ein [Result](agent.md#result). Die Wiederherstellung kann auch `None` liefern.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `context` | Von der App festgelegt | Bei Bedarf | Keine | Aktuelle Rechte und Dienste. |
| `storage` | [Thread-Speicher](approval.md#thread-storage) | Vorschlag, Entscheidung und Wiederherstellung | Keine | Auf Aufrufer und Ressource beschränken. |
| `version` | string | Nein | `id` des Tools | Vertragsversion gespeicherter Aktionen. |
| `preview` | Boolescher Wert | Nein | `True` | Freigabe für einen neuen Vorschlag anfordern. |
| `approval_timeout_ms` | Ganzzahl | Nein | 900000 | Positive Gültigkeitsdauer pro Angebot in Millisekunden. |
| `action_id` | string | Entscheidung | — | Offenes Angebot identifizieren. |
| `action` | string | Entscheidung | — | `approve` oder `reject`. |
| `thread_id` | string | Wiederherstellung | — | Erneut zu öffnender Thread. |

## Aktionen

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen auf den zulässigen Bereich beschränkten `storage`. Setzen Sie `preview=False` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt.

Registrieren Sie für Schätzungen einen Lesezugriff, der den Preis liefert. Agenten und MCP-Server lehnen doppelte IDs auch für Lesezugriffe ab. Siehe [Aktionsdefinition](approval.md#define-an-action) und [Python-Referenz](../reference/python.md#tool).

Warten Sie bei Aktionen immer mit await auf das Ergebnis. Direkte Lesevorgänge behalten die synchrone oder asynchrone Aufrufweise der ursprünglichen Funktion bei.

Erlauben Sie die sofortige Ausführung, indem Sie für die reinen Schlüsselwortparameter `revision` und `action_id` Standardwerte festlegen und fehlende Werte behandeln.

## Freigabe anfordern

[Senden Sie ein Formular ohne Modell ab](approval.md#request-approval-from-a-form) oder [verwenden Sie den Chat](approval.md#request-approval-from-chat). Beide nutzen denselben [Ablauf für Bestätigung und Wiederherstellung](approval.md#confirm-or-decline).

Senden Sie JSON-Argumente. Validatoren können Pydantic-Modelle, Datumswerte mit oder ohne Uhrzeit und endliche Dezimalzahlen liefern. Halten Sie sie deterministisch. Bei der Freigabe werden die Werte aus den gespeicherten Argumenten rekonstruiert und das Angebot erneut geprüft.

Aktivieren Sie DEBUG beim Logger `agent_inside.tools`, um direkte Lesezugriffe und Aktionen zu verfolgen. Asynchrone Handler verwenden den Aufgabenabbruch von Python.

### Versionskonflikte

Hat sich der Versionsstand ohne Schreibvorgang geändert, geben Sie `{"status":"version_conflict"}` zurück. Der Aufrufer erhält `{"status":"not_executed"}`. Holen Sie eine neue Vorschau ein und fragen Sie erneut.

Sofortige Aufrufe liefern die geprüfte Ausgabe oder `{"status":"not_executed"}`. Lassen Sie Version und Zeitlimit weg. Es gibt weder freigegebenen Versionsstand noch Aktions-ID. Verwenden Sie zur dauerhaften Wiederherstellung die [Freigabe im Thread](approval.md).
