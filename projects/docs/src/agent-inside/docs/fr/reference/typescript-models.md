---
title: "Référence de l’API des modèles (TypeScript)"
sourceRevision: 9dc2214d11ac9e21215bb297338143c23e4f77cca831efbe34af701f5c5d9abf
---

## Valeurs acceptées par `model`

Passez le modèle renvoyé par votre fournisseur comme `model` à `createAgent()`. Par exemple, dans `openai('gpt-4.1')`, la fonction `openai()` accepte un nom de modèle. L’agent appelle `doGenerate()` sur l’objet renvoyé.

| Propriété | Types acceptés |
| --- | --- |
| `model` | Un `LanguageModelV4` de `@ai-sdk/provider` ou une implémentation de `Pick<LanguageModelV4, 'doGenerate'>`. Les deux peuvent inclure `reviewer?: DecisionProvider`. Pour le [routage](#route-questions-by-difficulty), affectez un modèle à chaque clé de `{ routine, reasoning, advanced }`. |
| `reviewer` | Un modèle de langage, un `Experimental_DecisionModelV4` d’AI SDK ou une fonction [`DecisionProvider`](typescript-model-providers.md#custom-decision-providers) de `@agent-inside/core`. |

- [Fournisseurs de modèles et fonctionnalités prises en charge](typescript-model-providers.md)
- [Fichiers et réponses typées](../typescript/agent.md#attach-images-and-pdfs)
- [Contexte de requête](context.md)

## Acheminer les questions selon leur difficulté

Affectez à `model` un objet contenant les trois modèles `{ routine, reasoning, advanced }`. Chaque valeur accepte les [mêmes types qu’un modèle unique](#what-model-accepts).

| Niveau | Rôle |
| --- | --- |
| `routine` | Classification et consultations simples |
| `reasoning` | Décisions fondées sur plusieurs résultats |
| `advanced` | Planification avec plusieurs contraintes |

### Comment le SDK choisit un modèle

Si les trois niveaux sont configurés, le SDK effectue un appel supplémentaire à `routine` par nouvelle question. Cet appel prend du temps et consomme des jetons du budget. La classification se fonde uniquement sur le texte de la question. Elle peut donc manquer des détails dans les messages précédents, fichiers, outils ou instructions de l’application.

Si le classifieur renvoie un résultat invalide ou choisit `routine` avec une confiance inférieure à 80 %, le SDK utilise `reasoning`.

Le modèle choisi propose des appels et rédige la réponse. Une consultation réussie conserve le même modèle. Si une proposition nécessite une correction, la tentative suivante monte d’un niveau, jusqu’à `advanced`. Chaque nouvelle question relance la sélection, même dans le même fil. L’approbation, le refus et la restauration se passent de classification.

## Choisir un vérificateur

### Ordre de sélection du vérificateur

Avec trois niveaux, `model` dans la liste ci-dessous désigne `routine`. Ce modèle compresse aussi l’historique. Un changement de niveau pendant un tour ne modifie pas le vérificateur.

1. Une valeur `reviewer` passée explicitement à `createAgent` est prioritaire.
2. Sinon, le SDK utilise `model.reviewer` si le fournisseur en propose un, comme `workersProvider`.
3. Sinon, `model` vérifie ses propres propositions.

Le SDK choisit le vérificateur à la création de l’agent. Si le vérificateur ne renvoie pas de verdict valide, le SDK arrête le tour sans changer de vérificateur.

### Redéfinir `reviewer`

Omettez `reviewer` pour utiliser la valeur par défaut. Pour la remplacer, choisissez l’une des options suivantes.

| Option de vérification | Valeur de `reviewer` | Évaluation d’une proposition |
| --- | --- | --- |
| Autre modèle de langage | `google('gemini-2.5-flash')` | Le modèle lit les instructions de vérification et rend un verdict. |
| Modèle de décision | `google.decisionModel('gemini-decision-2')` | Le point de terminaison Decisions choisit l’une des options fournies par le SDK. |
| Service de décision personnalisé | Une fonction `DecisionProvider` | Votre adaptateur associe la réponse du service à une option parmi les critères du SDK. |

Pour les requêtes avec pièces jointes et outils disponibles, choisissez un modèle de langage compatible avec les formats des fichiers. Avec un modèle de décision limité au texte, le SDK rejette la requête avant de générer une proposition ou une réponse. Avec trois niveaux, la classification peut déjà avoir entraîné des frais.

### Points contrôlés

- Lors des appels d’outils, le vérificateur peut refuser des arguments comme six convives quand l’utilisateur en a demandé quatre. Le SDK ignore l’appel et demande au modèle de corriger la proposition ou de demander des précisions. Le SDK n’autorise qu’une seule vérification supplémentaire de la même consultation. Si le modèle répète une modification refusée sans nouvelle consultation, le SDK l’invite à demander des précisions à l’utilisateur ou à expliquer ce qui reste incertain.
- Si des outils de modification sont disponibles, le vérificateur s’assure aussi que les réponses générées ne prétendent pas à tort qu’une modification a réussi. Il peut demander une correction dans la limite du budget restant pour le tour. Le SDK omet cette vérification en l’absence de tels outils.

La vérification compte dans le budget du tour. Le vérificateur voit les descriptions des arguments et, pour les consultations faisant intervenir plusieurs outils, les noms et champs des autres consultations autorisées. Un verdict favorable ne remplace pas l’[approbation de l’utilisateur](../typescript/approval.md) pour les modifications.


[Points de terminaison de décision et configuration du fournisseur](typescript-model-providers.md#decision-endpoint-support)
