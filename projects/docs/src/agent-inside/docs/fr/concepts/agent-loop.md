---
title: "Agent Harness"
sourceRevision: a1e5bd76db11283ce10196e1fc01337f7a5114e2327fcb8ad68d9ee258368321
---

« Combien coûterait le dîner pour quatre ? » et « Passez ma réservation à quatre » peuvent tous deux produire `{ "guests": 4 }`. Le schéma d’entrée accepte les deux. Seule la seconde demande appelle une modification.

Dans Agent Inside, Agent Harness décide de la suite à donner aux propositions du modèle pendant un tour de chat.

## Évaluation des appels d’outils

Avant l’exécution d’un outil proposé, le SDK valide ses arguments et demande à un évaluateur de confronter l’appel à la requête et à la conversation. Par défaut, le même modèle effectue ce second examen. Après un refus, le modèle peut corriger les arguments ou recueillir d’autres éléments tant que le budget du tour le permet. L’évaluateur peut réexaminer une fois une lecture identique. Si le modèle répète une modification refusée sans nouvelle lecture, Agent Harness lui demande de faire préciser la requête ou d’expliquer ce qu’il ne peut pas vérifier.

```mermaid
flowchart TD
    P["Proposed call"] --> R{"Does it fit the request?"}
    R -->|No| Retry["Retry or stop"]
    R -->|Yes| A{"Access allowed?"}
    A -->|No| Stop["Stop"]
    A -->|Read| Evidence["Return public data to the model"]
    A -->|Change| Offer["Show a preview and pause"]
```

Pour « Combien coûterait le dîner pour quatre ? », l’évaluateur devrait refuser une modification de réservation et accepter un aperçu du prix en lecture seule. Les deux utilisent les mêmes règles tarifaires.

## Évaluation des réponses

Une estimation justifie la réponse « Cela coûterait 20 000 ¥ », mais pas « J’ai modifié votre réservation ».

Lorsque des actions sont disponibles, Agent Harness vérifie si les réponses fondées sur des estimations ou dépourvues de preuves issues d’un outil affirment à tort qu’une modification a eu lieu pendant ce tour. Cette vérification exclut les instructions de l’application et les données de l’écran actuel utilisées pour la génération et l’évaluation des appels. Les réponses ordinaires en lecture seule échappent à cet examen supplémentaire.

## Approbation humaine

L’évaluateur peut se tromper. Il ne peut ni accorder un accès ni approuver une écriture. L’application présente les conditions au client, recueille sa décision et vérifie la révision approuvée lors de l’enregistrement. Le [reçu du service](recovery.md#verify-the-receipt) établit ce qui s’est passé.

## Exécution

Le [moteur d’exécution](../../runtime/BOUNDARIES.md) prend les mêmes décisions à chaque tour dans les deux langages. Chaque SDK gère les appels au modèle, les outils et le stockage. Les clients MCP externes exécutent leur propre boucle.

## Compromis

Un second avis coûte du temps et des tokens. Il peut aussi écarter un appel utile. Un tour autorise jusqu’à cinq requêtes de génération. La génération et l’évaluation partagent un [budget de tokens](../guides/http.md#limits). Les [bancs d’essai](benchmarks.md) mettent en regard le résultat de la tâche complète et le coût de son obtention.
