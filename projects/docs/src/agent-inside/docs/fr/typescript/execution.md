---
title: "Reprendre une tâche entre deux appels d’outils"
sourceRevision: 61a60cbc3713d7ba44a1ca55c00f65127cfa296c6ebfe442795310a26f3f78b1
---

La connexion est interrompue juste après l’acceptation de la réservation par le service. Avant de réessayer, vérifiez si l’écriture a abouti. Un point de contrôle indique où reprendre le traitement. Votre service doit toujours détecter les tentatives d’écriture en double.

Utilisez un `agent.run()` normal pour de courtes requêtes. Pour un travail en plusieurs étapes, activez les points de contrôle sur un thread de confiance avec un stockage de conversation de verrouillage persistant.

```ts
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools })
  .threads({ conversations }, { version: 'inventory-v1', checkpoints: true });
const thread = agent.startThread({ scope });
const execution = thread.runStreamed('Analyze red wine inventory', { context });
for await (const event of execution.events) {
  if (event.type === 'run.started') await remember(thread.id, event.runId);
}
const turn = await execution.result;
```

Conservez les identifiants sur le serveur. Pour restaurer le dernier point de contrôle enregistré dans un autre worker, déduisez la portée actuelle et utilisez l’identifiant d’exécution initial.

```ts
const thread = agent.resumeThread(threadId, { scope });
const turn = await thread.recover(runId, { context });
```

Pour les dates relatives, conservez la date d’activité initiale et la limite de semaine avec l’identifiant d’exécution. Renvoyez-les dans `instructions` lors de l’appel à `recover`. La date du nouveau jour peut changer le sens de « demain ». Si vous ne pouvez pas restaurer la référence initiale, abandonnez le point de contrôle en lecture seule et demandez une date explicite avant une nouvelle exécution.

Chaque exécution côté serveur comprend `turn.threadId` et `turn.runId`, y compris les exécutions ratées et annulées. Un écoulement unique explicite a un ID de thread nul. Gardez l'événement de départ si le processus peut sortir avant de retourner un tour. Une récupération garde l'identifiant d'exécution original au tour. Les événements et les entrées de traces identifient chaque nouveau segment d'inférence séparément. La réponse publique HTTP exclut l'ID d'exécution.

L’annulation arrête le travail mais conserve les preuves enregistrées. Après une annulation ou une déconnexion, passez le même contexte de confiance à `await thread.discard(turn.runId, { context })` pour abandonner un point de contrôle en lecture seule. Fournissez le compte budgétaire initial et un contexte à jour. L’abandon renvoie true uniquement si le point correspondant a été supprimé. Il préserve l’historique et les frais réglés. Un identifiant périmé, un autre propriétaire, une approbation ou un reçu d’écriture empêche la suppression. Une erreur de stockage rejette la demande.

La récupération à partir d'une lecture commence un nouveau segment d'inférence mesurée séparément. Passez le même compte budgétaire, les nouveaux soldes et les limites appropriées sur chaque segment. Le compte de jeton stocké couvre l'utilisation à travers la dernière limite d'outil sauvegardé. Utilisez le stockage du budget partagé pour le règlement. Un accident de travail peut laisser une cale jusqu'à ce que son TTL expire.

