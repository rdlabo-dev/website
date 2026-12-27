---
title: "Référence de l’API des modèles (Python)"
sourceRevision: 997297cad9ab68166e3967da1a7654dbfe1f17a5f98f67250b987864f9f18b86
---

## Valeurs acceptées par `model`

Commencez avec un seul [modèle de langage](python-model-providers.md) dans `Agent()`. Un modèle unique traite toutes les requêtes sans appel de classification. Omettez `router` dans cette configuration.

| Argument | Valeurs acceptées |
| --- | --- |
| `model` | Passez un objet doté d’une méthode `generate`. Pour le [routage](#route-questions-by-difficulty), passez un dictionnaire associant un modèle à chacune des clés `routine`, `reasoning` et `advanced`. |
| `router` | Facultatif, uniquement avec trois niveaux. Passez un modèle de langage qui classera chaque nouvelle question. Par défaut, il s’agit de `routine`. |

## Acheminer les questions selon leur difficulté

| Niveau | Exemple de requête |
| --- | --- |
| `routine` | « À quelle heure ouvre le restaurant ? » |
| `reasoning` | « Quel menu coûte le moins cher pour six personnes, service compris ? » |
| `advanced` | « Planifie trois dîners pour six personnes avec un budget de 300 $ en tenant compte des allergies et des horaires d’ouverture. » |

Consultez [l’exemple de routage](../python/agent.md#route-questions-by-difficulty) pour voir comment configurer le fournisseur et effectuer une consultation avec plusieurs outils.

### Comment le SDK choisit un modèle

1. Le routeur reçoit la question en cours et les instructions de classification. Le SDK exclut les messages précédents, les instructions de l’application, les outils, les pièces jointes et les données de l’écran. Une relance comme « Et demain ? » peut manquer de contexte pour la classification.
2. Le routeur renvoie un niveau et un score de confiance. Si la classification est invalide ou si le routeur choisit `routine` avec un score inférieur à 80 %, le SDK se rabat sur `reasoning`.
3. Le modèle choisi reçoit le [contexte autorisé](context.md), propose des appels d’outils et rédige la réponse. Une consultation réussie conserve le même niveau. Une correction peut faire monter le niveau d’un cran, jusqu’à `advanced`.

La classification ajoute une requête par question, y compris pour les relances dans un fil enregistré. Elle compte dans le [budget de jetons](../python/agent.md#set-a-token-budget). L’approbation, le refus et la restauration ne passent pas par la classification. Même si vous fournissez un routeur distinct, le modèle `routine` assure la compression de la conversation.

## Migrer depuis une version avec vérification par un modèle

Retirez l’argument `reviewer` et tous les appels à `decision()` ou `decision_model()`. Les modèles personnalisés n’ont besoin que de [`generate`](python-model-providers.md#implement-generate). Le SDK n’appelle plus la méthode `review()` d’un modèle personnalisé, même si celle-ci vérifiait auparavant par défaut les propositions et les déclarations de réussite. Utilisez `router` uniquement pour choisir un niveau avant la génération.

Supprimez les gestionnaires de l’étape de progression `review`, de `tool.review`, de `answer.review` et de `verdict`.

Examinez chaque appel qui définit `preview=False`. Ces modifications s’exécutent sans vérification par un second modèle ni confirmation humaine. Réservez l’exécution immédiate aux actions que l’hôte peut autoriser en toute sécurité dans ces conditions.

La validation des entrées peut accepter six convives alors que l’utilisateur en a demandé quatre. Lors de l’[approbation](../python/approval.md#request-approval-in-chat), affichez précisément la cible et les conditions de l’opération. Vérifiez de nouveau les autorisations et les règles métier à l’exécution et confirmez la modification à l’aide du reçu du service.
