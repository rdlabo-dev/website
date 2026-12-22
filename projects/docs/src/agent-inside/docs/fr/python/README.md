---
title: "Outil · Python"
sourceRevision: 1d88648045fa1ec446d5bc159e0b027691b6df47dc27105f440fe6a8b805a0cd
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

Les agents et MCP exigent une approbation pour les modifications. Par défaut, appeler une action comme une fonction l’exécute immédiatement.

| Option | Rôle |
| --- | --- |
| `id` | Attribuer à chaque action un identifiant stable comme `booking.update`. Il est facultatif pour les lectures. |
| `preview` | Montrer la modification à la personne qui décide. |
| `preview_in_chat` | Permettre aussi au modèle de demander une estimation en lecture seule. |
| `reconcile` | Retrouver le reçu par identifiant d’action si la réponse se perd. |

Choisissez une option d’aperçu. Fournissez `reconcile` pour les agents et MCP. Chaque agent ou serveur MCP refuse les identifiants en double, y compris ceux des lectures. Voir la [définition de l’action](approval.md#define-an-action) et la [référence Python](../reference/python.md#tool).

## Afficher un aperçu et enregistrer via le même point de terminaison

Pour un formulaire doté de son propre processus d’approbation, activez le mode aperçu dans le code du serveur. Passez la réservation authentifiée en contexte. N’acceptez du client que les données d’entrée et, éventuellement, l’empreinte.

```python
def quote(guests, *, context):
    return context.quote(guests)


@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=quote)
def update(guests: int, *, context) -> int:
    return context.save(guests)


async def submit(booking, guests, received_hash=None):
    return await update(guests, context=booking, preview=True, hash=received_hash)
```

1. Omettez l’empreinte pour obtenir `{preview, hash}`. Affichez le résumé, les changements et les éventuels avertissements. La révision reste privée.
2. Après confirmation, envoyez les mêmes données et la même empreinte. Si l’empreinte correspond, l’action s’exécute une fois par appel sans régénérer l’aperçu et renvoie la sortie validée. Sinon, vous recevez un nouvel aperçu. Donnez à la réponse de prévisualisation une structure distincte de celle de votre sortie.
3. Avant d’écrire, revérifiez les droits, la cible et les conditions actuelles dans votre service. L’empreinte couvre l’identifiant de l’outil et l’entrée JSON validée. Tout le monde peut la calculer. Elle ne prouve ni le consentement ni l’actualité des données et ne peut empêcher la réexécution d’une requête déjà envoyée.

Si le gestionnaire de modification renvoie `{"status":"version_conflict"}`, l’appel direct renvoie uniquement `{"status":"not_executed"}`. Rechargez l’enregistrement et demandez une nouvelle décision. Le schéma de réussite ne s’applique qu’aux écritures terminées.

Le mode aperçu utilise la même entrée JSON normalisée pour le calcul de l’empreinte, l’aperçu et l’exécution. Utilisez des clés de type chaîne et des tableaux explicites lorsque l’ordre importe. Conservez le même SDK pour les deux requêtes.

Les appels directs vérifient `enabled` et valident l’entrée et la sortie d’exécution. Ils ne fournissent ni révision ni identifiant d’action gérés par le SDK. Votre application gère l’approbation et les envois en double. Pour permettre la récupération à partir d’un stockage persistant, utilisez [l’approbation dans un fil](approval.md).

Pour les actions, réservez `preview` et `hash` à l’appelant. Pour prendre en charge les deux modes d’appel, donnez une valeur par défaut aux paramètres nommés obligatoirement passés par mot-clé `revision` et `action_id`, et traitez explicitement leur absence.
