---
title: "Agent Harness"
sourceRevision: e8d65a853e9252368cb5ca69813c4c2fc032f84d47b3c200274a0e0849535e96
---

« Combien coûterait le repas pour quatre ? » et « Passez ma réservation à quatre » donnent tous deux `guests: 4`. Un schéma peut valider le nombre, mais il ne peut pas déterminer l’opération demandée par le client.

## Évaluation des appels d’outils

Dans le chat, le modèle peut répondre, demander des précisions ou proposer un appel. Le SDK valide les arguments et demande une évaluation au regard de la conversation. Une proposition rejetée peut être corrigée dans la limite du budget du tour. Une lecture fournit des éléments pour l’étape suivante. Une modification suspend l’exécution en attendant l’[approbation humaine](approval.md).

## Évaluation des réponses

Si des actions sont disponibles, les réponses fondées sur des estimations ou sans éléments fournis par un outil font l’objet d’une vérification supplémentaire pour détecter les affirmations sans fondement. Les réponses ordinaires en lecture seule en sont dispensées. La fin d’un tour ne suffit pas à prouver la réussite d’une écriture. Vérifiez le [reçu du service](recovery.md#verify-the-receipt).

## Exécution

Le [moteur Rust commun](../../runtime/BOUNDARIES.md) décide quand procéder à une évaluation, réessayer ou s’arrêter. Chaque SDK appelle les modèles et les outils. L’application contrôle les accès et valide les modifications. Les clients MCP exécutent leur propre boucle.

Un tour autorise jusqu’à cinq requêtes de génération. La génération et l’évaluation partagent le [budget de tokens](../guides/http.md#limits).
