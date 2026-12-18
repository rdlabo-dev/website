---
title: "Reprendre une tâche entre deux appels d’outils"
sourceRevision: 79ecc078b189d8a882dad41c3afe1b5bdb2aee6269c410eb88aea5da554074a6
---

La connexion est interrompue juste après l’acceptation de la réservation par le service. Avant de réessayer, vérifiez si l’écriture a abouti. Un point de contrôle indique où reprendre le traitement. Votre service doit toujours détecter les tentatives d’écriture en double.

Utilisez un `agent.run()` normal pour de courtes requêtes. Pour un travail en plusieurs étapes, activez les points de contrôle sur un thread de confiance avec un stockage de conversation de verrouillage persistant.

```ts
const agent = createAgent({
  model, tools, auth,
  storage: { conversations },
  execution: { version: 'inventory-v1', checkpoints: true },
});
const thread = agent.startThread({ principal });
const execution = thread.runStreamed('Analyze red wine inventory');
for await (const event of execution.events) {
  if (event.type === 'run.started') await remember(thread.id, event.runId);
}
const turn = await execution.result;
```

Gardez les identifiants sur le serveur. Pour restaurer le dernier point de contrôle enregistré dans un autre Worker, liez le même principal et utilisez l'identifiant d'exécution original.

```ts
const thread = agent.resumeThread(threadId, { principal });
const turn = await thread.recover(runId);
```

Chaque exécution côté serveur comprend `turn.threadId` et `turn.runId`, y compris les exécutions ratées et annulées. Un écoulement unique explicite a un ID de thread nul. Gardez l'événement de départ si le processus peut sortir avant de retourner un tour. Une récupération garde l'identifiant d'exécution original au tour. Les événements et les entrées de traces identifient chaque nouveau segment d'inférence séparément. La réponse publique HTTP exclut l'ID d'exécution.

L'annulation arrête le travail mais préserve les preuves enregistrées. Après annulation ou déconnexion, appelez `await thread.discard(turn.runId)` pour abandonner un point de contrôle en lecture seule. Un budget nommé peut se déplacer entre les agents et exécuter la configuration lorsque l'ID du compte, le type de période et le magasin de sauvegarde restent les mêmes. L'hôte doit garder le magasin cohérent. Fournir les mêmes restrictions d'outils et comptes budgétaires que pour la récupération. Il ne retourne vrai que lorsque le point de contrôle correspondant a été supprimé. Il préserve l’historique de la conversation et les accusations réglées. Un numéro d'identification, un propriétaire différent, une approbation ou un récépissé d'écriture empêchent le retrait. Les défaillances de stockage sont rejetées.

La récupération à partir d'une lecture commence un nouveau segment d'inférence mesurée séparément. Passez le même compte budgétaire, les nouveaux soldes et les limites appropriées sur chaque segment. Le compte de jeton stocké couvre l'utilisation à travers la dernière limite d'outil sauvegardé. Utilisez le stockage du budget partagé pour le règlement. Un accident de travail peut laisser une cale jusqu'à ce que son TTL expire.

