---
title: "Bancs d’essai"
sourceRevision: db537bdb3f6f48c0746d228ecbad05ffd7e2ef4f26b3f5716f5e4f2acc1c2588
---

Un client rectifie « bleu » en « rouge ». L’assistant indique la bonne quantité en stock. A-t-il aussi consulté le mauvais produit ?

## Vérifications par script

Les [tests de régression Promptfoo](../../CONTRIBUTING.md#scripted-regressions) vérifient séparément la réponse et la séquence des recherches.

| Cas | Appels attendus |
| --- | --- |
| Le client demande du rouge | Une recherche de rouge |
| La couleur manque | Aucune recherche avant que le client précise la couleur |
| Le modèle propose le bleu après une correction en faveur du rouge | Refuser le bleu et rechercher le rouge |

Ces vérifications utilisent des réponses prédéfinies et des décomptes de tokens simulés. Elles montrent comment Agent Harness traite une erreur connue, sans mesurer la fréquence à laquelle un modèle la commet.

## τ-bench text-v1

La comparaison en conditions réelles utilise l’évaluateur officiel avec une orchestration personnalisée. Vercel AI SDK, l’agent standard de τ-bench et Agent Inside exécutent la même sélection de tâches. Pour isoler l’effet de l’évaluation des appels d’outils, comparez Agent Inside à une variante qui accepte localement toutes les propositions.

### Interpréter les résultats

Dans `comparison.json`, comparez les réussites et les régressions par paire. Examinez la consommation de tokens, la durée et le coût estimé de l’agent avec les résultats des tâches. Toute mesure manquante est inconnue. Les coûts du simulateur et du juge sont comptés séparément.

### Reproduire une exécution

Suivez la [procédure aux versions fixées](../../benchmark/README.md). Exécutez `npm run benchmark` pour prévisualiser les cibles, les modèles et le nombre de tâches. Seuls les [essais en conditions réelles](../../benchmark/README.md#paid-comparison) entraînent des frais de modèle. Comparez les cibles dans un même profil et conservez les versions et les journaux des essais.

### Limites

Seul le simulateur exécute les opérations. L’adaptateur les expose comme des lectures. Cette comparaison ne permet donc pas de mesurer l’approbation humaine, la reprise, l’autorisation ni l’évaluation des réponses. Des [tests distincts](../../CONTRIBUTING.md#approval-and-recovery) couvrent ces parcours.
