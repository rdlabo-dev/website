---
title: "Référence de l’API des modèles (Python)"
sourceRevision: b256a45aec48b802c48c9cd8acaee6f53fe22fdff0e1c1007166a113ca934b61
---

## Valeurs acceptées par `model`

Passez l’objet renvoyé par `create_openai(client)("gpt-4.1")`. La chaîne sélectionne un modèle chez le fournisseur. L’agent appelle les méthodes de l’objet obtenu.

| Argument | Annotation de type Python | Comportement requis |
| --- | --- | --- |
| `model` | `object` | Fournissez `generate` pour les propositions et réponses, et `review` si le même objet assure la vérification. Pour le [routage](#route-questions-by-difficulty), passez un dictionnaire avec un modèle pour chacune des clés `routine`, `reasoning` et `advanced`. |
| `reviewer` | `Any` | Fournissez `review` via un adaptateur de chat, un adaptateur de décision ou une [implémentation personnalisée](python-model-providers.md#custom-providers). |

- [Fournisseurs de modèles et fonctionnalités prises en charge](python-model-providers.md)
- [Fichiers et réponses typées](../python/agent.md#attach-images-and-pdfs)
- [Contexte de requête](context.md)

## Acheminer les questions selon leur difficulté

| Niveau | Exemple de requête |
| --- | --- |
| `routine` | « À quelle heure ouvre le restaurant ? » |
| `reasoning` | « Quel menu coûte le moins cher pour six personnes, service compris ? » |
| `advanced` | « Planifie trois dîners pour six personnes avec un budget de 300 $ en tenant compte des allergies et des horaires d’ouverture. » |

### Comment le SDK choisit un modèle

Si les trois niveaux sont configurés, le SDK effectue un appel supplémentaire à `routine` par nouvelle question. Cet appel prend du temps et consomme des jetons du budget. La classification se fonde uniquement sur le texte de la question. Elle peut donc manquer des détails dans les messages précédents, fichiers, outils ou instructions de l’application.

Si le classifieur renvoie un résultat invalide ou choisit `routine` avec une confiance inférieure à 80 %, le SDK utilise `reasoning`.

Le modèle choisi propose des appels et rédige la réponse. Une consultation réussie conserve le même modèle. Si une proposition nécessite une correction, la tentative suivante monte d’un niveau, jusqu’à `advanced`. Chaque nouvelle question relance la sélection, même dans le même fil. L’approbation, le refus et la restauration se passent de classification.

## Choisir un vérificateur

### Ordre de sélection du vérificateur

Avec trois niveaux, `model` dans la liste ci-dessous désigne `routine`. Ce modèle compresse aussi l’historique. Un changement de niveau pendant un tour ne modifie pas le vérificateur.

1. Si vous passez `reviewer` à `Agent`, le SDK appelle sa méthode `review`.
2. Sinon, le SDK appelle `model.review`.

Le SDK choisit le vérificateur à la création de l’agent. Si le vérificateur ne renvoie pas de verdict valide, le SDK arrête le tour sans changer de vérificateur.

### Redéfinir `reviewer`

Omettez `reviewer` pour utiliser la valeur par défaut. Pour la remplacer, choisissez l’une des options suivantes.

| Option de vérification | Valeur de `reviewer` | Évaluation d’une proposition |
| --- | --- | --- |
| Autre modèle de langage | `google("gemini-2.5-flash")` | Le modèle lit les instructions de vérification et rend un verdict. |
| Modèle de décision | `google.decision_model("gemini-decision-2")` | Le point de terminaison Decisions choisit l’une des options fournies par le SDK. |

Pour les requêtes avec pièces jointes et outils disponibles, choisissez un modèle de langage compatible avec les formats des fichiers. Avec un modèle de décision limité au texte, le SDK rejette la requête avant de générer une proposition ou une réponse. Avec trois niveaux, la classification peut déjà avoir entraîné des frais.

### Points contrôlés

- Lors des appels d’outils, le vérificateur peut refuser des arguments comme six convives quand l’utilisateur en a demandé quatre. Le SDK ignore l’appel et demande au modèle de corriger la proposition ou de demander des précisions.
- Si des outils de modification sont disponibles, le vérificateur s’assure aussi que les réponses générées ne prétendent pas à tort qu’une modification a réussi. Il peut demander une correction dans la limite du budget restant pour le tour. Le SDK omet cette vérification en l’absence de tels outils.

La vérification compte dans le budget du tour. Le vérificateur voit les descriptions des arguments et, pour les consultations faisant intervenir plusieurs outils, les noms et champs des autres consultations autorisées. Un verdict favorable ne remplace pas l’[approbation de l’utilisateur](../python/approval.md) pour les modifications.


[Points de terminaison de décision et configuration du fournisseur](python-model-providers.md#decision-endpoint-support)
