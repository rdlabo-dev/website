---
title: "Outil · Python"
sourceRevision: 955b50c93ea26b0a6d84d8bd38fbeeab3176def1da75c8c1a19676cff9efab6d
---

Un outil de lecture est une fonction que vous pouvez appeler directement. Pour permettre à un autre appelant de l’utiliser, passez cette même fonction à un [agent](agent.md) ou à un [serveur MCP](mcp.md).

```sh
python -m pip install agent-inside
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

Le SDK préserve les contraintes `Annotated`, les validateurs et les sérialiseurs de Pydantic. Les appels directs en Python utilisent les noms des paramètres et renvoient des valeurs Python validées. Les agents et MCP utilisent les alias d’entrée du schéma et reçoivent des résultats sérialisés. Lors de la mise à niveau, vérifiez les annotations existantes, surtout les validateurs ou alias auparavant ignorés. Choisissez des validateurs et des fonctions de création des valeurs par défaut sans effets de bord. La validation peut se répéter à la reprise de l’approbation.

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

Par défaut, les actions demandent une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview=False` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate.

| Option | Rôle |
| --- | --- |
| `id` | Attribuer à chaque action un identifiant stable comme `booking.update`. Il est facultatif pour les lectures. |
| `preview` | Montrer la modification à la personne qui décide. |

Pour les estimations, enregistrez une lecture qui renvoie le prix. Chaque agent ou serveur MCP refuse les identifiants en double, même pour les lectures. Consultez la [définition de l’action](approval.md#define-an-action) et la [référence Python](../reference/python.md#tool).

Utilisez toujours await pour les actions. Les lectures directes conservent le mode d’appel synchrone ou asynchrone de la fonction d’origine.

Pour autoriser l’exécution immédiate, donnez des valeurs par défaut aux paramètres exclusivement nommés `revision` et `action_id` et gérez leur absence.

## Demander une approbation

[Soumettez un formulaire sans modèle](approval.md#request-approval-from-a-form) ou [utilisez le chat](approval.md#request-approval-from-chat). Les deux suivent le même [processus de confirmation et de récupération](approval.md#confirm-or-decline).

L’aperçu doit renvoyer un `summary` et une `revision` privée contenant chacun du texte non blanc, et un objet `changes` non vide. Les `warnings` facultatifs forment un tableau de chaînes. L’aperçu sérialisé ne doit pas dépasser 16 Kio.

Envoyez les arguments en JSON. Les validateurs peuvent produire des modèles Pydantic, des dates, des dates avec heure et des décimaux finis. Gardez-les déterministes. L’approbation reconstruit les valeurs à partir des arguments enregistrés et revérifie l’offre.

Activez DEBUG sur l’enregistreur `agent_inside.tools` pour suivre les lectures et actions directes. Les gestionnaires asynchrones utilisent l’annulation des tâches Python.

### Conflits de version

Si la révision a changé sans écriture, renvoyez `{"status":"version_conflict"}`. L’appelant reçoit `{"status":"not_executed"}`. Produisez un nouvel aperçu et redemandez l’approbation.

Les appels immédiats ne fournissent ni révision approuvée ni identifiant d’action. Utilisez l’[approbation dans un fil](approval.md) pour pouvoir récupérer l’état durablement.
