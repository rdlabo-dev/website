---
title: "Historique et messages récents"
sourceRevision: 0dbd96761a6d606b382b7a4b9c6ea720131f248e67bc5c8e81577a9e05aef699
---

Pour répondre à la question « Pourquoi as-tu dit 12 hier et 14 aujourd’hui ? », il faut les deux observations datées. Une nouvelle recherche ne donne que la valeur du jour. La dernière page du chat peut ne mentionner que la livraison.

| Affichage               | comportement par défaut                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `state.history`    | Une entrée par message, en conservant le début et la fin du texte long dans 512 points de code Unicode. Les observations structurées restent attachées. |
| `state.pending`    | Messages verbales après le point de contrôle accepté et avant la fenêtre récente.                                                              |
| `state.recent`     | Les six dernières chaînes de messages, y compris la confirmation et les tours de récupération.                                                         |
| `state.checkpoint` | Un résumé des premiers tours et la dernière réponse qu'il contient.                                                                          |
| Entrée du modèle        | Restaurer la queue, sélectionner les tours récents et les observations datées, puis emballer l'historique combiné sous 16 KiB.                       |
Définissez `recentCount` pour choisir le nombre de messages à conserver dans `state.recent`. Cela affecte également les derniers tours du modèle. Avec `recentCount: 0`, le tableau est vide, mais le modèle peut toujours recevoir des messages en attente, des résumés et des observations antérieures pertinentes. Démarrez un nouveau thread lorsque vous avez besoin d'une conversation sans contexte préalable.

[Compactage](../../sdk/typescript/core/src/context/compaction.ts) garde les trois tours les plus récents en dehors du résumé par défaut. Compaction commence à six tours plus anciens ou à 4 KiB de texte sérialisé plus ancien, selon le premier des deux. Pour modifier le seuil, définissez `compaction` sur `createAgent` ou `replies.compaction` pour les conversations et les threads stockés.

```ts
const agent = createAgent({
  model,
  tools,
  compaction: { turns: 12, bytes: 8192 },
});
```

Les deux champs sont des entiers positifs facultatifs. Les champs oubliés conservent leurs valeurs par défaut. Pour l'historique du client, définissez la même option sur `transcriptFormat` ou `openTranscript` où le lot est planifié. Les corrections comptent avec leur question initiale. Le nombre d'octets comprend l'encodage de chaîne UTF-8 JSON et un délimiteur par entrée. La modification de ces seuils laisse intacte la fenêtre récente et les limites des lots par demande.

Le modèle de routine fusionne un lot de huit entrées au dernier point de contrôle. Si un seul tour dépasse la taille du lot, l'exécution le divise aux limites des points de code Unicode. Chaque partie engage sa propre génération et Jev examen par rapport à la source. Le point de contrôle n'avance qu'après que toutes les parties passent. Un verdict manquant ou rejeté laisse le poste de contrôle précédent en place. La demande suivante reprend à la même limite. Persistez dans tout l'État. L'indice compact ne peut à lui seul reconstituer les originaux. Les états plus anciens sans `pending` restent lisibles, mais le texte précédemment rejeté nécessite la transcription originale.

### Séparer le client et le serveur

