---
title: "Ein Tool, drei Einsatzmöglichkeiten"
sourceRevision: 7b0aa4b835e461d0209b7639b1442c9368242692cc293411001eb55a23c00829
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

Dieselbe Aktion `update` kann eine Buchung über ein Formular, den Chat oder MCP ändern. Ein direkter Aufruf führt die Änderung standardmäßig sofort aus. Nutzen Sie diese Variante, wenn Ihre App die Bestätigung bereits übernimmt.

Für die [Freigabe im Thread](../guides/approval.md) übermitteln Sie einem Agenten einen Vorschlag oder stellen die Aktion über MCP bereit. Auch ein Formular kann `agent.run(proposal)` ohne Modell nutzen.

## Was bleibt in Ihrer App?

Ändern Sie die Sitzplatzregeln einmal im Dienst. Alle drei Aufrufer erhalten die neue Verfügbarkeit.

Bei einer privaten Buchung identifiziert Ihre App den Aufrufer und stellt einen auf die Buchung beschränkten Dienst bereit. Das Tool steuert die zurückgegebenen Felder. Ihre App bindet weiterhin den MCP-Endpunkt ein und [schützt ihn](../guides/authorization.md).

[Tool-API für TypeScript](../typescript/README.md) · [Tool-API für Python](../python/README.md)
