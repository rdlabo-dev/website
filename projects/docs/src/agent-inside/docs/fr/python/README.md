---
title: "Outil · Python"
sourceRevision: 020c57ddee0acda307d534937c73b4e7506341882847bcbc497cc4eedabcde14
---

Un outil de lecture est une fonction que vous pouvez appeler directement. Pour permettre à un autre appelant de l’utiliser, passez cette même fonction à un [agent](agent.md) ou à un [serveur MCP](mcp.md).

```sh
python -m pip install agent-inside==0.3.0
```

Le wheel prend en charge CPython standard 3.12+ sous Linux (glibc 2.17+, x86-64 ou arm64), macOS arm64 et Windows x86-64.

## Lecture

Enregistrez ce code dans `lookup.py` et exécutez `python lookup.py`. Aucun modèle ni clé API n’est nécessaire.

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

Pour quatre personnes, la recherche renvoie deux créneaux. Pour six, `tables(6)` renvoie uniquement `["20:00"]`.

## @tool()

Le nom de la fonction devient le nom de l’outil dans le chat et MCP.

| Définition | Rôle |
| --- | --- |
| Docstring | Indiquer au modèle quand utiliser l’outil. |
| Annotations des paramètres | Valider les arguments fournis par l’appelant. |
| Annotation de retour | Valider le résultat public. |
| Corps de la fonction | Appeler le service avec les arguments validés. |
| `enabled` | [Contrôler l’accès](#context-and-permissions) pour chaque appelant. |

## Schémas

Pour les enregistrements, un [TypedDict](../../test/tools.py) permet d’exposer les créneaux et les tarifs disponibles tout en excluant les notes privées.

Gardez le paramètre `context` de l’appelant accessible uniquement par mot-clé. Le SDK le fournit séparément des arguments du modèle.

## Contexte et droits d’accès

| `enabled` | Lecture directe | Chat | MCP |
| --- | --- | --- | --- |
| Omis | Autorisée | Disponible | Échec de l’enregistrement |
| `True` | Autorisée | Disponible | Disponible |
| `False` | Refusée | Masqué | Masqué |
| Prédicat | Autorisée si vrai | Visible si vrai | Visible si vrai |

Utilisez `True` pour les données publiques. Pour les réservations privées, déduisez [`context`](../guides/context.md) de l’identité du client connecté et revérifiez ses droits dans le service.

```python
@tool(enabled=lambda ctx: ctx.allowed)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

booking(context=context)
```

## Actions

Une lecture renvoie des données. Une action propose une modification et attend l’approbation.

| Option | Rôle |
| --- | --- |
| `preview` | Montrer la modification à la personne qui décide. |
| `preview_in_chat` | Permettre aussi au modèle de demander une estimation en lecture seule. |
| `reconcile` | Retrouver le reçu par identifiant d’action si la réponse se perd. |

Choisissez une option d’aperçu et fournissez `reconcile`. Voir la [définition de l’action](approval.md#define-an-action) et la [référence Python](../reference/python.md#tool).
