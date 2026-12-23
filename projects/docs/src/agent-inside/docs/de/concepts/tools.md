---
title: "Ein Tool, drei Einsatzmöglichkeiten"
sourceRevision: 9399149974888e76eeb860a720ce6ab7ee0d09ea06523b242fb566f31bdc8734
---

Ihr Buchungsdienst berücksichtigt bereits Öffnungszeiten, Gruppengröße und vorhandene Reservierungen. Wie können Chat und MCP dieselben Regeln nutzen?

## Vorgang benennen

Ein Tool namens `tables` beschreibt die Abfrage, validiert die Gästezahl und gibt verfügbare Uhrzeiten zurück. Für vier Personen ruft sein Handler in TypeScript `venue.findTables(4)` oder in Python `venue.find_tables(4)` auf. Welche Tische frei sind, entscheidet weiterhin Ihr Dienst.

## Wer übergibt die Argumente?

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Reservation service"]
```

| Aufrufer | Wer liefert `guests`? | Wann erfolgt die Abfrage? |
| --- | --- | --- |
| App | Ihr Code übergibt die Gästezahl aus einem Formular. | Wenn Ihr Code `tables` aufruft. |
| In-App-Chat | Das Modell leitet `4` aus „Ein Tisch für vier?“ ab. | Wenn der [Agent Harness](agent-loop.md) den Aufrufvorschlag akzeptiert. |
| MCP | Der Client sendet `{"guests": 4}`. | Wenn der Server einen autorisierten Tool-Aufruf erhält. |

## Wie funktionieren Änderungen?

Ihre App definiert die Buchungsaktion einmal und verwendet sie in Formularen, Chat und MCP.
In den Beispielen heißt sie [`updateBooking`](../typescript/approval.md#define-an-action) in TypeScript und [`update_booking`](../python/approval.md#define-an-action) in Python.
Eine Aktion mit Vorschau fordert standardmäßig auch beim Funktionsaufruf eine Freigabe an.

Rufen Sie für die [Freigabe im Thread](../guides/approval.md) dieselbe Funktion erst mit den bearbeiteten Werten und dann mit der Entscheidung des Gastes auf. Ein Formular braucht kein Modell.

## Was bleibt in Ihrer App?

Ändern Sie die Sitzplatzregeln einmal im Dienst. Alle drei Aufrufer erhalten die neue Verfügbarkeit.

Bei einer privaten Buchung identifiziert Ihre App den Aufrufer und stellt einen auf die Buchung beschränkten Dienst bereit. Das Tool steuert die zurückgegebenen Felder. Ihre App bindet weiterhin den MCP-Endpunkt ein und [schützt ihn](../guides/authorization.md).

[Tool-API für TypeScript](../typescript/tools.md) · [Tool-API für Python](../python/tools.md)
