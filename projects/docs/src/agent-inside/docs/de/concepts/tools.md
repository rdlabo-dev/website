---
title: "Ein Tool, drei Einsatzmöglichkeiten"
sourceRevision: c4617fafd12e340d3b9f38dd9ab49fbf8dbe23cff692c5d3e555787c2a19e3c7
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

Dieselbe Aktion `update` kann eine Buchung über ein Formular, den Chat oder MCP ändern.
Eine Aktion mit Vorschau fordert standardmäßig auch beim Funktionsaufruf eine Freigabe an.

Rufen Sie für die [Freigabe im Thread](../guides/approval.md) dieselbe Funktion erst mit den bearbeiteten Werten und dann mit der Entscheidung des Gastes auf. Ein Formular braucht kein Modell.

## Was bleibt in Ihrer App?

Ändern Sie die Sitzplatzregeln einmal im Dienst. Alle drei Aufrufer erhalten die neue Verfügbarkeit.

Bei einer privaten Buchung identifiziert Ihre App den Aufrufer und stellt einen auf die Buchung beschränkten Dienst bereit. Das Tool steuert die zurückgegebenen Felder. Ihre App bindet weiterhin den MCP-Endpunkt ein und [schützt ihn](../guides/authorization.md).

[Tool-API für TypeScript](../typescript/README.md) · [Tool-API für Python](../python/README.md)
