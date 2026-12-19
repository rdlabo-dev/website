---
title: "Suspendre et reprendre une action"
sourceRevision: 4377f028d3cd16a45a8e60584a0696593d69ae96194b54aba50b95291ef6eb8f
---

Un client souhaite modifier sa réservation de deux à trois personnes. Affichez le nouveau total avant d’enregistrer la modification. Si le prix change pendant la validation, demandez à nouveau son accord. Le service de réservation doit vérifier les droits de l’appelant et la version dans une même transaction.

Utilisez un [proposition de formulaire](screen.md) si le client ne souhaite que modifier le formulaire. Pour un contrôleur d'état du navigateur neutre construit sur `@agent-inside/core/client`, voir [Recette d'assurance-chômage sans tête](headless-ui.md).

## Définir l’action

Réutiliser [`bookingTools`](tools.md#ask-what-would-change) avec la réservation sélectionnée dans `context.booking`. L'aperçu `updateBooking` montre le nombre de personnes et le total passant de deux à 11 500 à trois à 15 500 yens. Sa `execute` passe la clé de révision et d'idempotence approuvée à `booking.change`.

## Enregistrer une fois et décider à chaque requête

```ts
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools: bookingTools })
  .threads({ conversations }, { version: 'booking-v1', ttlMs: 300_000 });
const thread = agent.startThread({ scope });
let turn = await thread.run('Change my booking to three', { context });
while (turn.finishReason === 'interrupted') {
  const { interruptId, summary, changes, warnings, expiresAt } = turn.interrupt;
  const approved = await showConfirmation({ summary, changes, warnings, expiresAt });
  turn = await thread.resume({ interruptId, approved }, { context });
}
console.log(turn.finishReason, turn.text);
```

Déduisez [portée et contexte](http.md#per-user-tool-permissions) de la session serveur active. Pour une demande d’approbation distincte, rouvrez le fil enregistré avec `agent.resumeThread(threadId, { scope })` et passez le contexte actualisé à `resume`. Transmettez uniquement `{ interruptId, approved }` depuis l’interface de décision explicite. Le moteur rejette les champs supplémentaires. Un texte libre ne vaut jamais approbation.

Utilisez `satisfies Tools<Context>` pour conserver le type de chaque outil. Si les points de contrôle sont activés et que les outils peuvent se limiter aux lectures, vérifiez la présence de `thread.resume` avant de l’appeler. Un ensemble en lecture seule permet uniquement la reprise.

Le TTL par défaut est de cinq minutes. Changez `execution.version` lorsque l'implémentation ou le schéma de l'outil change de façon incompatible. Les arguments doivent passer par JSON. L'exécution valide à nouveau l'entrée originale et vérifie le résultat analysé par rapport aux arguments sauvegardés. Un `resume` réussi renvoie un texte RunResult avec une utilisation de modèle zéro. La première homologation utilise `reply(result)` si configuré. Retour d'approbations répétées `Action completed.`

## Vérifier le résultat

Un `execute` résolu marque l'opération terminée. Adaptez les pannes de service telles que `{ ok: false }` à cette limite. Une erreur lancée après une réclamation peut laisser le résultat inconnu. [Réconciliez-le.](#reconcile-an-uncertain-write) avant d'essayer l'opération à nouveau.

Avec `preview` seul, une action exige une approbation et le chat peut montrer [affichage de l’aperçu](tools.md#ask-what-would-change) avant une demande de modification. Pour réserver l’aperçu à la confirmation, utilisez `approval: 'required'`.

Pour une politique explicite, définissez `approval` sur `'required'`, `'not_required'` ou une fonction renvoyant l’une de ces valeurs selon l’entrée validée et le contexte de la requête. Pour les politiques obligatoires et dynamiques, fournissez un `preview` sans effet de bord. Seule la constante `'not_required'` permet de l’omettre. Un aperçu invalide ou en échec arrête l’exécution.

Retourner JSON simple d'au plus 16 KiB avec un `revision` et `summary` non vide, un objet `changes` et éventuellement un tableau de chaînes `warnings`. Chaque changement a une valeur `before`, une valeur `after` ou les deux. Inclure tous les détails matériels dans le résumé orienté utilisateur, y compris les frais et les avertissements.

L'exécution recalcule l'aperçu avant une écriture confirmée. Une modification de tout domaine, y compris un avertissement ou des frais à la même révision, nécessite une nouvelle décision. L'ordre de la clé d'objet est ignoré. Une interruption renouvelée comporte un nouveau numéro d'identification et l'expiration initiale. Afficher son résumé mis à jour et recueillir une nouvelle décision. L'API d'affaires doit vérifier les permissions, la disponibilité et `expectedVersion` atomiquement avec l'écriture et faire appliquer la clé idempotence fournie. Retourne `{ status: 'version_conflict' }` seulement si l'écriture conditionnelle n'a pas d'effet et qu'un nouvel aperçu est nécessaire.

Une action requise sans un flux de confirmation récupérable s'arrête avec `confirmation_required`. Les appels standalone et MCP ne peuvent pas consommer les approbations d'agent. Utilisez `'not_required'` seulement lorsque l'exécution immédiate est sûre ou une autre couche de confiance impose la confirmation.

## Choisir qui examine l’aperçu

Définissez `execution.requireApproval: true` avec des interruptions pour exiger l'approbation humaine même pour des actions immédiates. Une action sans prévisualisation valide ne peut pas fonctionner sous cette politique. Offrez `execution.reviewPreview` pour demander à un modèle sélectionné par l'hôte s'il faut continuer. Par exemple, un hôte peut demander à un modèle de révision de vérifier les frais par rapport à la limite indiquée par le client.

```ts
async function reviewPreview(display: Omit<ToolPreview, 'revision'>) {
  return (await reviewModel.check(display)) === 'continue' ? 'continue' as const : 'stop' as const;
}
```

Le rappel reçoit le résumé, les modifications et les avertissements optionnels. L'hôte possède sa connexion modèle, ses coûts et ses timeouts. Le retour de `'continue'` laisse toutes les exigences d'approbation humaine en place. Un changement d'objectif passe à nouveau par l'examen avant qu'une nouvelle interruption puisse être émise. Un CV assorti ne nécessite aucune inférence supplémentaire. Gardez les données sensibles hors des champs d'affichage.

## Stockage et reprise après échec

Utilisez un `ThreadStore` persistant avec `withLock`. Entreposez la chaîne complète d'instantanés, y compris l'enregistrement privé d'interruption, sous sa clé opaque. Protégez cet enregistrement comme les données originales. Tenir un verrou exclusif de travail croisé par charge, réclamation, exécution d'entreprise, et l'économie de reçu. Chaque sauvegarde doit être durable lorsque sa promesse est résolue. Une transaction qui peut revenir en arrière après une écriture ou rejouer automatiquement son callback n'est pas appropriée.

| État | Comportement |
| --- | --- |
| En attente | L’exécution a réglé et libéré son verrou. Un nouveau message est en conflit jusqu'à la décision ou l'expiration. |
| Expiré, invalidé ou refusé | La commande originale ne peut plus s'exécuter. Une nouvelle requête a besoin d'un nouvel examen. |
| Réclamation | La revendication durable précède l'écriture. Ne jamais réessayer un résultat incertain. |
| Achevé | Le double de l'approbation renvoie `Action completed.` pendant que le reçu reste à jour. Un tour subséquent remplace le reçu. |
Lorsque la question suivante arrive sur le même fil de discussion autorisé, Workers et AI SDK passent le dernier statut d'approbation complété ou refusé à la génération et à l'examen. Ce signal ne contient pas d'identifiant d'approbation, d'arguments ou de résultats. Une demande d'arrêt ne peut pas annuler une opération terminée. Affichez le résultat enregistré et demandez une nouvelle approbation pour tout renversement.

Après la perte d'un Worker ou un récépissé raté, un fil réclamé rejette de nouveaux travaux. Reconcile l'identifiant d'interruption contre l'API d'entreprise sous le même verrou de magasin avant de marquer l'enregistrement complété ou invalidé.

Après perte d’un worker ou échec de sauvegarde du reçu, un fil déjà pris en charge refuse tout nouveau travail. Vérifiez l’identifiant d’interruption auprès de l’API métier sous le même verrou de stockage avant de marquer l’enregistrement comme terminé ou invalidé.

L'observateur du serveur reçoit `interrupt.created` après l'enregistrement en attente et `interrupt.resolved` après sa première décision durable. L'approbation marque une revendication stockée. D'autres résultats sont refusés, expirés ou invalidés. L'expiration est observée lors de l'accès.

### Annuler une opération en attente

La déconnexion, la fermeture d'un flux ou l'annulation d'une requête HTTP ne révoque pas une requête d'approbation sauvegardée. Pour l'annuler, soumettez `approved: false` pour son ID d'interruption exact. La première décision durable gagne à travers les appareils. Annulation ne peut pas annuler un écrit expédié. Seul le mandant initial sous le même champ d'autorisation peut décider. N'imposez pas à un demandeur l'autorisation de déléguer. MCP et `bindTools()` appliquent indépendamment les autorisations et les confirmations et n'ont pas accès à la décision sauvegardée.

### Rapprocher une écriture au résultat incertain

Une Action peut fournir `reconcile: async ({ idempotencyKey, context, abortSignal }) =>
context.booking.lookupOutcome(idempotencyKey, abortSignal)`. Interrogez le registre métier de référence avec la clé transmise dans `execute`. Renvoyez `completed`, `not_executed` (absence certaine d’effet, y compris pour les travaux en cours) ou `unknown`. L’absence dans un index à cohérence éventuelle indique un résultat inconnu.

Dans le cas d'une opération revendiquée, soumettez l'approbation originale à nouveau ou utilisez `thread.recover(runId)` avec des points de contrôle. Sous le verrou du thread, le délai d'exécution vérifie à nouveau l'autorisation et la version d'exécution. Si la réclamation a un point de contrôle d'exécution, le compte budgétaire doit également correspondre au compte enregistré.

Même après l'expiration, le rapprochement ne demande que l'état de l'opération. Il n'invoque jamais le modèle ou réécrit l'écriture. Les résultats confirmés remplacent la demande par un reçu déterministe. Une nouvelle demande est requise après non-exécution. Les résultats inconnus, les exceptions et les gestionnaires manquants laissent la réclamation bloquée. La recherche elle-même doit être sûre à répéter.
