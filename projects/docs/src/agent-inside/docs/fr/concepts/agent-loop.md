---
title: "Agent Harness"
sourceRevision: 541dac549d510eb9ed82593611730905b8d561e56681400efd767cb0b0c5b587
---

« Combien cela coûterait-il pour quatre ? » et « Modifiez ma réservation pour quatre personnes » peuvent donner la même entrée `{ "guests": 4 }`. Les deux passent la validation du schéma. Seule la seconde demande une modification.

Agent Harness détermine ce que voit le modèle, quand exécuter un appel d’outil proposé et quand s’arrêter. Modifier une réservation dans le chat intégré implique deux décisions.

| Qui décide ? | Question |
| --- | --- |
| Vérificateur | L’opération proposée par le modèle correspond-elle à la demande de l’utilisateur ? |
| Utilisateur | Faut-il modifier la réservation pour le nombre de convives et le prix proposés ? |

Si vous ne précisez aucun vérificateur, le modèle qui propose l’appel le compare généralement lui-même à la demande. Les appels directs et MCP évitent le vérificateur du chat d’Agent Inside.

## Vérifier un appel d’outil

Supposons qu’en réponse à « Combien cela coûterait-il pour quatre ? », le modèle propose de modifier le nombre de convives. Le nombre est bon, mais la question porte sur le prix. Même une personne autorisée à modifier la réservation peut vouloir un simple devis.

Avant d’appeler l’outil, Agent Harness demande au vérificateur de comparer l’opération proposée à la conversation. En cas de refus, le modèle peut choisir un outil de tarification ou demander des précisions si la demande est ambiguë.

## Demander l’approbation de l’utilisateur

Prenons maintenant « Modifiez ma réservation pour quatre personnes ». Le vérificateur peut confirmer l’intention de modifier la réservation, mais l’utilisateur n’a pas encore vu le nouveau prix.

Si l’outil exige une approbation, Agent Harness enregistre la proposition et attend la décision de l’utilisateur.

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

Si le total passe de 200 à 220 $ pendant la lecture, Agent Harness redemande l’approbation même si le nombre de convives n’a pas changé. Enregistrer la modification approuvée ne requiert aucun nouvel appel au modèle.

## Portée de la vérification

Le vérificateur peut se tromper. L’application vérifie le titulaire de la réservation et les disponibilités, puis contrôle à nouveau les droits et conditions juste avant d’enregistrer la modification.

Un devis justifie la réponse « Le total est de 200 $ ». Il ne prouve pas que la réservation a changé. Les agents qui gèrent les modifications vérifient aussi les réponses. Pour confirmer la modification, consultez le [reçu du service de réservation](../reference/errors.md#when-the-outcome-is-unknown).

Les vérifications prennent du temps, consomment des jetons et peuvent refuser des propositions valides. Les [bancs d’essai](benchmarks.md) mesurent à la fois la réussite et son coût.
