---
title: "Boucle de l’agent"
sourceRevision: 56ef7843cb8953823e61cf89b48c79d9966f0043ea36e29d1718e445f1c3ecaf
---

Pour « Combien coûterait le repas pour quatre ? », l’application fournit le contexte du client actuel. Le modèle voit les outils autorisés et les informations publiques partagées par l’application.

1. Le modèle peut répondre, demander les informations manquantes ou proposer un appel d’outil.
2. Le SDK valide les arguments et demande une évaluation au regard de la requête et de la conversation. Un appel rejeté peut être corrigé dans la limite du budget du tour.
3. Une lecture ajoute son résultat public aux éléments disponibles pour l’étape suivante. Une modification suspend l’exécution en attendant l’[approbation](approval.md).
4. Le SDK renvoie la réponse finale ou la raison de l’arrêt. La fin d’un tour ne suffit pas à prouver qu’une écriture a réussi.

Si des actions sont disponibles, les réponses fondées sur des estimations ou sans élément fourni par un outil font l’objet d’une évaluation supplémentaire. Les réponses ordinaires en lecture seule en sont dispensées. Confirmez l’opération à l’aide du [reçu du service](recovery.md).

## Choisir la durée de vie d’une conversation

| Objectif | Point d’entrée | Données conservées |
| --- | --- | --- |
| Poser une seule question avec des outils de lecture | `agent.run(question)` | Aucun fil, même si le stockage est configuré |
| Réutiliser l’historique de l’application pour une lecture | Fournir les paires question-réponse autorisées dans `prior` lors de l’appel à `agent.run()` | L’application conserve l’historique |
| Continuer à discuter | Réutiliser le même objet fil et appeler `thread.run(question)` | Conversation en mémoire ou dans le stockage configuré |
| Proposer un chat via HTTP | `agent.handle(...)` | Une conversation si le stockage est configuré |
| Proposer un [formulaire modifié](approval.md) | Envoyer le nom de l’action et les entrées sans modèle | Nouveau fil pour la proposition |

Un agent doté d’outils de modification exige un stockage et une version de contrat. Même une question transmise par `agent.run()` démarre un fil pour permettre l’approbation et la reprise après un redémarrage.

Si les requêtes peuvent atteindre différentes instances, partagez un stockage limité au propriétaire authentifié et à la ressource autorisée. Recréez les outils autorisés et le contexte à chaque requête. Un identifiant de fil ne donne à lui seul aucun accès. En HTTP, envoyez la valeur `threadId` renvoyée avec la question suivante. En TypeScript, rouvrez le fil avec `agent.thread({ id })`. En Python, utilisez `agent.thread(id=id)`.

Un fil reprend à un point enregistré. Les échanges récents et les décisions en attente peuvent survivre à un redémarrage. Un appel de modèle en cours ne peut pas reprendre à mi-parcours. L’[exemple NestJS et PostgreSQL](../../examples/typescript/serverless-nestjs/README.md#continue-on-another-instance) traite les questions suivantes dans des processus distincts sans affinité de session.

Un tour autorise jusqu’à cinq requêtes de génération. La génération et l’évaluation partagent le budget de tokens. Voir les [limites de pagination et de conversation](../../BUILD.md#paging-and-conversation-limits). Les clients MCP exécutent leur propre boucle.

[Guide de développement](../README.md)
