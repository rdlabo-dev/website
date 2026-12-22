---
title: "Outil · Python"
sourceRevision: 6d55ad99378e014b5e9c90a594c7dad1ca84608f84106eb51c8410dc611bc975
---

Appelez un outil de lecture directement, laissez un [agent](agent.md) l’appeler ou exposez-le via [MCP](mcp.md). Le wheel prend en charge CPython standard 3.12+ sous Linux (glibc 2.17+, x86-64 ou arm64), macOS arm64 et Windows x86-64.

```sh
python -m pip install agent-inside==0.3.0
```

## Lecture

Enregistrez ce code dans `lookup.py` et exécutez `python lookup.py`. Aucun modèle ni identifiant n’est nécessaire.

<!-- quickstart -->

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

times = tables(4)
print(", ".join(times))  # 19:00, 20:00
```

## Contexte et droits d’accès

Définissez `enabled` explicitement pour MCP. Réservez `enabled=True` aux données publiques. Pour un outil privé `booking`, utilisez `enabled=lambda ctx: ctx.allowed` et transmettez séparément le contexte de l’appelant connecté.

```python
booking(context=context)
```

Déduisez le contexte de la requête authentifiée. Limitez ses clients de services aux opérations autorisées et revérifiez les droits à l’exécution. Voir l’[exemple de réservation privée](../../test/tools.py).

## Schémas

Les annotations des paramètres définissent les entrées. Un paramètre `context` passé uniquement par mot-clé reste exclu des arguments du modèle. L’annotation de retour définit le résultat public. Utilisez un [TypedDict](../../test/tools.py) pour exposer uniquement les champs choisis et exclure les notes privées.

## Actions

Toute modification exige une approbation humaine. Utilisez `preview` pour la confirmation seule ou `preview_in_chat` pour partager une estimation en lecture seule dans le chat. Vérifiez la révision approuvée à la validation de la transaction et fournissez `reconcile` pour déterminer le résultat des écritures incertaines à partir de l’identifiant d’action.

[Approbation et reprise](drafts.md) · [Référence Python](../api/python.md#tool)
