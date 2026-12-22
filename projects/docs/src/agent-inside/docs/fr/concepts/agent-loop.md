---
title: "Agent Harness"
sourceRevision: 2652339bea2cdaf87839b46d8fa499ceeb9cae2f397d9cad6d79f3da0466b948
---

« Combien coûterait le dîner pour quatre ? » et « Passez ma réservation à quatre » peuvent tous deux produire `{ "guests": 4 }`. Le schéma d’entrée accepte les deux. Seule la seconde demande appelle une modification.

<a id="execution"></a>

Agent Harness décide de la suite à donner à une proposition du modèle. Les deux SDK utilisent le même [environnement d’exécution Rust](../../runtime/BOUNDARIES.md) pour prendre les décisions du tour et gèrent les appels au modèle, les outils et le stockage dans le langage hôte. Les clients MCP exécutent leur propre boucle.

## Évaluation des appels d’outils

Avant d’exécuter l’outil proposé, le SDK valide les arguments et demande à un évaluateur de comparer l’appel à la demande et à la conversation. Par défaut, le même modèle effectue cette seconde vérification. Pour une recherche sans arguments fournis, l’évaluateur vérifie la source et la portée. Si l’espace le permet, il peut comparer les descriptions d’autres lectures autorisées. Après un refus, le modèle peut corriger les arguments ou recueillir d’autres éléments tant que le budget du tour le permet. L’évaluateur peut réexaminer une lecture identique une fois. Si le modèle répète une modification refusée sans nouvelle lecture, Agent Harness lui demande de clarifier la demande ou d’expliquer ce qu’il ne peut pas vérifier.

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

Lorsque des actions sont disponibles, Agent Harness vérifie que les réponses fondées sur des estimations ou dépourvues de preuves issues des outils n’affirment pas à tort qu’une modification a eu lieu pendant ce tour. Ce contrôle exclut les instructions de l’application et les données de l’écran actuel utilisées pour la génération et l’évaluation des appels. Les réponses ordinaires en lecture seule échappent à ce contrôle supplémentaire. L’évaluation des réponses ne peut pas imposer un format de sortie. Utilisez un schéma pour les [réponses structurées](../README.md#models-and-structured-output).

## Approbation humaine

L’évaluateur peut se tromper. Il ne peut ni accorder un accès ni approuver une écriture. L’application présente les conditions au client, recueille sa décision et vérifie la révision approuvée lors de l’enregistrement. Le [reçu du service](../guides/recovery.md#verify-the-receipt) établit ce qui s’est passé.

## Compromis

Un second avis coûte du temps et des tokens. Il peut aussi écarter un appel utile. Un tour autorise jusqu’à cinq requêtes de génération. La génération et l’évaluation partagent un [budget de tokens](../guides/http.md#limits). Les [bancs d’essai](benchmarks.md) mettent en regard le résultat de la tâche complète et le coût de son obtention.