- Seules les lectures portables et les actions supportent les points de contrôle. Utilisez le texte tourne.
- Chaque lecture réussie enregistre des arguments et des résultats JSON. Gardez ces enregistrements privés. La récupération utilise le dernier résultat enregistré par lecture et validation de l'ensemble d'arguments. L'ordre de la clé d'objet est ignoré. L'ordre de l'ordre d'array est important. Un instantané reflète l'exécution antérieure et peut être périmé.
- Une écriture immédiate enregistre une réclamation avant l’exécution. Appliquer la clé idempotence fournie dans votre API. Récupération d'une écriture terminée renvoie `Action completed.` sans inférence. Une revendication incertaine bloque la récupération et de nouveaux messages jusqu'à ce que l'hôte le réconcilie sous le verrou. Avec `approvedAction`, retournez une clé d'affaires unique et non secrète à partir du rappel d'approbation. Le journal le stocke pour la réconciliation. Résoudre manuellement les réclamations en suspens des anciennes versions si la clé de journal diffère de la clé de l'entreprise.
- Le premier point de contrôle est écrit à une limite d'outil. La récupération ne peut pas redémarrer arbitrairement JavaScript, rejouer un flux de modèle ou récupérer avant ce point. Un point de contrôle expiré ou incompatible ne peut pas être repris.
- Utilisez le [contrat de stockage de confirmation](confirmation.md#storage-and-failure-recovery). Les champs d'applications manuels doivent inclure l'identité et les versions d'adhésion actuelles. Les clients externes MCP possèdent leur boucle d'exécution et ne peuvent pas reprendre un chat.

## Poursuivre après confirmation

Les threads exposent `resume` lorsque les interruptions sont activées et `recover` et `discard` lorsque les points de contrôle sont activés. TypeScript infère les méthodes de la configuration.

Pour utiliser les deux, définissez `execution: { version: "inventory-v1", checkpoints: true, interrupts: true }`. Passez le compte du budget initial à la reprise. L'approbation revérifie la commande, l'exécute une fois et renvoie le [Réponse](confirmation.md). L'approbation, le déclin et le rejouage de la réception n'utilisent aucun appel modèle.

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

Le [schéma en version](../../test/fixtures/thread-snapshot.v1.schema.json) décrit la forme du fil. Le [les cas d'acceptation](../../sdk/typescript/core/test/snapshot-cases.v1.json) exerce également des invariants dans les champs. Un lecteur doit rejeter les échanges incomplets, les décalages d'observation en double, les suffixes d'historiques erronés et les reçus d'écriture incohérents. Une commande en attente stocke ses entrées originales et les arguments validés en tant que chaînes d'objets JSON. Préservez ces cordes exactement. Un champ facultatif absent signifie qu'il n'y a pas d'enregistrement de ce genre. Ne pas remplacer nul. Traiter l'instantané complet comme privé, y compris toute déclaration utilisateur écrite au point de contrôle. Lors de la suppression, supprimer la mémoire dérivée ainsi que les lignes source.

Lorsque vous utilisez des interruptions sans points de contrôle, conservez la portée du budget d'expédition ou un compte jeton sur l'approbation et sa réclamation jusqu'au rapprochement. Les lecteurs plus âgés rejettent les enregistrements avec le nouveau champ de jeton ou une revendication de portée. Mettre à niveau les lecteurs avant d'écrire ces revendications. Les auteurs précédents ont omis les comptes en tokens et les champs de réclamation, donc drainer les écrits en suspens sous leur configuration originale avant de les mettre à niveau. Si la portée originale est incertaine, vérifiez directement le reçu de l'entreprise. N'essayez jamais d'écrire pour reconstruire un reçu.

## Mises à niveau progressives

Gardez le contrat d'exécution et d'outil original avec chaque opération inachevée. Enregistrez leurs versions à côté de l'instantané privé sous la même serrure. Faites suivre un curriculum vitae, demandez une recherche ou une annulation à ce Worker, même lors d'un retour en arrière. S'il n'est pas disponible, laisser le dossier intact et se réconcilier avec le service d'affaires. Ne jamais transformer une défaillance de routage en un fil vide.

Les nouvelles approbations en attente portent `previewVersion: 1`. Les anciens lecteurs stricts rejettent ce champ. Déployez les lecteurs avant d'envoyer de nouvelles opérations au nouvel auteur. Ce lecteur accepte les prévisualisations complètes antérieures. Il s'arrête avant de charger un envoi lorsqu'un enregistrement ancien ne contient qu'une révision. Une révision est opaque, de sorte que son contenu à lui seul ne peut pas identifier l'auteur. Conserver la route originale jusqu'à ce que toutes les approbations et les revendications en attente sur cette route aient été drainées.

## Pièces jointes persistantes

Pour reprendre une exécution qui comprend des pièces jointes, activez les points de contrôle et fournissez `storage.artifacts` à côté de votre stockage de conversation verrouillé. Ses deux méthodes sont `put(key, parts, expiresAt)` et `get(key)`. Entreposez les pièces commandées avec leurs octets `Uint8Array`, appliquez l'expiration absolue en millisecondes Unix et supprimez automatiquement les entrées expirées, y compris les téléchargements abandonnés. Utilisez le stockage privé et traitez la clé entière comme opaque et sensible.

Un run stocke ses entrées séparément avant l'inférence. Le poste de contrôle possède une carte d'identité, un répertoire SHA-256 et une date limite. Lors de la récupération ou de l'approbation, l'agent réautorise l'appelant, charge l'entrée sous la même clé de thread autorisée et vérifie les capacités du digest et du modèle. Le contenu manquant ou modifié arrête l'opération. Le déclin d'une demande et la conciliation d'une écriture revendiquée n'ont pas besoin des octets originaux. Une fois terminée, une nouvelle question ne voit que le texte de la conversation.
