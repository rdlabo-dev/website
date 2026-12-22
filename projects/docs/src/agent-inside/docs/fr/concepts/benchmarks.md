---
title: "Bancs d’essai"
sourceRevision: 583643777d797c3aa3e12242102472af96ba131ac22bd5e0cce457395c33a42a
---

Évaluer un appel proposé évite-t-il assez d’erreurs pour justifier une requête supplémentaire au modèle ? Comparez les résultats des tâches, la consommation de tokens et le temps écoulé dans les mêmes conditions.

## Vérifications par script

Un client rectifie « bleu » en « rouge ». Une réponse finale correcte peut masquer une consultation inutile du stock de bleu. Les [tests de régression Promptfoo](../../BUILD.md#scripted-regressions-and-playground) vérifient à la fois la réponse et les appels. Les décomptes simulés de tokens servent uniquement à tester la comptabilisation.

## τ-bench text-v1

La [comparaison](../../BUILD.md#performance-on-τ-bench-text-v1) utilise l’évaluateur officiel avec une orchestration personnalisée. Elle porte sur Agent Inside, Vercel AI SDK et l’agent standard de τ-bench. Une variante accepte tous les appels proposés pour isoler l’effet de l’évaluation des outils.

Le simulateur exécute toutes les opérations. Cette configuration ne teste ni l’évaluation des réponses, ni les autorisations de l’hôte, ni l’approbation humaine, ni la reprise. Des tests distincts couvrent ces aspects.

Après la configuration, `npm run benchmark` permet d’en afficher un aperçu. Les [essais en conditions réelles](../../BUILD.md#paid-comparison) exigent une activation explicite et sont payants.
