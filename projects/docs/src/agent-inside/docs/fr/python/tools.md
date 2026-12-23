---
title: "Outil · Python"
sourceRevision: a034f02fec19861fbab823b4e8e065b86f87c0b7ebcdb26ce252322d2a7e11da
---

## @tool()

Le nom de la fonction devient le nom de l’outil dans le chat et MCP.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `id` | string | Actions | Aucune | Identifiant stable, unique dans un registre. |
| `enabled` | Booléen ou prédicat | MCP | [Selon l’appelant](#context-and-permissions) | Vérifier le contexte de l’appelant actuel. |
| `preview` | Fonction | Actions | Lecture seule | Calculer l’[offre](approval.md#define-an-action) sans écriture. |
| `Docstring` | str | Chat et MCP | Aucune | Indiquer quand appeler l’outil. |
| `Parameter annotations` | Types Python | Entrées | — | Valider les arguments. Définir des valeurs par défaut pour les paramètres facultatifs. |
| `Return annotation` | Type Python | Oui | — | Valider le résultat public. |

Passez les trois premiers réglages au décorateur. Examinez le modèle d’entrée avec `inputs`. L’aperçu reçoit les entrées nommées et `context`. Le corps de la fonction exécute l’opération. Déclarez les paramètres injectés `context`, `revision` et `action_id` comme exclusivement nommés si vous les utilisez.

## Schémas

Pour les enregistrements, un [TypedDict](../../test/tools.py) permet d’exposer les créneaux et les tarifs disponibles tout en excluant les notes privées.

Le SDK préserve les contraintes `Annotated`, les validateurs et les sérialiseurs de Pydantic. Les appels directs en Python utilisent les noms des paramètres et renvoient des valeurs Python validées. Les agents et MCP utilisent les alias d’entrée du schéma et reçoivent des résultats sérialisés. Lors de la mise à niveau, vérifiez les annotations existantes, surtout les validateurs ou alias auparavant ignorés. Choisissez des validateurs et des fonctions de création des valeurs par défaut sans effets de bord. La validation peut se répéter à la reprise de l’approbation.

Utilisez une chaîne unique non vide par alias d’entrée. Par exemple, `quantity: Annotated[int, Field(validation_alias="units")]` accepte `quantity=2` en Python et `{"units": 2}` via MCP. L’approbation enregistre le JSON d’origine et le revalide à la restauration de la proposition. Les chemins et choix d’alias ne sont pas pris en charge.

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

## Appels directs

Les lectures acceptent `context` si déclaré. Les autres réglages concernent les actions.

Passez les arguments de la fonction et utilisez des arguments nommés pour les réglages ci-dessous. Pour une décision, omettez les arguments initiaux. Pour la récupération, passez l’identifiant du fil à la méthode `restore` de l’action. Les appels demandant une approbation renvoient un [Result](agent.md#result). La restauration peut aussi renvoyer `None`.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `context` | Défini par l’application | Au besoin | Aucune | Permissions et services actuels. |
| `storage` | [Stockage des fils](approval.md#thread-storage) | Proposition, décision et restauration | Aucune | Limiter à l’appelant et à la ressource. |
| `version` | string | Non | `id` de l’outil | Version du contrat des actions enregistrées. |
| `preview` | Booléen | Non | `True` | Demander l’approbation d’une nouvelle proposition. |
| `approval_timeout_ms` | Entier | Non | 900000 | Durée de validité positive en millisecondes par offre. |
| `action_id` | string | Décision | — | Identifier l’offre en attente. |
| `action` | string | Décision | — | `approve` ou `reject`. |
| `thread_id` | string | Restauration | — | Fil à rouvrir. |

## Actions

Par défaut, les actions demandent une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview=False` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate.

Pour les estimations, enregistrez une lecture qui renvoie le prix. Chaque agent ou serveur MCP refuse les identifiants en double, même pour les lectures. Consultez la [définition de l’action](approval.md#define-an-action) et la [référence Python](../reference/python.md#tool).

Utilisez toujours await pour les actions. Les lectures directes conservent le mode d’appel synchrone ou asynchrone de la fonction d’origine.

Pour autoriser l’exécution immédiate, donnez des valeurs par défaut aux paramètres exclusivement nommés `revision` et `action_id` et gérez leur absence.

## Demander une approbation

[Soumettez un formulaire sans modèle](approval.md#request-approval-from-a-form) ou [utilisez le chat](approval.md#request-approval-from-chat). Les deux suivent le même [processus de confirmation et de récupération](approval.md#confirm-or-decline).

Envoyez les arguments en JSON. Les validateurs peuvent produire des modèles Pydantic, des dates, des dates avec heure et des décimaux finis. Gardez-les déterministes. L’approbation reconstruit les valeurs à partir des arguments enregistrés et revérifie l’offre.

Activez DEBUG sur l’enregistreur `agent_inside.tools` pour suivre les lectures et actions directes. Les gestionnaires asynchrones utilisent l’annulation des tâches Python.

### Conflits de version

Si la révision a changé sans écriture, renvoyez `{"status":"version_conflict"}`. L’appelant reçoit `{"status":"not_executed"}`. Produisez un nouvel aperçu et redemandez l’approbation.

Les appels immédiats renvoient la sortie validée ou `{"status":"not_executed"}`. Omettez la version et le délai. Ces appels ne fournissent ni révision approuvée ni identifiant d’action. Utilisez l’[approbation dans un fil](approval.md) pour une récupération durable.
