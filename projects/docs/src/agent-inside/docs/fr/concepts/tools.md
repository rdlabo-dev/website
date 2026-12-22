---
title: "Un outil, trois usages"
sourceRevision: fa49ad9f95592f6c56e08a1eb93ddc5b2f8b0b158e8c3cc65e2278d27b01d168
---

Supposons que votre service de réservation sache déjà quand une table est libre. Il tient compte des heures d’ouverture, du nombre de convives et des réservations existantes.

```ts
await venue.findTables(4)
```

Que doit savoir le modèle de ce code ? L’opération, les arguments qu’il peut fournir et le résultat attendu. Les règles pour installer quatre convives relèvent de `venue.findTables`.

## Nommer l’opération

Voici l’outil TypeScript pour une recherche publique. C’est toujours le service qui fournit la réponse.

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

En Python, le nom de la fonction, sa docstring et ses annotations décrivent la même opération.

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

## Qui fournit les arguments ?

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Reservation service"]
```

| Appelant | Qui fournit `guests` ? | Quand la recherche s’exécute-t-elle ? |
| --- | --- | --- |
| Application | Votre code transmet le nombre de convives du formulaire. | Quand votre code appelle `tables`. |
| Chat intégré | Le modèle déduit `4` de « Une table pour quatre ? » | Quand [Agent Harness](agent-loop.md) accepte l’appel proposé. |
| MCP | Le client envoie `{"guests": 4}`. | Quand le serveur reçoit un appel d’outil autorisé. |

## Ce qui reste dans l’application

Modifiez les règles de placement une seule fois dans le service. Les trois appelants obtiennent les nouvelles disponibilités.

Pour une réservation privée, l’application identifie l’appelant et fournit un service limité à cette réservation. L’outil détermine les champs renvoyés. L’application reste responsable du montage et de la [protection du point de terminaison MCP](../guides/authorization.md).

[API des outils TypeScript](../typescript/README.md) · [API des outils Python](../python/README.md)
