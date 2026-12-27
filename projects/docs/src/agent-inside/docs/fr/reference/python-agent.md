---
title: "Référence de l’API des agents (Python)"
sourceRevision: 3e417f4ab01815b2eb68b1ecb8a117b40b23721db1d669d84b0e5bee3aeee441
---

## Agent()

| Paramètre | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `model` | [Objet avec `generate`](python-models.md#what-model-accepts) ou [trois modèles](../python/agent.md#route-questions-by-difficulty) | Oui | — | Générer une réponse ou proposer des appels. |
| `router` | [Objet avec `generate`](python-models.md#how-the-sdk-selects-a-model) | Non | `routine` avec trois niveaux | Sélectionne le niveau qui traite chaque question. Omettez-le avec un seul modèle. |
| `tools` | Séquence de fonctions décorées | Non | Vide | N’enregistrer que les opérations utiles à cet agent. |
| `limits["max_steps"]` | Entier de 1 à 255 | Non | 5 | [Étapes par question](../python/agent.md#limit-steps-per-question), corrections comprises. Si la dernière étape achève ou répète une consultation, le modèle peut encore répondre une fois sans outils. |
| `version` | string | Avec des actions | Aucune | Identifier le contrat enregistré. |
| `logger` | [Enregistreur](logging.md) | Non | Aucune | Consigner les événements de diagnostic. |

## async agent.run()

Passez la question puis les arguments nommés éventuels. Voir [Contexte et historique](context.md) pour savoir ce que voit le modèle.

| Paramètre | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `question` | string | Tour avec question | — | Message de l’utilisateur. |
| `context` | Défini par l’application | Selon les outils | Aucune | Transmettre aux outils les valeurs fixées par l’application, les droits actuels et les services. |
| `storage` | [Stockage des fils](../python/storage.md) | Actions ou fils enregistrés | Aucune | Enregistrer les tours pour l’appelant actuel. |
| `new_thread_id` | Chaîne UUID | Non | Généré si le stockage est activé | [Récupérer une première réponse](../python/storage.md#recover-a-missing-first-reply). Le stockage est nécessaire. Omettez `thread_id`. |
| `thread_id` | Chaîne UUID | Question de suivi | Nouveau fil avec stockage | [Poursuivre une conversation enregistrée](../python/agent.md#run-the-agent). |
| `instructions` | string | Non | Aucune | Consignes de confiance de l’application pour ce tour. |
| `ephemeral` | Objet JSON | Non | Aucune | Informations visibles par le modèle pour ce tour. |
| `files` | [Pièces jointes](../python/agent.md#attach-images-and-pdfs) | Non | Vide | Envoyer les fichiers dans l’ordre. |
| `output` | Type Python | Non | Texte | Demander une [réponse typée](../python/agent.md#get-a-typed-response). |
| `token_budget` | Entier | Non | Aucun budget personnalisé | Vérifier le nombre de jetons disponibles avant chaque requête de classification ou de génération. |
| `preview` | Booléen | Non | `True` | Exiger une approbation humaine. Seul l’hôte peut changer ce réglage. |
| `approval_timeout_ms` | Entier | Non | 900000 | Durée de validité positive en millisecondes par proposition. |

### Approuver ou refuser une proposition

Omettez la question. Fournissez uniquement ces champs, le même `storage` délimité et un `context` à jour. L’agent doit avoir une action enregistrée pour [accepter une décision](../python/approval.md#request-approval-in-chat).

| Paramètre | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `action_id` | string | Oui | — | Utiliser l’identifiant de la proposition affichée. |
| `action` | string | Oui | — | Envoyer `approve` ou `reject` après le choix. |

## agent.stream()

Utilisez la même question et les mêmes options que pour `agent.run()`. Envoyez les décisions via `agent.run()`. L’appel de `agent.stream()` lance immédiatement le tour et renvoie un `StreamResult` à trois membres.

- Parcourez `stream` pour recevoir les [événements de progression, de texte et de réinitialisation](../python/agent.md#track-the-agent-loop). Le texte est provisoire. Les tours avec actions autorisées, sortie structurée ou pièces jointes ne livrent le texte qu’avec le résultat final.
- Attendez `result` pour obtenir le résultat même si le flux n’émet aucun texte. Une déconnexion du fournisseur avant son signal de fin fait échouer le tour.
- Si vous arrêtez la lecture en avance, attendez `close()` pour annuler le tour et attendre le nettoyage. L’annulation ne peut défaire une écriture déjà lancée.

## Résultat

Consultez `result.status` pour déterminer la suite dans l’application.

| État | Marche à suivre |
| --- | --- |
| `completed` | Lisez la réponse textuelle ou typée dans `result.output`. |
| `pending` | [Présenter la proposition et demander une décision](../python/approval.md#approve-or-reject). |
| `executed` | Affichez la confirmation publique de `output` et rechargez l’enregistrement. |
| `rejected` | La personne a refusé. Laissez l’enregistrement intact. |
| `not_executed` | Le service confirme l’absence d’écriture. Actualisez les données avant de proposer une modification. |
| `outcome_unknown` | [Vérifiez le reçu d’origine](errors.md#when-the-outcome-is-unknown) avant de réessayer. |

| Attribut | Type | Disponibilité |
| --- | --- | --- |
| `status` | string | Toujours. Voir les six états ci-dessus. |
| `usage` | Usage | [Requêtes au modèle et jetons déclarés](../python/agent.md#log-calls-and-token-usage) pour cet appel uniquement. |
| `thread_id` | string | Lorsqu’un identifiant de fil est renvoyé pour le stockage. |
| `output` | Texte ou réponse typée | `completed` fournit la réponse. `executed`, `rejected` et `not_executed` fournissent le texte du reçu. |
| `action_id` | string | Proposition en attente, reçu ou `outcome_unknown`. |
| `tool_id` | string | Proposition en attente uniquement. Identifie la définition de l’outil. |
| `summary` | string | Proposition en attente uniquement. |
| `changes` | Objet | Proposition en attente uniquement. |
| `warnings` | Liste de chaînes | Facultatif pour une proposition en attente. |
| `expires_at` | Entier | Proposition en attente uniquement. Horodatage Unix en millisecondes. |

## Traiter un tour interrompu

Interceptez `AgentError` de `agent_inside` et vérifiez `reason` et `limit_reason`. Les exceptions applicatives se propagent séparément. [Choisissez une mesure de récupération](errors.md#when-a-turn-stops) avant de répéter une écriture.

## async agent.restore()

`await agent.restore(thread_id, context=context, storage=storage)` renvoie la [conversation enregistrée et le dernier résultat](../python/agent.md#retrieve-a-conversation). Fournissez `context` si les outils l’exigent.

Pour restaurer une réponse structurée provenant de `run` ou `stream`, passez son schéma d’objet dans `output`. Le schéma doit accepter le JSON enregistré sans en modifier la valeur. Une réponse en texte brut, une ancienne réponse sans indication de sortie structurée ou des données incompatibles déclenchent `thread_conflict`. Omettez `output` pour lire la réponse enregistrée sous forme de texte. Cette option concerne uniquement les réponses `completed`.

## async agent.handle()

Traitez les questions, décisions et demandes de restauration sur un [point de terminaison HTTP authentifié](../examples/http.md) unique.

`await agent.handle(scope, receive, send, context=context, storage=storage)` envoie la réponse et renvoie `None`.

| Argument ASGI obligatoire | Type | Rôle |
| --- | --- | --- |
| `scope` | Dictionnaire | Métadonnées de la requête HTTP. |
| `receive` | Fonction asynchrone | Lire les événements de requête. |
| `send` | Fonction asynchrone | Envoyer les événements de réponse. |

Les options de l’hôte sont `context`, `storage`, `instructions`, `ephemeral`, `token_budget`, `preview` et `approval_timeout_ms`, avec les [mêmes valeurs par défaut que pour une question](#async-agentrun).

[Référence Python](python.md#agent)
