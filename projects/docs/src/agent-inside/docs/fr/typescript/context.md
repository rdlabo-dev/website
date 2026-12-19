---
title: "Historique et messages récents"
sourceRevision: 6ff3161c0aef7213bf40bf668d70b68df0be5ca08af5a39d10a8aff7eadd0fea
---

Pour répondre à la question « Pourquoi as-tu dit 12 hier et 14 aujourd’hui ? », il faut les deux observations datées. Une nouvelle recherche ne donne que la valeur du jour. La dernière page du chat peut ne mentionner que la livraison.

| Vue | Comportement par défaut |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `state.history` | Une entrée par message, conservant le début et la fin des textes longs dans la limite de 512 points de code Unicode. Les observations structurées restent jointes. |
| `state.pending` | Messages d’origine après le point de contrôle accepté et avant la fenêtre récente. |
| `state.recent` | Les six dernières chaînes de message sans modification, y compris les tours de confirmation et de reprise. |
| `state.checkpoint` | Résumé évalué des tours précédents et dernière réponse couverte. |
| Entrée du modèle | Restaurer la fin du texte original, sélectionner les tours récents et les observations datées, puis limiter l’historique combiné à 16 Kio. |

Créez un nouveau fil pour une conversation sans contexte antérieur.

Par défaut, [Compactage](../../sdk/typescript/core/src/context/compaction.ts) exclut du résumé les trois derniers tours. Le compactage démarre à six tours antérieurs ou à 4 Kio de texte antérieur sérialisé, dès le premier seuil atteint. Pour l’historique géré par le client, fixez les seuils sur `transcriptFormat` ou `openTranscript` lors de la planification du lot. Les corrections comptent avec la question d’origine. Le calcul des octets inclut l’encodage JSON UTF-8 des chaînes et un séparateur par entrée. Modifier ces seuils ne change ni la fenêtre récente ni les limites de lot par requête.

Le modèle de routine fusionne un lot de huit entrées au dernier point de contrôle. Si un seul tour dépasse la taille du lot, l'exécution le divise aux limites des points de code Unicode. Chaque partie engage sa propre génération et Jev examen par rapport à la source. Le point de contrôle n'avance qu'après que toutes les parties passent. Un verdict manquant ou rejeté laisse le poste de contrôle précédent en place. La demande suivante reprend à la même limite. Persistez dans tout l'État. L'indice compact ne peut à lui seul reconstituer les originaux. Les états plus anciens sans `pending` restent lisibles, mais le texte précédemment rejeté nécessite la transcription originale.

### Séparer le client et le serveur

