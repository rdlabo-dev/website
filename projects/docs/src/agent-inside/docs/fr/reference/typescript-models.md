---
title: "Référence de l’API des modèles (TypeScript)"
sourceRevision: 8dfce31d2a931f1f1b81efec050641e297ca2d49eb8f06048fdd01976bace070
---

## Valeurs acceptées par `model`

Commencez avec un seul [modèle de langage](typescript-model-providers.md) dans `createAgent()`. Un modèle unique traite toutes les requêtes sans appel de classification. Omettez `router` dans cette configuration.

| Propriété | Valeurs acceptées |
| --- | --- |
| `model` | Passez un `LanguageModelV4` de `@ai-sdk/provider` ou une implémentation de `Pick<LanguageModelV4, 'doGenerate'>`. Pour le [routage](#route-questions-by-difficulty), passez un objet associant un modèle à chacune des clés `routine`, `reasoning` et `advanced`. |
| `router` | Facultatif, uniquement avec trois niveaux. Passez un modèle de langage qui classera chaque nouvelle question. Par défaut, il s’agit de `routine`. |

En diffusion continue, le SDK utilise `doStream` si le modèle l’implémente. Un modèle qui ne prend en charge que les réponses mises en mémoire tampon doit fournir uniquement `doGenerate`. Si une requête de diffusion échoue, le tour se termine sans deuxième requête.

## Acheminer les questions selon leur difficulté

| Niveau | Exemple de requête |
| --- | --- |
| `routine` | « À quelle heure ouvre le restaurant ? » |
| `reasoning` | « Quel menu coûte le moins cher pour six personnes, service compris ? » |
| `advanced` | « Planifie trois dîners pour six personnes avec un budget de 300 $ en tenant compte des allergies et des horaires d’ouverture. » |

Consultez [l’exemple de routage](../typescript/agent.md#route-questions-by-difficulty) pour voir comment configurer le fournisseur et effectuer une consultation avec plusieurs outils.

### Comment le SDK choisit un modèle

1. Le routeur reçoit la question en cours et les instructions de classification. Le SDK exclut les messages précédents, les instructions de l’application, les outils, les pièces jointes et les données de l’écran. Une relance comme « Et demain ? » peut manquer de contexte pour la classification.
2. Le routeur renvoie un niveau et un score de confiance. Si la classification est invalide ou si le routeur choisit `routine` avec un score inférieur à 80 %, le SDK se rabat sur `reasoning`.
3. Le modèle choisi reçoit le [contexte autorisé](context.md), propose des appels d’outils et rédige la réponse. Une consultation réussie conserve le même niveau. Une correction peut faire monter le niveau d’un cran, jusqu’à `advanced`.

La classification ajoute une requête par question, y compris pour les relances dans un fil enregistré. Elle compte dans le [budget de jetons](../typescript/agent.md#set-a-token-budget). L’approbation, le refus et la restauration ne passent pas par la classification. Même si vous fournissez un routeur distinct, le modèle `routine` assure la compression de la conversation.

## Migrer depuis une version avec vérification par un modèle

Retirez `reviewer` des options de l’agent et du modèle. Si vous utilisez le routage, remplacez les adaptateurs de décision par des [fournisseurs de modèles de langage](typescript-model-providers.md). Utilisez `router` uniquement pour choisir un niveau avant la génération. Le SDK ne demande plus à un second modèle de vérifier les appels proposés ni les déclarations de réussite.

Les imports réservés aux décisions `@agent-inside/core/openrouter` et `@agent-inside/core/vercel`, la fonction utilitaire `workersJev` et le type `DecisionProvider` ont été supprimés. `workersProvider` génère toujours des réponses. Supprimez les gestionnaires de l’étape de progression `review`, de `tool.review`, de `answer.review` et de `verdict`.

Examinez chaque appel qui définit `preview: false`. Ces modifications s’exécutent sans vérification par un second modèle ni confirmation humaine. Réservez l’exécution immédiate aux actions que l’hôte peut autoriser en toute sécurité dans ces conditions.

La validation des entrées peut accepter six convives alors que l’utilisateur en a demandé quatre. Lors de l’[approbation](../typescript/approval.md#request-approval-in-chat), affichez précisément la cible et les conditions de l’opération. Vérifiez de nouveau les autorisations et les règles métier à l’exécution et confirmez la modification à l’aide du reçu du service.