Pour un serveur qui persiste déjà l'état de conversation, configurez `storage.conversations` sur l'agent. Lorsque le client possède la transcription chiffrée, importez `openTranscript` de `@agent-inside/core/context`. Cette entrée ne charge ni AI SDK ni Zod à l'exécution. Voir [pairs requis par point d'entrée](api.md#compatibility-before-10).

Passez les lignes autorisées dans l'ordre chronologique. Une ligne a un `id` et un `speaker` (`user` ou `assistant`). Les réponses peuvent inclure `replyTo` et un `checkpoint` enregistré.

Les réponses avec `replyTo` correspondent à une question antérieure par ID. Sans elle, la réponse appartient à la dernière question. Utilisez des identifiants explicites pour les conversations entrelacées. Plusieurs réponses à une question comptent ensemble pour la fenêtre récente. Chacun conserve sa propre carte d'identité pour la déduplication et la reprise. Le groupe `dialogueRows(rows)` répond par des questions à rejouer. Compaction suit l'ordre de réponse si les corrections tardives restent après un point de contrôle sauvegardé. Un client paginé peut utiliser `hasCheckpointBoundary(rows)` pour vérifier si le tour référencé et la réponse portant le point de contrôle sont tous les deux présents. Si une réponse ultérieure fait référence à une question manquante, n'oubliez pas de charger des pages plus anciennes. Alors que les pages restent et que cette vérification est fausse, passez `canCompact: false`. Même après le chargement de chaque page, une référence explicite à une question manquante après le point de contrôle maintient le compactage interrompu. Restaurer la question manquante ou résoudre la référence cassée dans l'archive source avant d'avancer.

```ts
import { hasCheckpointBoundary, openTranscript } from '@agent-inside/core/context';

const transcript = openTranscript(rows, {
  canCompact: allEarlierPagesLoaded || hasCheckpointBoundary(rows),
  project: (question, reply) => JSON.stringify([question.safeText, reply.safeText]),
});
const result = await sendQuestion({ question, memory: transcript.memory });
const checkpoint = transcript.advance(result.checkpoint);
```

Enregistrez le point de contrôle retourné avec la réponse. Pour une étape de suivi de l'interface utilisateur, envoyez à nouveau `transcript.memory`. Un point de contrôle rejeté ou manquant restaure les tours non compressés. Seul un point de contrôle correspondant avance le lot. Pour la validation Zod à une limite HTTP, `memorySchemas({ maxIdLength, maxTextLength })` de `@agent-inside/core/context/schema` retourne les schémas de points de contrôle et de mémoire. Ces bandes `constraints` fournis par le client. Lorsque vous chargez un point de contrôle à partir de votre propre base de données, utilisez `storedCheckpoint.safeParse(value)` du même module pour préserver les instructions originales. Correspondez `through` à une réponse dans la transcription autorisée avant d'utiliser le résumé. Si la validation échoue, recompilez à partir des messages originaux. Des instantanés complets de thread effectuent déjà cette validation. Si des identifiants de lot sont fournis, ils doivent correspondre au nombre de tours et se terminer à `through`.

Utilisez `packWithMemory` de `@agent-inside/core/context` pour préparer une requête JSON.

```ts
const request = packWithMemory(
  { messages, controls },
  {
    maxBytes: 65536,
    memory,
    visible: visibleReplyIds,
    trimTail: 'controls',
  },
);
```

Le temps d'exécution réserve de l'espace pour le point de contrôle, ne coupe que le tableau sélectionné à partir de la fin, et s'inscrit dans l'historique en attente dans le reste des octets UTF-8. Fournir les ID déjà présents dans le dialogue conservé afin d'éviter les duplications. Un lot surdimensionné retourne à la file d'attente en attente. L’historique manquante est signalée. Champs obligatoires qui ne peuvent pas monter un `RangeError`. Conservez la transcription originale pour les demandes ultérieures. Pour les mises en page personnalisées, `memoryReserveBytes` et `fitMemory` restent disponibles.

Génération et examen reçoivent le résumé et tous les tours non compressés qui sont tombés en dehors de la fenêtre active comme arrière-plan méfiant. L'assistant géré par défaut permet trois fois le budget de l'octet de dialogue pour ces tours supplémentaires. L'application restaurant utilise le reste de l'espace dans sa demande 64 KiB après les contrôles d'emballage écran, le dialogue actuel et la mise à jour de contrôle. Lorsque l'arriéré dépasse cet espace, le contexte d'exécution est incomplet et conserve les derniers tours complets. Seul un résumé accepté avance la frontière. Conservez la transcription originale pour des citations exactes. Un résumé ne peut pas autoriser une écriture ou remplacer une nouvelle lecture.

L’historique utilise les derniers échanges complets dans l'ordre. Par défaut, modifier le libellé d'une question ne peut pas faire passer une ancienne instruction à travers une lacune. Un identifiant exact tel qu'un numéro de colis peut tomber en dehors de cette fenêtre. Pour un besoin connu, fournir une politique AI SDK `recall` avec `activeBudget` et `searchable`, ou définir `searchable` ou `subjects` sur `transcriptFormat`. [Correspondance des mots clés](../../sdk/typescript/core/src/context/recall.ts) peut sélectionner un tour sans rapport avec un phrasé similaire. Texte autorisé du projet seulement. [Emballage final](../../sdk/typescript/core/src/context/history.ts) garde ce groupe d'archives ensemble ou le dépose ensemble. La limite d'octets s'applique à l'enveloppe d'historique, à l'exclusion des instructions système, des schémas, de la rétroaction en tour et de la sortie.

Pour une conversation fixe sur `@agent-inside/core/structured`, lier `encryptedConversation({ scope, key, load, save })` comme le magasin de conversation. Utilisez une CryptoKey AES-GCM et une portée de conversation autorisée unique. Chargez les octets de chiffrement (ou non définis) et enregistrez les octets. L'hôte gère les clés et l'accès. Les lectures structurées conservent les observations séparément des messages récents, les plus récents dans le budget des preuves. Seulement les faits de retour appropriés pour le stockage et les futurs appels modèles.

Pour une transcription client existante, `transcriptFormat` de `@agent-inside/core/context` lie les préfixes de rôle et d'événement à la politique d'historique. Passez les lignes autorisées à `openTurn` une fois par question. Pour une réessayer passez la question sauvegardée comme `saved`. Commettez le tour dans votre interface utilisateur seulement après avoir enregistré la question. Utilisez une réponse modèle-safe et l'autorisation de la liste des preuves dans `facts`.

```ts
const turn = history.openTurn(rows, question, { date: businessDate, previous, scope });
const body = turn.request({ controls }, { maxBytes: 65536, trimTail: 'controls' });
const reply = await send(body);
const checkpoint = turn.advance(reply.checkpoint);
turn.reply(reply.message, { sku: reply.sku });
```

Après une action de l'interface utilisateur, `turn.event(tag, detail)` accepte un préfixe d'événement configuré. Seuls les événements traînant dans le même champ sont reportés via `previous`. Réinitialisez-le en cas de changement de compte. Une sélection filtrée saute la mémoire mondiale. [Exemple de transcription publique](../../examples/typescript/screen.mjs) montre comment fixer les dates d'affaires et les UGS.

## Limites entre les étapes

Les assistants gérés et structurés par défaut à 16 KiB pour les résultats de l'outil en direct par entrée du modèle. Lorsque toutes les sorties sont des pages de curseur, la gestion par défaut permet trois 8 pages KiB (24 KiB au total). Définissez `maxToolOutputBytes` pour le modifier (minimum 128). L'exécution mesure les octets UTF-8 JSON et préfère les résultats entiers récents. Les arguments d'outils, le cadrage des messages et les avis d'omission sont en dehors du présent budget. Génération et examen voir `{ completed: true, outputOmitted: true, originalBytes }` pour un succès omis. Les détails d'erreur deviennent `tool_error_details_omitted`. Une ébauche structurée de `fromEvidence` nécessite tous ses faits. Si elles dépassent la limite, l'exécution saute le brouillon et utilise son retour s'il est fourni. Retournez un agrégat ou une page d'enregistrements lorsque la réponse a besoin de ces faits. Le résultat local et la politique de rétention sont inchangés.

Pour les tailles de modèles connues, définissez éventuellement `modelInputBytes` sur une carte telle que `{ 'small-model': 32768, 'large-model': 131072 }`. Chaque génération vérifie les messages sérialisés du modèle sélectionné, y compris les instructions du système. Laissez place aux schémas d'outils, au cadrage du fournisseur et à la sortie lors du choix de ces plafonds octets. Ils n'estiment pas les tokens. Les modèles non répertoriés n'ont pas de plafond supplémentaire. Seuls les tours plus anciens en attente peuvent être abandonnés. Le poste de contrôle et la demande actuelle restent intacts. Si les messages requis dépassent le plafond, la requête s'arrête avant l'inférence.

### Reprise au cours d’un tour

Un tour géré ou structuré peut réessayer une génération à l'intérieur de `maxSteps` et l'allocation de jeton restante. Il utilise le même modèle et ne rejoue jamais un gestionnaire d'outil. La réessayer compte pour l'utilisation et est désactivée lorsque les outils SDK exécutés par le fournisseur sont offerts. Un dépassement de contexte signalé nécessite une plus petite prompte avec l'arriéré optionnel supprimé. Une défaillance transitoire nécessite un court délai. Les limites de taux exigent un délai de réessayer explicite. Retarde sur une seconde, les erreurs d'authentification, les requêtes invalides et les échecs inconnus arrêtent la récupération. L'annulation interrompt l'attente. L'utilisation signalée de tentatives ratées reste dans `usage.calls`, avec la raison normalisée dans `failure`. Une accusation non déclarée demeure inconnue.

Utilisez `limits.maxTokens` avec `createAgent` ou `run`. Utilisez `replies.maxTurnTokens` pour un plan de réponse personnalisé. Au-dessus du seuil, l'exécution cesse de commencer une inférence ou des actions locales. Zéro désactive le travail. Une réponse finale déjà approuvée peut revenir. Vérifiez `turn.finishReason === 'budget_exceeded'` sur Agent tourne. Les résultats structurés exposent `usage.budgetStopped`. Une demande en cours peut dépasser le seuil et son utilisation totale compte toujours. Maintenir les limites de production des fournisseurs et les quotas de compte séparés.

### Acceptation et données manquantes

Lorsque la requête dépasse la limite d'entrée du modèle configuré, l'outil enregistré se rétrécit d'abord dans l'ordre. Une projection peut préserver les totaux scalaires et marquer le détail comme omis. Si nécessaire, l'exécution fait tomber des paires de dialogue plus anciennes avec un avis d'écart, puis réduit les autres détails de l'outil aux avis d'achèvement. Il s'arrête si l'entrée protégée ne peut toujours pas s'adapter.

Lors de l'examen sommaire d'une conversation stockée, Jev sélectionne également les instructions d'utilisateur originales qui expriment des contraintes ou des corrections. Le point de contrôle conserve les déclarations sélectionnées dans l'ordre chronologique en même temps que le résumé. Le modèle ne peut pas fournir de texte de remplacement. Les corrections plus récentes ont priorité. Le temps d'exécution conserve les huit dernières instructions distinctes sélectionnées jusqu'à 1 024 unités de code UTF-16 chacune. Des déclarations plus longues et plus anciennes s'appuient sur le résumé examiné. La sélection dépend de l'évaluateur. Conserver les règles obligatoires dans la politique d'application et les ID exacts dans les références privées. Les transcriptions projetées par le client n'ont pas de limites de haut-parleur de confiance pour cette sélection et conservent leur examen sommaire actuel. Les assistants à la transcription n'acceptent les octets et ne tournent que les seuils.

Le temps d'exécution compare les octets UTF-8 du message d'historique échappé avant et après compactage. Avec un tokenizer local, définissez `compaction.countTokens(message, model)` sur un agent de conversation stocké. Le callback reçoit de l’historique privée. Gardez-le local et synchrone. Un nombre entier positif valide doit également diminuer. Un compteur non disponible revient à la vérification par octet. Ceci ne mesure que la partie historique. Inspecter `compaction` sur l'entrée finale de trace compacte pour la taille et l'acceptation d'un candidat examiné. Les compteurs d'exécution ont rejeté le travail, essaye chaque lot une fois par demande et garde l'ancienne limite sur le rejet. Une cible de contrôle manquante dans une conversation stockée bloque la restauration et empêche le remplacement automatique. Réparer l'enregistrement avant de réessayer. Résumés dépendants des purges lors de la suppression des enregistrements sources.

Pour les conversations cryptées, définissez `expiresAt` à une échéance absolue de confiance d'unix milliseconde. Gardez cette date limite stable à côté du chiffrement. La date limite lie tout le dossier. Les dossiers manquants ou expirés ne sont pas définis. La corruption rejette la charge. Cet adaptateur de conversation fixe ne gère pas les revendications d'action. N'expirez jamais les écrits non résolus.

## Mesurer l’historique enregistré

Exécutez `npm run eval:history` à la racine du dépôt. Le fixture hors ligne redémarre l'agent entre les échantillons et vérifie l'observation du stock la plus ancienne, le nombre de messages et le point de contrôle. Avec un champ fixe de 1 000 octets par lecture, l'instantané encodé mesurait 46 162 octets à 40 tours et 115 093 octets à 100. À 100 tours, 95 octets de contenu de message sérialisé sont de nouveau apparus dans les tableaux récents et en attente. Ces mesures ne font que dupliquer le texte du dialogue. Les résultats des outils répétés sont des observations distinctes. Les chronométrages de décodage dépendent de la machine.

Le stockage se développe toujours avec des observations conservées. Établir une politique de conservation sur le magasin et préserver les écrits et les approbations non résolus.

## Historique chiffré avec pagination par curseur

Créer un `createTranscriptArchive<Row>(nextCursor)` à partir de `@agent-inside/core/context` par tête autorisée. Remplacez-le sur un changement de portée ou une tête disjointe. Passez `true` comme deuxième argument si la tête a un écart. Avant un tour, appelez `await archive.extend(load)`. Revenez à une page par chargement en `{ items, nextCursor }`, en premier, avec `undefined` à n'importe quelle position illisible. L'archive charge jusqu'à deux pages, s'arrête aux trous ou aux curseurs répétés et conserve le curseur sur une requête défaillante. Passez la tête chronologique contiguë à `archive.history(head)`, puis utilisez `archive.canCompact(rows)` sur ce résultat. Gardez l'archive séparée de la pagination de défilement.

### Revenir sur une liste numérotée

Pour les requêtes typées, définissez `request.transcript` à `format` sur `createAgent`. Core lit l'entrée validée une fois, rejette un message utilisateur final vierge ou manquant avant `prepare(input, question)`, et fournit le message et l'historique automatiquement. Retourner le contexte d'outil autorisé de `prepare` et omettre `message` et `history`. Les événements de l'interface utilisateur restent en `question.events` et ne changent pas les indices de réponse. Par défaut, les champs d'observation restent en dehors du dialogue modèle. Pour inclure des preuves de réponse vérifiées, configurez `evidence(row)` sur `transcriptFormat`. Retourner `{ data: { items }, subjects: items.map(item => item.name) }` ou `undefined`. La liste `question.mentionedSubjects` contient des sujets uniques mentionnés dans le dernier message ou l'entrée conversationnelle précédente. Ces matches ne sont que des conseils de routage. Revérifier l'accès et l'état en direct avant d'agir sur une référence.

`inspect(request)` et `read(request)` exposent tous deux `userTexts`, un tableau en lecture seule de messages d'utilisateur en ordre filaire, y compris des questions répétées. Il conserve le texte original après avoir supprimé la balise utilisateur. Les messages non tagués comptent aussi comme texte utilisateur. Les réponses, les événements de l'interface utilisateur et les métadonnées d'observation restent hors de ce tableau. Utilisez-le pour correspondre à la formulation, ne jamais établir l'autorisation.

Une requête emballée peut joindre au maximum une observation à chaque index de message. Combiner tous les champs de cet index en un seul objet. Les valeurs `turn` dupliquées sont rejetées avant projection, y compris sur les événements de l'interface utilisateur. Le lecteur de transcription intégré retourne HTTP 400 par l'intermédiaire de l'agent de requête pour ce cas.

Utilisez `history.replyAt(turn)` sur le résultat de `transcriptFormat(...).inspect(request)`. Un numéro de tour absent sélectionne la réponse précédente pour les événements de l'interface utilisateur. Une référence explicite manquante renvoie `undefined`. Demandez des éclaircissements dans ce cas.

Résoudre la sélection d'un utilisateur par rapport à la liste originale avant de lire les données en direct.

```ts
import { resolveChoices } from '@agent-inside/core/context';

const offers = [{ id: 'sizes', options: ['small', 'large'] }];
const selection = resolveChoices(
  offers,
  [{ key: 'sizes', numbers: [2] }],
  group => ({ key: group.id, items: group.options }),
);
```

Le résultat contient des groupes `resolved` avec les éléments sélectionnés et les groupes `pending` en ordre d'affichage. Les positions non valides et les groupes ambigus rejettent toute la sélection. Utilisez les offres autorisées et revérifiez les autorisations avant d'agir.

Utilisez `readSelection(fields, choiceSelections(groupFields, limits))` de `@agent-inside/core/context/schema` lorsqu'une recherche prend en charge les suivis. Une sélection null fait référence à la réponse précédente. Une seule `readTurn` répète une recherche spécifique. Un ensemble complet de champs la met à jour ou lance une nouvelle recherche lorsque `readTurn` est null. Les choix numérotés nécessitent le tour d'origine. Utilisez les champs requis pour distinguer une nouvelle sélection d'une répétition.

Pour les noms exacts, `matchChoices(keys, labels, key => lists.get(key))` de `@agent-inside/core/context` produit des positions pour `resolveChoices`. Une étiquette manquante ou ambiguë dans n'importe quel groupe retourne indéfinie. Vérifiez la portée originale avant d'offrir une liste et demandez des précisions si une référence explicite ne peut pas être résolue.

## Contrats de l’application

Pour le chat soutenu par la base de données, utilisez `messageHistory` depuis la racine et validez les enregistrements de confiance avec `storedCheckpoint` depuis `/context/schema`. Vérifiez que le curseur appartient à la conversation autorisée avant de réutiliser un résumé.

Pour l'historique client, les exportations publiques de `/context` sont `transcriptFormat`, `createTranscriptArchive`, `openTranscript`, `createReplySession`, `textPage` et les types `Checkpoint`, `Transcript`, `TranscriptMessage` et `ReplyClaim`. Les algorithmes d'emballage et de compactage restent expérimentaux.

`archive.retryable()` est vrai après un chargement de page échoué alors que le même curseur peut être retrié. Un trou permanent connu nécessite une nouvelle fenêtre d'historique autorisée.

Lire `archive.status()` après le chargement des pages. Une archive complète avec zéro ligne représente une histoire vide. Une archive en attente a encore des pages plus anciennes. Une archive incomplète a une ligne illisible, un cycle de curseur ou une charge échouée. Gardez le suffixe lisible et dites au modèle quand une comparaison manque de preuves. Un autre `extend` récupère le curseur échoué. Arrêtez toujours l'autorisation perdue. Utilisez `canCompact(rows)` pour vérifier séparément une limite de contrôle utilisable.

### Corrections et observations antérieures

Le chemin de chat AI SDK rejoue un suffixe contigu comme dialogue. Les échanges non résumés antérieurs s'inscrivent dans un arriéré limité distinct, le plus récent d'abord, et sont présentés chronologiquement. Un point de contrôle examiné représente un dialogue plus ancien. Les observations datées peuvent surpasser la prose environnante. Une lacune ou un résumé inexact peut cacher une correction. Demandez des éclaircissements ou vérifiez un enregistrement courant avant de vous fier à une valeur passée. Voir le [exemple d'historique hors ligne](../../examples/typescript/history.mjs).

[Guide du développeur](../README.md)
