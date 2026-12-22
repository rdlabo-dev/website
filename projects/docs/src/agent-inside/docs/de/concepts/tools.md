---
title: "Ein Tool, drei Einsatzmöglichkeiten"
sourceRevision: fa49ad9f95592f6c56e08a1eb93ddc5b2f8b0b158e8c3cc65e2278d27b01d168
---

Angenommen, Ihr Reservierungsdienst weiß bereits, wann ein Tisch frei ist. Er berücksichtigt Öffnungszeiten, Gästezahl und vorhandene Buchungen.

```ts
await venue.findTables(4)
```

Was muss ein Modell über diesen Code wissen? Den Vorgang, die möglichen Argumente und das zu erwartende Ergebnis. Die Regeln zur Platzierung von vier Gästen gehören in `venue.findTables`.

## Vorgang benennen

Hier sehen Sie das Tool für eine öffentliche Abfrage in TypeScript. Die Antwort liefert weiterhin der Dienst.

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
})

await tables({ guests: 4 })
```

In Python beschreiben Funktionsname, Docstring und Annotationen denselben Vorgang.

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return venue.find_tables(guests)

tables(4)
```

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

## Was bleibt in Ihrer App?

Ändern Sie die Sitzplatzregeln einmal im Dienst. Alle drei Aufrufer erhalten die neue Verfügbarkeit.

Bei einer privaten Buchung identifiziert Ihre App den Aufrufer und stellt einen auf die Buchung beschränkten Dienst bereit. Das Tool steuert die zurückgegebenen Felder. Ihre App bindet weiterhin den MCP-Endpunkt ein und [schützt ihn](../guides/authorization.md).

[Tool-API für TypeScript](../typescript/README.md) · [Tool-API für Python](../python/README.md)