Si le serveur conserve déjà l’état de la conversation, utilisez `agent.threads({ conversations })`. Lorsque le client gère la transcription chiffrée, importez `openTranscript` depuis `@agent-inside/core/context`. Ce point d’entrée ne charge ni AI SDK ni Zod à l’exécution. Voir les [dépendances homologues requises par point d’entrée](api.md#compatibility-before-10).

Passez les lignes autorisées dans l'ordre chronologique. Une ligne a un `id` et un `speaker` (`user` ou `assistant`). Les réponses peuvent inclure `replyTo` et un `checkpoint` enregistré.

Les réponses avec `replyTo` correspondent à une question antérieure par identifiant. Sinon, elles se rapportent à la dernière question. Pour les conversations entrelacées, utilisez des identifiants explicites. Dans la fenêtre récente, les réponses à une même question comptent ensemble. Chacune garde son identifiant pour la déduplication et la reprise. Utilisez une [archive](#encrypted-history-with-cursor-pagination) pour suivre les pages anciennes encore nécessaires. Passez `canCompact: false` tant que la couverture reste incomplète.

```ts
import { createTranscriptArchive, openTranscript } from '@agent-inside/core/context';

const archive = createTranscriptArchive(nextCursor);
const transcript = openTranscript(rows, {
  canCompact: archive.canCompact(rows),
  project: (question, reply) => JSON.stringify([question.safeText, reply.safeText]),
});
const result = await sendQuestion({ question, memory: transcript.memory });
const checkpoint = transcript.advance(result.checkpoint);
```

Enregistrez le point de contrôle renvoyé avec la réponse. Pour une étape d’interface ultérieure, renvoyez `transcript.memory`. Un point de contrôle absent ou refusé restaure les tours non compressés. Seul un point correspondant fait avancer le lot. Pour valider avec Zod à la frontière HTTP, `memorySchemas({ maxIdLength, maxTextLength })` de `@agent-inside/core/context/schema` renvoie les schémas de point de contrôle et de mémoire. Ils suppriment `constraints` fourni par le client. Au chargement depuis votre base, utilisez `storedCheckpoint.safeParse(value)` du même module pour conserver les déclarations originales. Avant d’utiliser le résumé, vérifiez que `through` correspond à une réponse de la transcription autorisée. Si la validation échoue, reconstruisez à partir des messages originaux. Les instantanés complets de fil effectuent déjà cette validation. Chaque lot exige un identifiant par tour. Le dernier doit correspondre à `through`. Reconstruisez les anciens lots sans identifiants depuis la transcription autorisée avec `openTranscript()`.

Pour une requête de taille limitée, utilisez `transcriptFormat` et appelez `openTurn().request()`. Conservez la transcription complète dans l’application pour les requêtes suivantes.

La génération et l’évaluation reçoivent comme contexte non fiable le résumé et les tours non compressés hors de la fenêtre active. L’assistant géré par défaut autorise pour ces tours trois fois le budget en octets du dialogue. Si le retard dépasse cette capacité, le moteur signale un contexte incomplet et conserve les tours complets les plus récents. Seul un résumé accepté déplace la limite. Conservez la transcription originale pour les citations exactes. Un résumé ne peut ni autoriser une écriture ni remplacer une nouvelle lecture.

L’historique reprend dans l’ordre les échanges complets les plus récents. Par défaut, reformuler une question ne peut pas faire réapparaître une ancienne instruction au-delà d’une lacune. Un identifiant exact, comme un numéro de colis, peut se trouver hors de cette fenêtre. Recherchez les enregistrements connus dans l’application. Transmettez les champs autorisés via `ephemeral` et évitez de répéter les tours déjà présents.

Pour une transcription client existante, `transcriptFormat` de `@agent-inside/core/context` lie les préfixes de rôle et d'événement à la politique d'historique. Passez les lignes autorisées à `openTurn` une fois par question. Pour une réessayer passez la question sauvegardée comme `saved`. Commettez le tour dans votre interface utilisateur seulement après avoir enregistré la question. Utilisez une réponse modèle-safe et l'autorisation de la liste des preuves dans `facts`.

```ts
const turn = history.openTurn(rows, question, { date: businessDate, previous, scope });
const body = turn.request({ controls }, { maxBytes: 65536, trimTail: 'controls' });
const reply = await send(body);
if (reply.checkpoint) turn.advance(reply.checkpoint);
turn.reply(reply.message, { sku: reply.sku });
```

Après une action de l'interface utilisateur, `turn.event(tag, detail)` accepte un préfixe d'événement configuré. Seuls les événements traînant dans le même champ sont reportés via `previous`. Réinitialisez-le en cas de changement de compte. Une sélection filtrée saute la mémoire mondiale. [Exemple de transcription publique](../../examples/typescript/screen.mjs) montre comment fixer les dates d'affaires et les UGS.

## Limites entre les étapes

Les assistants gérés et structurés réservent par défaut 16 Kio aux résultats d’outils courants par entrée du modèle. Si toutes les sorties sont des pages à curseur, l’assistant géré autorise trois pages de 8 Kio (24 Kio au total). Réglez `limits.maxToolOutputBytes` pour modifier cette limite (minimum 128). Le moteur mesure les octets JSON UTF-8 et privilégie les résultats récents entiers. Les arguments, l’encadrement des messages et les avis d’omission ne comptent pas dans ce budget. Pour un succès omis, la génération et l’évaluation voient `{ completed: true, outputOmitted: true, originalBytes }`. Les détails d’erreur deviennent `tool_error_details_omitted`. Si la réponse exige ces faits, renvoyez un agrégat ou une page d’enregistrements. Le résultat local et la politique de conservation ne changent pas.

Pour des tailles de modèle connues, vous pouvez affecter à `model.modelInputBytes` une table comme `{ 'small-model': 32768, 'large-model': 131072 }`. Chaque génération vérifie les messages sérialisés du modèle choisi, instructions système comprises. Dans ces plafonds en octets, prévoyez de la place pour les schémas d’outils, l’encadrement du fournisseur et la sortie. Ces plafonds n’estiment pas les tokens. Les modèles absents de la table n’ont pas de plafond supplémentaire. Seuls les anciens tours en attente peuvent être retirés, en entier. Le point de contrôle et la requête actuelle restent intacts. Si les seuls messages obligatoires dépassent le plafond, la requête s’arrête avant l’inférence.

### Reprise au cours d’un tour

Un tour géré ou structuré peut réessayer une génération à l'intérieur de `maxSteps` et l'allocation de jeton restante. Il utilise le même modèle et ne rejoue jamais un gestionnaire d'outil. La réessayer compte pour l'utilisation et est désactivée lorsque les outils SDK exécutés par le fournisseur sont offerts. Un dépassement de contexte signalé nécessite une plus petite prompte avec l'arriéré optionnel supprimé. Une défaillance transitoire nécessite un court délai. Les limites de taux exigent un délai de réessayer explicite. Retarde sur une seconde, les erreurs d'authentification, les requêtes invalides et les échecs inconnus arrêtent la récupération. L'annulation interrompt l'attente. L'utilisation signalée de tentatives ratées reste dans `usage.calls`, avec la raison normalisée dans `failure`. Une accusation non déclarée demeure inconnue.

Utilisez `limits.maxTokens` avec `run` ou `runStreamed`. Dès le seuil atteint, le moteur ne lance plus d’inférence ni d’action locale. Zéro désactive tout travail. Une réponse finale déjà approuvée peut être renvoyée. Vérifiez `turn.finishReason === 'budget_exceeded'` sur les tours d’Agent. Les résultats structurés exposent `usage.budgetStopped`. Une requête en cours peut dépasser le seuil, et toute sa consommation déclarée reste comptabilisée. Gérez séparément les limites de sortie du fournisseur et les quotas du compte.

### Acceptation et données manquantes

Lorsque la requête dépasse la limite d'entrée du modèle configuré, l'outil enregistré se rétrécit d'abord dans l'ordre. Une projection peut préserver les totaux scalaires et marquer le détail comme omis. Si nécessaire, l'exécution fait tomber des paires de dialogue plus anciennes avec un avis d'écart, puis réduit les autres détails de l'outil aux avis d'achèvement. Il s'arrête si l'entrée protégée ne peut toujours pas s'adapter.

Lors de l'examen sommaire d'une conversation stockée, Jev sélectionne également les instructions d'utilisateur originales qui expriment des contraintes ou des corrections. Le point de contrôle conserve les déclarations sélectionnées dans l'ordre chronologique en même temps que le résumé. Le modèle ne peut pas fournir de texte de remplacement. Les corrections plus récentes ont priorité. Le temps d'exécution conserve les huit dernières instructions distinctes sélectionnées jusqu'à 1 024 unités de code UTF-16 chacune. Des déclarations plus longues et plus anciennes s'appuient sur le résumé examiné. La sélection dépend de l'évaluateur. Conserver les règles obligatoires dans la politique d'application et les ID exacts dans les références privées. Les transcriptions projetées par le client n'ont pas de limites de haut-parleur de confiance pour cette sélection et conservent leur examen sommaire actuel. Les assistants à la transcription n'acceptent les octets et ne tournent que les seuils.

Le moteur compare les octets UTF-8 du message d’historique échappé avant et après compactage. Seul l’historique est mesuré. Consultez `compaction` dans la dernière entrée de trace de compactage pour connaître les tailles et l’acceptation du candidat évalué. Le moteur comptabilise le travail écarté, essaie chaque lot une seule fois par requête et garde l’ancienne limite en cas de rejet. Si la cible d’un point de contrôle manque dans une conversation enregistrée, la restauration et le remplacement automatique sont bloqués. Réparez l’enregistrement avant de réessayer. Supprimez les résumés dépendants lors de la suppression des données sources.

Pour les conversations cryptées, définissez `expiresAt` à une échéance absolue de confiance d'unix milliseconde. Gardez cette date limite stable à côté du chiffrement. La date limite lie tout le dossier. Les dossiers manquants ou expirés ne sont pas définis. La corruption rejette la charge. Cet adaptateur de conversation fixe ne gère pas les revendications d'action. N'expirez jamais les écrits non résolus.

## Mesurer l’historique enregistré

Exécutez `npm run eval:history` à la racine du dépôt. Le fixture hors ligne redémarre l'agent entre les échantillons et vérifie l'observation du stock la plus ancienne, le nombre de messages et le point de contrôle. Avec un champ fixe de 1 000 octets par lecture, l'instantané encodé mesurait 46 162 octets à 40 tours et 115 093 octets à 100. À 100 tours, 95 octets de contenu de message sérialisé sont de nouveau apparus dans les tableaux récents et en attente. Ces mesures ne font que dupliquer le texte du dialogue. Les résultats des outils répétés sont des observations distinctes. Les chronométrages de décodage dépendent de la machine.

Le stockage se développe toujours avec des observations conservées. Établir une politique de conservation sur le magasin et préserver les écrits et les approbations non résolus.

## Historique chiffré avec pagination par curseur

Créer un `createTranscriptArchive<Row>(nextCursor)` à partir de `@agent-inside/core/context` par tête autorisée. Remplacez-le sur un changement de portée ou une tête disjointe. Passez `true` comme deuxième argument si la tête a un écart. Avant un tour, appelez `await archive.extend(load)`. Revenez à une page par chargement en `{ items, nextCursor }`, en premier, avec `undefined` à n'importe quelle position illisible. L'archive charge jusqu'à deux pages, s'arrête aux trous ou aux curseurs répétés et conserve le curseur sur une requête défaillante. Passez la tête chronologique contiguë à `archive.history(head)`, puis utilisez `archive.canCompact(rows)` sur ce résultat. Gardez l'archive séparée de la pagination de défilement.

## Contrats de l’application

Pour le chat soutenu par la base de données, utilisez `messageHistory` depuis la racine et validez les enregistrements de confiance avec `storedCheckpoint` depuis `/context/schema`. Vérifiez que le curseur appartient à la conversation autorisée avant de réutiliser un résumé.

`archive.retryable()` est vrai après un chargement de page échoué alors que le même curseur peut être retrié. Un trou permanent connu nécessite une nouvelle fenêtre d'historique autorisée.

Lire `archive.status()` après le chargement des pages. Une archive complète avec zéro ligne représente une histoire vide. Une archive en attente a encore des pages plus anciennes. Une archive incomplète a une ligne illisible, un cycle de curseur ou une charge échouée. Gardez le suffixe lisible et dites au modèle quand une comparaison manque de preuves. Un autre `extend` récupère le curseur échoué. Arrêtez toujours l'autorisation perdue. Utilisez `canCompact(rows)` pour vérifier séparément une limite de contrôle utilisable.

### Corrections et observations antérieures

Le chemin de chat AI SDK rejoue un suffixe contigu comme dialogue. Les échanges non résumés antérieurs s'inscrivent dans un arriéré limité distinct, le plus récent d'abord, et sont présentés chronologiquement. Un point de contrôle examiné représente un dialogue plus ancien. Les observations datées peuvent surpasser la prose environnante. Une lacune ou un résumé inexact peut cacher une correction. Demandez des éclaircissements ou vérifiez un enregistrement courant avant de vous fier à une valeur passée. Voir le [exemple d'historique hors ligne](../../examples/typescript/history.mjs).

[Guide du développeur](../README.md)
