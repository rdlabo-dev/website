---
title: "Agent · Python"
sourceRevision: 8b3241ffdd1375c2d44557e6702cf7989efd95f4ed4400b31d3792ceb6519778
---

Un agent permet au modèle d’appeler vos outils. Ici, le modèle déduit le nombre de convives de la question et `tables` fournit les créneaux disponibles.

## Agent()

Définissez `OPENAI_API_KEY` sur le serveur. Cet exemple envoie des requêtes payantes.

```sh
python -m pip install agent-inside openai
```

```python
import asyncio
from openai import AsyncOpenAI
from agent_inside.providers import create_openai
from agent_inside import Agent, tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

async def main():
    async with AsyncOpenAI() as client:
        model = create_openai(client)("gpt-4.1")
        agent = Agent(model, tools=[tables])
        result = await agent.run("Which times are available for four tonight?")
        if result.status == "completed":
            print(result.output)

asyncio.run(main())
```

La réponse devrait inclure 19:00 et 20:00.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `model` | [Modèle de chat](models.md) | Oui | — | Générer une réponse ou proposer des appels. |
| `tools` | Séquence de fonctions décorées | Non | Vide | N’enregistrer que les opérations utiles à cet agent. |
| `reviewer` | [Vérificateur](models.md#choose-a-separate-reviewer) | Non | Modèle de chat | Vérifier les appels proposés. |
| `version` | string | Avec des actions | Aucune | Identifier le contrat enregistré. |
| `logger` | [Enregistreur](../guides/context.md#observing-calls) | Non | Aucune | Consigner les diagnostics. |

<a id="async-run"></a>

## async agent.run()

Passez une question et utilisez des arguments nommés pour les options. Consultez [Contexte et historique](../guides/context.md) pour savoir ce que voit le modèle.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `question` | string | Tour avec question | — | Message de l’utilisateur. |
| `context` | Défini par l’application | Selon les outils | Aucune | Fournir les permissions et services actuels. |
| `storage` | [Stockage des fils](approval.md#thread-storage) | Actions ou fils enregistrés | Aucune | Enregistrer les tours pour l’appelant actuel. |
| `thread_id` | Chaîne UUID | Question de suivi | Nouveau fil avec stockage | Poursuivre une conversation enregistrée. |
| `prior` | Paires de chaînes | Non | Vide | Fournir des questions et réponses au premier tour. |
| `instructions` | string | Non | Aucune | Consignes de confiance de l’application pour ce tour. |
| `ephemeral` | Objet JSON | Non | Aucune | Informations visibles par le modèle pour ce tour. |
| `files` | [Pièces jointes](inputs.md#files) | Non | Vide | Envoyer les fichiers dans l’ordre. |
| `output` | Type Python | Non | Texte | Demander une [réponse typée](inputs.md#output). |
| `on_progress` | Fonction de rappel | Non | Aucune | Recevoir `generate`, `review` ou `read`. |
| `token_budget` | Entier | Non | Aucun budget personnalisé | Limiter les jetons de génération et de vérification. |
| `preview` | Booléen | Non | `True` | Exiger une approbation humaine. Seul l’hôte peut changer ce réglage. |
| `approval_timeout_ms` | Entier | Non | 900000 | Durée de validité positive en millisecondes par offre. |

### Décisions

Omettez la question. Fournissez seulement ces champs, le même `storage` délimité et un `context` à jour. Voir [Approbation et récupération](#approval-and-recovery).

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `action_id` | string | Oui | — | Utiliser l’identifiant de l’offre affichée. |
| `action` | string | Oui | — | Envoyer `approve` ou `reject` après le choix. |

### Résultat

Consultez `result.status` pour déterminer la suite dans l’application.

| État | Marche à suivre |
| --- | --- |
| `completed` | Lisez la réponse textuelle ou typée dans `result.output`. |
| `pending` | Affichez l’offre et demandez une décision, y compris si les conditions changent. |
| `executed` | Affichez la confirmation publique de `output` et rechargez l’enregistrement. |
| `rejected` | La personne a refusé. Laissez l’enregistrement intact. |
| `not_executed` | Le service confirme l’absence d’écriture. Actualisez les données avant de proposer une modification. |
| `outcome_unknown` | [Vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de réessayer. |

| Propriété | Type | Disponibilité |
| --- | --- | --- |
| `status` | string | Toujours. Voir les six états ci-dessus. |
| `thread_id` | string | Lorsqu’un identifiant de fil est renvoyé pour le stockage. |
| `output` | Texte ou réponse typée | `completed` fournit la réponse. `executed`, `rejected` et `not_executed` fournissent le texte du reçu. |
| `action_id` | string | Offre en attente ou reçu. |
| `tool_id` | string | Offre en attente uniquement. Identifie la définition de l’action. |
| `summary` | string | Offre en attente uniquement. |
| `changes` | Objet | Offre en attente uniquement. |
| `warnings` | Liste de chaînes | Facultatif pour une offre en attente. |
| `expires_at` | Entier | Offre en attente uniquement. Horodatage Unix en millisecondes. |

Interceptez `AgentError` de `agent_inside` et vérifiez `reason` et `limit_reason`. Les exceptions applicatives se propagent séparément. [Choisissez une mesure de récupération](../guides/recovery.md#stopped-turns) avant de répéter une écriture.

<a id="thread"></a>

## Questions de suivi

Passez `storage` pour enregistrer la conversation, lectures comprises. Omettez `thread_id` au début. Pour les questions suivantes, passez l’UUID renvoyé dans `thread_id`. À chaque appel, limitez le stockage à l’utilisateur authentifié et à la ressource. Ne partagez un agent que si ses outils et son contexte respectent ce périmètre.

```python
first = await agent.run("Which times are available for four tonight?", storage=storage)
if first.thread_id:
    next_turn = await agent.run("What about six?", thread_id=first.thread_id, storage=storage)
    print(next_turn.output)
```

Pour une seule lecture, omettez `storage`. Si l’application gère déjà l’historique, passez des paires question-réponse dans `prior`. Elles ne servent qu’au premier tour. Avec stockage, le SDK enregistre la nouvelle question et sa réponse sans copier les paires fournies dans le fil. Une question de suivi avec `thread_id` lit son propre historique et n’accepte pas `prior`.

## Approbation et reprise

Utilisez l’[agent configuré avec votre action de réservation](approval.md#request-approval-from-chat). L’application fournit le `context` du client authentifié et le `storage` limité à son périmètre.

```python
initial = await agent.run("Change my booking to four.", context=context, storage=storage)
```

Si `initial.status` vaut `pending`, l’application attend une décision. Affichez la cible, les modifications, les avertissements et l’échéance. Conservez les identifiants du fil et de l’action pour la récupération. Attendez que le client choisisse **Approuver** ou **Refuser**. Fermer la boîte de dialogue laisse l’offre en attente.

Après le choix du client, [envoyez la décision](approval.md#confirm-or-decline) avec un accès renouvelé à la même réservation. Utilisez `agent.run(action_id=action_id, action=action, context=context, storage=storage)`. Si les conditions changent, affichez la nouvelle offre et attendez une nouvelle décision. Seul `executed` confirme l’écriture.

Utilisez `agent.run(question, thread_id=thread_id, context=context, storage=storage)` pour une question de suivi et `await agent.restore(thread_id, context=context, storage=storage)` pour la récupération.

La restauration n’utilise que l’identifiant du fil, `context` et `storage`. Elle renvoie l’offre en cours, le reçu, un résultat indéterminé ou `None` en l’absence d’opération.

Si le résultat est incertain, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

Utilisez un seul [point de terminaison HTTP](../guides/http.md) pour le chat, l’approbation et la récupération. Les décisions et la récupération n’appellent pas le modèle.

`await agent.handle(scope, receive, send, context=context, storage=storage)` envoie la réponse et renvoie `None`.

| Argument ASGI obligatoire | Type | Rôle |
| --- | --- | --- |
| `scope` | Dictionnaire | Métadonnées de la requête HTTP. |
| `receive` | Fonction asynchrone | Lire les événements de requête. |
| `send` | Fonction asynchrone | Envoyer les événements de réponse. |

Les options de l’hôte sont `context`, `storage`, `instructions`, `ephemeral`, `token_budget`, `preview` et `approval_timeout_ms`, avec les [mêmes valeurs par défaut que pour une question](#async-run).

[Référence Python](../reference/python.md#agent) · [Contexte et historique](../guides/context.md) · [Fichiers et réponses typées](inputs.md)
