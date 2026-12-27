---
title: "Référence de l’API des agents (TypeScript)"
sourceRevision: ce5a9adb3bedd09b093b30b4e766c5a0ead2b197c6ac080a64b3b53d8ac1c2d6
---

## createAgent()

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `model` | [Modèle de langage](typescript-models.md#what-model-accepts) ou [trois modèles](../typescript/agent.md#route-questions-by-difficulty) | Oui | — | Générer une réponse ou proposer des appels. |
| `tools` | Table d’outils nommés | Non | Vide | N’enregistrer que les opérations utiles à cet agent. |
| `limits.maxSteps` | Entier de 1 à 255 | Non | 5 | [Étapes par question](../typescript/agent.md#limit-steps-per-question), corrections comprises. Si la dernière étape achève une consultation, répète une consultation ou se solde par le rejet d’un appel d’outil proposé, le modèle peut encore répondre une fois sans outils. |
| `reviewer` | [Modèle de langage, modèle de décision ou `DecisionProvider`](../typescript/agent.md#choose-a-reviewer) | Non | `model.reviewer` ou `model` | Avec routage, `routine` fournit le vérificateur par défaut. Vérifier les appels proposés et, si des actions sont disponibles, détecter les réponses annonçant à tort une modification accomplie. |
| `version` | string | Avec des actions | Aucune | Identifier le contrat enregistré. |
| `logger` | [Enregistreur](logging.md) | Non | Aucune | Consigner les événements de diagnostic. |

## async agent.run()

Passez la question en premier argument et en second un objet contenant les propriétés souhaitées parmi les suivantes. Voir [Contexte et historique](context.md) pour savoir ce que voit le modèle.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `context` | Défini par l’application | Selon les outils | Aucune | Transmettre aux outils les valeurs fixées par l’application, les droits actuels et les services. |
| `storage` | [Stockage des fils](../typescript/storage.md) | Actions ou fils enregistrés | Aucune | Enregistrer les tours pour l’appelant actuel. |
| `newThreadId` | Chaîne UUID | Non | Généré si le stockage est activé | [Récupérer une première réponse](../typescript/storage.md#recover-a-missing-first-reply). Le stockage est nécessaire. Omettez `threadId`. |
| `threadId` | Chaîne UUID | Question de suivi | Nouveau fil avec stockage | [Poursuivre une conversation enregistrée](../typescript/agent.md#run-the-agent). |
| `instructions` | string | Non | Aucune | Consignes de confiance de l’application pour ce tour. |
| `ephemeral` | Objet JSON | Non | Aucune | Fournir au modèle les [éléments à prendre en compte](../typescript/agent.md#give-the-model-information-from-your-app) pour cette question. |
| `files` | [Pièces jointes](../typescript/agent.md#attach-images-and-pdfs) | Non | Vide | Envoyer les fichiers dans l’ordre. |
| `output` | Schéma d’objet | Non | Texte | Demander une [réponse typée](../typescript/agent.md#get-a-typed-response). |
| `tokenBudget` | Entier | Non | Aucun budget personnalisé | Limiter les jetons de classification, génération et vérification. |
| `preview` | Booléen | Non | `true` | Exiger une approbation humaine. Seul l’hôte peut changer ce réglage. |
| `approvalTimeoutMs` | Entier | Non | 900000 | Durée de validité positive en millisecondes par proposition. |
| `signal` | AbortSignal | Non | Aucune | Demander l’annulation. |

### Approuver ou refuser une proposition

Omettez la question. Fournissez uniquement ces champs, le même `storage` délimité, un `context` à jour et éventuellement `signal`. L’agent doit avoir une action enregistrée pour [accepter une décision](../typescript/approval.md#request-approval-in-chat).

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `actionId` | string | Oui | — | Utiliser l’identifiant de la proposition affichée. |
| `action` | string | Oui | — | Envoyer `approve` ou `reject` après le choix. |

## agent.stream()

Utilisez la même question et les mêmes options que pour `agent.run()`. Envoyez les décisions via `agent.run()`. L’appel de `agent.stream()` lance immédiatement le tour et renvoie un `StreamResult` à trois membres.

- Parcourez `stream` pour recevoir les [événements de progression, de texte et de réinitialisation](../typescript/agent.md#track-the-agent-loop). Le texte est provisoire. Pour les appels nécessitant une vérification de la réponse, une sortie structurée ou des pièces jointes, le texte attend le résultat final.
- Attendez `result` pour obtenir le résultat même si le flux n’émet aucun texte. Une déconnexion du fournisseur avant son signal de fin fait échouer le tour.
- Si vous arrêtez la lecture en avance, attendez `close()` pour annuler le tour et attendre le nettoyage. L’annulation ne peut défaire une écriture déjà lancée.

## Résultat

Examinez le `status` du résultat de `agent.run()` pour décider de la suite. En cas d’exception, vérifiez le [motif d’arrêt](errors.md#when-a-turn-stops).

| État | Marche à suivre |
| --- | --- |
| `completed` | Lisez la réponse textuelle ou typée dans `result.output`. |
| `pending` | [Présenter la proposition et demander une décision](../typescript/approval.md#request-approval-in-chat). |
| `executed` | Affichez la confirmation publique de `output` et rechargez l’enregistrement. |
| `rejected` | La personne a refusé. Laissez l’enregistrement intact. |
| `not_executed` | Le service confirme l’absence d’écriture. Actualisez les données avant de proposer une modification. |
| `outcome_unknown` | [Vérifiez le reçu d’origine](errors.md#when-the-outcome-is-unknown) avant de réessayer. |

| Propriété | Type | Disponibilité |
| --- | --- | --- |
| `status` | string | Toujours. Voir les six états ci-dessus. |
| `usage` | Usage | [Requêtes au modèle et jetons déclarés](../typescript/agent.md#log-calls-and-token-usage) pour cet appel uniquement. |
| `threadId` | string | Lorsqu’un identifiant de fil est renvoyé pour le stockage. |
| `output` | Texte ou réponse typée | `completed` fournit la réponse. `executed`, `rejected` et `not_executed` fournissent le texte du reçu. |
| `actionId` | string | Proposition en attente, reçu ou `outcome_unknown`. |
| `toolId` | string | Proposition en attente uniquement. Identifie la définition de l’outil. |
| `summary` | string | Proposition en attente uniquement. |
| `changes` | Objet | Proposition en attente uniquement. |
| `warnings` | Liste de chaînes | Facultatif pour une proposition en attente. |
| `expiresAt` | Entier | Proposition en attente uniquement. Horodatage Unix en millisecondes. |

## Traiter un tour interrompu

Interceptez `AgentError` de `@agent-inside/core` et vérifiez `reason` et `limitReason`. Les exceptions applicatives se propagent séparément. [Choisissez une mesure de récupération](errors.md#when-a-turn-stops) avant de répéter une écriture.

## async agent.restore()

`await agent.restore(threadId, { context, storage })` renvoie la [conversation enregistrée et le dernier résultat](../typescript/agent.md#retrieve-a-conversation). Fournissez `context` si les outils l’exigent.

## async agent.handle()

Traitez les questions, décisions et demandes de restauration sur un [point de terminaison HTTP authentifié](../examples/http.md) unique.

`return agent.handle(request, { context, storage })` reçoit une requête Fetch `request` et renvoie une `Promise<Response>`.

Les options de l’hôte sont `context`, `storage`, `instructions`, `ephemeral`, `tokenBudget`, `preview` et `approvalTimeoutMs`, avec les [mêmes valeurs par défaut que pour une question](#async-agentrun).

[Référence TypeScript](@agent-inside.core.md#createagent)