- Seules les lectures portables et les actions supportent les points de contrôle. Utilisez le texte tourne.
- Chaque lecture réussie enregistre des arguments et des résultats JSON. Gardez ces enregistrements privés. La récupération utilise le dernier résultat enregistré par lecture et validation de l'ensemble d'arguments. L'ordre de la clé d'objet est ignoré. L'ordre de l'ordre d'array est important. Un instantané reflète l'exécution antérieure et peut être périmé.
- Une écriture immédiate enregistre une réclamation avant l’exécution. Appliquer la clé idempotence fournie dans votre API. Récupération d'une écriture terminée renvoie `Action completed.` sans inférence. Une revendication incertaine bloque la récupération et de nouveaux messages jusqu'à ce que l'hôte le réconcilie sous le verrou. Avec `approvedAction`, retournez une clé d'affaires unique et non secrète à partir du rappel d'approbation. Le journal le stocke pour la réconciliation. Résoudre manuellement les réclamations en suspens des anciennes versions si la clé de journal diffère de la clé de l'entreprise.
- Le premier point de contrôle est écrit à une limite d'outil. La récupération ne peut pas redémarrer arbitrairement JavaScript, rejouer un flux de modèle ou récupérer avant ce point. Un point de contrôle expiré ou incompatible ne peut pas être repris.
- Utilisez le [contrat de stockage de confirmation](confirmation.md#storage-and-failure-recovery). Les champs d'applications manuels doivent inclure l'identité et les versions d'adhésion actuelles. Les clients externes MCP possèdent leur boucle d'exécution et ne peuvent pas reprendre un chat.

## Poursuivre après confirmation

Les fils versionnés avec actions portables prennent automatiquement en charge `resume`. Activez la sauvegarde des résultats intermédiaires via `checkpoints: true` pour `recover` et `discard`. Les fils en lecture seule ont besoin de cette option pour une exécution persistante. Pour combiner les deux, passez `{ version: "inventory-v1", checkpoints: true }` comme second argument de `threads`. À la reprise, indiquez le compte budgétaire initial. L’approbation revérifie la commande, l’exécute une seule fois et renvoie [Réponse de l’action](confirmation.md). L’approbation, le refus et la relecture du reçu n’appellent pas le modèle.

Après le pilotage, un point de contrôle peut contenir `execution.replayFrom`, le premier index dans `facts` éligible au replay (par défaut zéro). Les anciens lecteurs de prévisualisation rejettent ce champ.

## Adapter un tour long à la fenêtre de contexte

Avant d'abandonner le dialogue en attente, l'exécution peut compacter de grands résultats de lecture dans le tour actif, le plus ancien d'abord. La projection marque les données omises et conserve de petits champs scalaires lorsqu'ils s'adaptent. Il ne tranche jamais une liste en un résultat apparemment complet. Un débordement de fournisseur peut utiliser la même projection pour une réessayer limitée. Les appels, les arguments, les reçus d'action et le point de contrôle initial restent intacts. La revue voit aussi l'accélération réduite.

## Corriger une tâche en cours

```ts
const execution = thread.runStreamed('Analyze wine sales');
const accepted = execution.steer('Only French wines');
const turn = await execution.result;
```

La référence appartient à une invocation en cours de processus. Une correction devient l'entrée de l'utilisateur à la limite d'inférence suivante. Il invalide une proposition d'écriture ou de réponse dans l'impasse et son examen. Les lectures antérieures demeurent des preuves. Après une correction, le modèle peut répéter une lecture avec les mêmes arguments. La récupération ne réutilise que les résultats obtenus depuis la dernière correction appliquée. Toutes les tentatives consomment les mêmes limites. Un `steer` réussi file d'attente l'instruction. Une fois qu'une réponse écrite ou finale est envoyée, la direction retourne faussement. Une demande ultérieure peut utiliser un nouveau tour. Utilisez `execution.cancel()` pour l'annulation coopérative. Une annulation ne peut pas faire reculer une opération déjà envoyée. Authentifiez le propriétaire avant de transmettre les commandes en direct. Ne jamais partager une référence entre les utilisateurs.

## Lectures parallèles

Configurez `limits: { maxParallelReads: 3 }` pour permettre jusqu'à trois appels de lecture indépendants en une seule étape de modèle. La valeur par défaut est une. Ne optez que lorsque les services dans votre contexte supportent l'accès concomitant. Le modèle choisit s'il faut faire le lot. La validation et l'examen couvrent toutes les propositions de lecture avant expédition. Un duplicata, nié ou mélange de lots ne peut pas commencer une écriture ou même une lecture partielle. Les E/S peuvent être en panne. L'entrée du modèle suivant et le point de contrôle conservent l'ordre de proposition. Une lecture défaillante n'annule pas les frères et sœurs déjà en cours. Le tour les attend pour s'installer.

Avec une lecture par étape, les adaptateurs SDK OpenAI Chat et Réponses demandent un appel à la fois pour les outils locaux. L'exécution vérifie toujours chaque proposition. Une lecture peut ne fournir qu'une seule preuve. Son examinateur reçoit les descriptions des arguments de haut niveau fournis dont les valeurs JSON survivent à la validation inchangée. Décrire les unités, les compensations et les exclusions dans ces champs.

## Stockage JSON

Conservez la chaîne exacte passée à `save(key, snapshot)` et retournez-la inchangée de `load(key)`. Retournez `undefined` uniquement pour une clé manquante. Core valide la version et les liens d'enregistrements croisés avant l'exécution. Authentifiez et chiffrez séparément les données stockées. Gardez le verrou et enregistrez l'atomic sur les Workers.

Version 1 utilise camelCase JSON, nombres finis, compteurs entiers sûrs et Unix millisecondes pour les délais. Traiter les UUID générés comme des chaînes opaques et sensibles aux cas. La limite de résumé est un index de messages décimal-assistant basé sur zéro. Préserver la commande et chaque échange d'outils entier. Utilisez [le montage portatif](../../sdk/typescript/core/test/snapshot.v1.json) pour d'autres runtimes. Rejeter les versions inconnues. Migrer une copie sous verrou en utilisant un lecteur explicite pour sa version originale avant de remplacer l'enregistrement. Ne jamais réinitialiser une réclamation.

Les points de contrôle associent les noms d’outils disponibles et la version des droits à l’instantané enregistré. Après un changement de droits, seul le propriétaire initial peut abandonner une lecture inachevée correspondante. L’abandon ne restaure jamais de messages et ne relance aucune opération. Les anciens lecteurs refusent le champ facultatif `access`. Mettez tous les lecteurs à niveau ensemble et créez de nouvelles conversations en passant aux nouvelles clés de stockage.

Le [schéma en version](../../test/fixtures/thread-snapshot.v1.schema.json) décrit la forme du fil. Le [les cas d'acceptation](../../sdk/typescript/core/test/snapshot-cases.v1.json) exerce également des invariants dans les champs. Un lecteur doit rejeter les échanges incomplets, les décalages d'observation en double, les suffixes d'historiques erronés et les reçus d'écriture incohérents. Une commande en attente stocke ses entrées originales et les arguments validés en tant que chaînes d'objets JSON. Préservez ces cordes exactement. Un champ facultatif absent signifie qu'il n'y a pas d'enregistrement de ce genre. Ne pas remplacer nul. Traiter l'instantané complet comme privé, y compris toute déclaration utilisateur écrite au point de contrôle. Lors de la suppression, supprimer la mémoire dérivée ainsi que les lignes source.

Lorsque vous utilisez des interruptions sans points de contrôle, conservez la portée du budget d'expédition ou un compte jeton sur l'approbation et sa réclamation jusqu'au rapprochement. Les lecteurs plus âgés rejettent les enregistrements avec le nouveau champ de jeton ou une revendication de portée. Mettre à niveau les lecteurs avant d'écrire ces revendications. Les auteurs précédents ont omis les comptes en tokens et les champs de réclamation, donc drainer les écrits en suspens sous leur configuration originale avant de les mettre à niveau. Si la portée originale est incertaine, vérifiez directement le reçu de l'entreprise. N'essayez jamais d'écrire pour reconstruire un reçu.

## Mises à niveau progressives

Gardez le contrat d'exécution et d'outil original avec chaque opération inachevée. Enregistrez leurs versions à côté de l'instantané privé sous la même serrure. Faites suivre un curriculum vitae, demandez une recherche ou une annulation à ce Worker, même lors d'un retour en arrière. S'il n'est pas disponible, laisser le dossier intact et se réconcilier avec le service d'affaires. Ne jamais transformer une défaillance de routage en un fil vide.

Les approbations en attente conservent l’aperçu complet dans `previewJson`. La clé d’accès mémorise les noms des outils activés. Terminez les anciennes opérations sur leur worker d’origine avant de changer de format.

## Pièces jointes persistantes

Pour reprendre une exécution qui comprend des pièces jointes, activez les points de contrôle et fournissez `storage.artifacts` à côté de votre stockage de conversation verrouillé. Ses deux méthodes sont `put(key, parts, expiresAt)` et `get(key)`. Entreposez les pièces commandées avec leurs octets `Uint8Array`, appliquez l'expiration absolue en millisecondes Unix et supprimez automatiquement les entrées expirées, y compris les téléchargements abandonnés. Utilisez le stockage privé et traitez la clé entière comme opaque et sensible.

Un run stocke ses entrées séparément avant l'inférence. Le poste de contrôle possède une carte d'identité, un répertoire SHA-256 et une date limite. Lors de la récupération ou de l'approbation, l'agent réautorise l'appelant, charge l'entrée sous la même clé de thread autorisée et vérifie les capacités du digest et du modèle. Le contenu manquant ou modifié arrête l'opération. Le déclin d'une demande et la conciliation d'une écriture revendiquée n'ont pas besoin des octets originaux. Une fois terminée, une nouvelle question ne voit que le texte de la conversation.
