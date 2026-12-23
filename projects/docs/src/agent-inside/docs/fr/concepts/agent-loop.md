---
title: "Agent Harness"
sourceRevision: a19b796bc872e0ad505659f0a17412e756279a8d1f13fd6e033c374488bc80f5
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

Pour « Combien coûterait un dîner pour quatre ? », le vérificateur doit refuser une modification de réservation et accepter une consultation de prix. Les deux opérations suivent les mêmes règles tarifaires.

## Évaluation des réponses

Une estimation justifie la réponse « Cela coûterait 20 000 ¥ », mais pas « J’ai modifié votre réservation ».

Si des actions sont disponibles, le harnais vérifie que les réponses sans données d’outils ne prétendent pas à tort qu’une modification a eu lieu pendant ce tour. Ce contrôle exclut les instructions de l’application et les données de l’écran utilisées pour la génération et la vérification des outils. Les réponses fondées sur des lectures, estimations comprises, échappent à ce contrôle supplémentaire. N’affichez une modification comme enregistrée que sur la foi du reçu de l’action. La vérification des réponses ne peut imposer un format. Utilisez un schéma pour les [réponses structurées](../README.md#models-and-structured-output).

## Approbation humaine

L’évaluateur peut se tromper. Il ne peut ni accorder un accès ni approuver une écriture. Lorsqu’une modification est proposée, Agent Harness enregistre un aperçu et suspend l’exécution. Votre application transmet la décision du client avec l’identifiant d’action de l’aperçu actuel encore valide. Aucun modèle ne s’exécute pendant la confirmation.

```mermaid
flowchart TD
    Offer[Show the saved preview] --> Decision{Guest decision}
    Decision -->|Decline| Decline[Record the refusal]
    Decision -->|Approve| Check[Recheck access and expiry, then compare previews]
    Check -->|Access lost or expired| Stop[Stop without writing]
    Check -->|Terms changed| New[Save a new preview and action ID]
    New --> Offer
    Check -->|Same terms| Claim[Claim the action before writing]
    Claim -->|Expired after claim| Skip[Record that no change was made]
    Claim -->|Still valid| Write[App checks access and revision at commit]
    Write -->|Version conflict| Skip
    Write -->|Success| Receipt[Save the receipt]
    Write -->|Outcome unknown| Hold[Keep the claim pending]
```

L’application vérifie la révision approuvée lors de l’enregistrement. Le [reçu du service](../guides/recovery.md#verify-the-receipt) établit ce qui s’est passé.

## Limite du nombre d’étapes et nouvelles tentatives

À la dernière étape, le modèle peut répondre ou proposer une modification, mais il ne peut plus demander de recherche. Si la validation d’une réponse structurée échoue et qu’il reste une étape, Agent Harness réessaie une seule fois sans outils. Si la réponse révisée échoue à la validation ou à l’évaluation, le tour s’arrête.

## Compromis

Un second avis coûte du temps et des tokens. Il peut aussi écarter un appel utile. Un tour autorise jusqu’à cinq requêtes de génération. La génération et l’évaluation partagent un [budget de tokens](../guides/http.md#limits). Les [bancs d’essai](benchmarks.md) mettent en regard le résultat de la tâche complète et le coût de son obtention.
