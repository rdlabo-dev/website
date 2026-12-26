---
title: "Bancs d’essai"
sourceRevision: 8566fed55f51948f670e7a0add052137a508154984bb1cc34f15bcc791ca6e3c
---

L’utilisateur corrige « bleu » en « rouge » et l’assistant donne le bon stock de rouge. A-t-il aussi vérifié le stock de bleu en chemin ?

## Scénarios prédéfinis

Les [tests de régression Promptfoo](../../CONTRIBUTING.md#scripted-regressions) vérifient séparément la réponse et l’ordre des consultations.

| Scénario | Appels attendus |
| --- | --- |
| L’utilisateur précise rouge | Vérifier le stock de rouge une fois |
| L’utilisateur omet la couleur | Attendre que l’utilisateur précise la couleur avant de vérifier le stock |
| Le modèle propose bleu après la correction en rouge | Refuser le bleu et rechercher le rouge |

Les scripts fournissent des réponses et des décomptes de jetons fixes. Ils montrent comment Agent Harness gère les erreurs connues, sans indiquer leur fréquence pour un modèle donné.

## τ-bench text-v1

Pour les mesures réelles, un programme soumet les mêmes tâches au Vercel AI SDK, à l’agent par défaut de τ-bench et à Agent Inside. L’évaluateur officiel note les résultats. Pour isoler l’effet de la vérification des outils, comparez Agent Inside à une configuration acceptant localement toutes les propositions.

### Lire les résultats

Comparez les réussites et régressions sur les mêmes tâches dans `comparison.json`. Tenez compte des jetons, du temps écoulé et du coût estimé de l’agent en plus de la réussite. Considérez les mesures manquantes comme inconnues. Les coûts du simulateur et du modèle juge sont calculés séparément.

### Reproduire une exécution

[Configurez l’environnement aux versions fixées](../../benchmark/README.md) puis lancez `npm run benchmark` pour examiner les agents, modèles et le nombre de tâches. Seule une [comparaison réelle](../../benchmark/README.md#paid-comparison) entraîne des frais de modèle. Comparez les résultats d’un même profil et conservez versions et journaux des essais.

### Limites

Seul le simulateur exécute des opérations. L’adaptateur expose chaque opération comme une consultation. Ce banc d’essai ne peut donc mesurer ni l’approbation, ni la récupération, ni l’autorisation, ni la vérification des réponses. Des [tests distincts](../../CONTRIBUTING.md#approval-and-recovery) couvrent ces comportements.
