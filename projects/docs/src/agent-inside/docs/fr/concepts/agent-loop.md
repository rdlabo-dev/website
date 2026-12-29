---
title: "Agent Harness"
sourceRevision: 2f77832549197153307608fdee2ecdb8b93d5bfde17041cb6fc56cb3c38e7410
---

« Combien cela coûterait-il pour quatre ? » et « Modifiez ma réservation pour quatre personnes » peuvent donner la même entrée `{ "guests": 4 }`. Les deux passent la validation du schéma. Seule la seconde demande une modification.

## Choisir un modèle

Commencez avec un seul modèle. Si les demandes sont de difficulté variable, configurez trois niveaux et choisissez éventuellement un routeur léger. Le routeur ne voit la question en cours qu’une fois. Le modèle retenu s’appuie ensuite sur les outils autorisés et la conversation pour répondre. Voir les exemples en [TypeScript](../typescript/agent.md#route-questions-by-difficulty) et en [Python](../python/agent.md#route-questions-by-difficulty).

## Vérifier un appel d’outil

Pour une question sur le prix, proposez un outil de consultation qui calcule le total sans modifier la réservation. Le SDK vérifie la disponibilité de l’outil et valide les arguments. Il peut renvoyer une proposition invalide au modèle pour correction. Un nombre de convives valide peut différer du nombre demandé, tout comme une modification valide peut ne pas correspondre à l’opération demandée.

Pour « Passez ma réservation à quatre personnes uniquement si nous pouvons garder notre table près de la fenêtre », le SDK demande au modèle de vérifier si cette même table est disponible pour quatre. Si le modèle ne peut pas le confirmer, il devrait expliquer pourquoi et s’abstenir de proposer la modification. Le service de réservation doit vérifier à nouveau cette condition avant d’enregistrer la modification.

## Demander l’approbation de l’utilisateur

Pour « Passez ma réservation à quatre personnes », affichez la réservation, le nombre de convives et le nouveau prix. Si une approbation est nécessaire, Agent Harness enregistre la proposition et attend la décision de l’utilisateur.

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

Si le total passe de 200 à 220 $ pendant la lecture, Agent Harness redemande l’approbation même si le nombre de convives n’a pas changé. Enregistrer la modification approuvée ne requiert aucun nouvel appel au modèle.

## Vérifier le résultat

Un devis permet de répondre « Le total est de 200 $ ». Il ne prouve pas que la réservation a été modifiée. Le service métier vérifie de nouveau le propriétaire de la réservation, les droits et les disponibilités au moment de valider la modification. Affichez le [reçu du service](../reference/errors.md#when-the-outcome-is-unknown) pour confirmer la mise à jour.

Les [tests de performance](benchmarks.md) mesurent le taux de réussite des tâches, le temps d’exécution et la consommation de jetons.
