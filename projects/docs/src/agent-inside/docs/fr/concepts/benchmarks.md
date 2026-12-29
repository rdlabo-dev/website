---
title: "Bancs d’essai"
sourceRevision: 67ad63ceee1415f6d9b30132932c58bbef02a3d7c1fa3f74dd02a5d30ff88804
---

L’assistant indique la bonne quantité en stock pour le rouge. Combien de fois a-t-il interrogé le service de gestion des stocks ?

## Scénarios prédéfinis

Les [tests de régression Promptfoo](../../CONTRIBUTING.md#scripted-regressions) vérifient séparément la réponse et l’ordre des consultations.

| Scénario | Appels attendus |
| --- | --- |
| L’utilisateur précise rouge | Vérifier le stock de rouge une fois |
| L’utilisateur omet la couleur | Attendre que l’utilisateur précise la couleur avant de vérifier le stock |
| Le modèle propose une couleur non prise en charge, puis le rouge | Rejeter l’entrée invalide et consulter une seule fois le stock de rouge |

Les scripts fournissent des réponses et des décomptes de jetons prédéfinis. Ils testent la validation du schéma et les nouvelles tentatives. Le rouge et le bleu étant tous deux valides, la validation seule ne peut pas détecter que le modèle demande du bleu alors que l’utilisateur voulait du rouge. Ces scripts ne permettent pas de mesurer la fréquence de cette erreur.

## Descriptions des outils

L’[étude sur les descriptions des outils](../../benchmark/tool-descriptions/README.md) compare le taux de réussite des tâches, la latence et la consommation de jetons selon les détails du schéma que le SDK montre au modèle avant une consultation.

## τ-bench text-v1

Pour les mesures en conditions réelles, un programme de test personnalisé soumet les mêmes tâches à Vercel AI SDK, à l’agent par défaut de τ-bench et à Agent Inside. L’évaluateur officiel note les résultats. La cible facultative `router-agent` mesure le surcoût de la classification avec le même modèle aux trois niveaux.

### Lire les résultats

Le [rapport de décembre 2026](../../benchmark/results.md) compare deux versions d’Agent Inside à l’agent intégré de τ-bench, à Mastra, à Vercel AI SDK et à OpenAI Agents SDK sur les 900 mêmes tâches.

À l’époque, notre adaptateur Vercel AI SDK ne transmettait au tour suivant que la dernière étape. Il conserve désormais toutes les étapes, y compris les résultats des appels d’outils précédents. On ignore l’effet de ce changement sur le score.

Comparez les réussites et régressions sur les mêmes tâches dans `comparison.json`. Tenez compte des jetons, du temps écoulé et du coût estimé de l’agent en plus de la réussite. Considérez les mesures manquantes comme inconnues. Les coûts du simulateur et du modèle juge sont calculés séparément.

### Reproduire une exécution

[Configurez l’environnement aux versions fixées](../../benchmark/README.md) puis lancez `npm run benchmark` pour examiner les agents, modèles et le nombre de tâches. Seule une [comparaison réelle](../../benchmark/README.md#paid-comparison) entraîne des frais de modèle. Comparez les résultats d’un même profil et conservez versions et journaux des essais.

### Limites

Seul le simulateur effectue les opérations. L’adaptateur expose chaque opération comme une consultation. Ce test ne permet donc pas de mesurer l’approbation par l’utilisateur, la récupération ou l’autorisation. Des [tests distincts](../../CONTRIBUTING.md#approval-and-recovery) couvrent ces comportements.
