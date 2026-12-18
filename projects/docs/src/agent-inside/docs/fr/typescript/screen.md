---
title: "Personnaliser la requête et proposer des actions à l’écran"
sourceRevision: dc60ec9b1a3bf50e259d042d0abb5cfda9cc19a1841a1d75e9c82477c47a250c
---

Après « Inscris quatre personnes sur le formulaire », le client doit rester sur l’écran de réservation avec le nombre de personnes prérempli. Il peut encore le modifier ou quitter la page sans enregistrer.

Utilisez ce chemin lorsque l'application a besoin de propositions validées pour les contrôles visibles. Core propose un contrôle ou des champs. L'application possède la page, la visibilité, les permissions, la localisation, la confirmation et la soumission.

Utilisez `tool({ kind: ToolKind.Proposal, description, inputSchema })` pour une proposition sans gestionnaire. Une valeur de formulaire proposée ne donne pas la permission d'écrire. Pour un [action confirmée](confirmation.md), affichez le résumé d'interruption, les modifications et les avertissements à chaque modification de son ID. Gardez le bouton d'approbation séparé des contrôles générés par le modèle.

Commencez par le [écran d'inventaire](../../examples/typescript/screen.mjs) pour réutiliser une lecture MCP autorisée. Utilisez le [exemple de contrôles partagés](tools.md#define-tools-that-share-a-scope) avec `assistant.handle(request)`. Le callback `prepare` s'exécute après validation d'entrée et limitation du taux. Construisez son résultat à partir de paramètres de confiance et ne jamais y diffuser la requête.

Si le middleware a déjà chargé le shop en cours, passez-le sous `{ context }` à `run(input, { context })`, `handle(request, { context })` ou `plan(input, { context })` côté serveur. Le gestionnaire appelle `prepare(input, context)`, ou `prepare(input, question, context)` avec une transcription. Le dernier argument est `null` lorsqu'il est omis. Un champ dans le corps de la requête ne peut pas le fournir.

Retournez le contexte autorisé pour ce tour pour partager les vérifications existantes de l'application avec `enabled`, le garde et la recherche. Par exemple, un écran réservé au personnel peut utiliser ce callback.

```ts
prepare({ message }, context) {
  if (!context || !canViewStock(context)) return new Response(null, { status: 403 });
  return { message, context };
}
```

Vous pouvez toujours charger des services à l'intérieur de `prepare`. Ne retournez que les conseils de routage public dans `facts`. Ne copiez jamais un contexte privé dans des champs visibles par modèle.

Pour une réponse qui n'a pas besoin d'appel de modèle, importez `immediateReply` de `@agent-inside/core` et retournez `immediateReply(data)` de `prepare`. Fournissez les champs de réponse publique que votre client attend. Le gestionnaire envoie JSON avec `meta.threadId` réglé sur `null` et zéro tokens, même lorsque le client accepte un flux de progression. Un `Response` brut est réservé aux erreurs 4xx et 5xx.

- `prepare` retourne un `context` privé pour les outils. Le retour de `context: null` désactive l'ensemble de la carte d'outil enregistrée. Pour offrir des rendus en lecture seule même sans enregistrement sélectionné, retournez une carte d'outil de lecture séparée de `presentation(input, context)`. Ces outils fonctionnent à l'extérieur de la garde partagée et ne reçoivent pas automatiquement de contexte privé. Utiliser uniquement les données autorisées dans leurs fermetures. Les lectures portables peuvent signaler des progrès sans danger avec `await progress?.('inventory')` à l'intérieur de `execute(args, { context, progress })`.
- `facts` contient des conseils de routage publics. Utilisez `selection: { kind: "invoice" }` pour un enregistrement sélectionné même au premier tour. L'exécution n'infert pas la sélection à partir des noms de champs.
- Définissez `timeZone` une fois pour les requêtes calendar-aware. Un `calendar.today` ou `calendar.timeZone` de confiance dans `prepare` outrepasse les valeurs par défaut pour ce tour. Les outils et les entrées de modèle utilisent la même date d'ancrage. Gardez `today` et `timeZone` hors de vos données pour utiliser ces valeurs par défaut.
- Mettre les preuves publiques nécessaires à chaque recherche dans `sharedData`. Le classificateur ne reçoit toujours que des faits de routage. Une recherche sans `data` hérite de l'entrée pleine tour. Définissez `lookup.data` pour le limiter à ces champs et données partagées. Utilisez `data: {}` pour les données partagées uniquement. Les champs explicites ont priorité sur les données partagées par défaut.
- Une lecture directe hérite de `readInstructions`, revenant à `instructions` du tour. Utilisez `instructions: { append: 'Preserve quantities in their original units.' }` pour ajouter une règle. Une chaîne remplace les instructions de domaine pour cette lecture.
- Pour un [transcript étiqueté](context.md), définissez `transcript: format` et utilisez `prepare(input, question) { return { context: authorizedServices, data: { events: question.events } } }` si les événements sont sûrs à partager. Core fournit le message et l'historique.
- Lorsque vous fournissez `history` manuellement, incluez le dernier message utilisateur à la fin du dialogue autorisé. Seul le rôle et le contenu atteignent le classificateur et le modèle. Les gestionnaires d'outils reçoivent des entrées validées et le contexte hôte. Utilisez `isolated: true` pour exclure la mémoire d'une conversation plus large. Le temps d'exécution utilise des identifiants de contrôle, de mémoire et d'observation validés lorsqu'ils sont présents. Autoriser de nouveau les propositions sur présentation.
- Ajoutez `policies: { stock: { enabled: ctx => ctx.canRead, progress: 'inventory' } }` pour une boutique avec un drapeau `canRead`. Les clés inconnues de la politique échouent l'enregistrement. Réinitialisez les pannes d'autorisation dans `onToolError`.
- Par défaut, Jev peut directement sélectionner une lecture d'écran. Pour une recherche restreinte, utilisez `policies: { stock: { lookup: { key: 'inventory' } } }`. Le primaire disponible fournit la description et active la recherche. Les outils associés peuvent déclarer `topic: 'inventory'`. Gardez les compagnons de recherche uniquement désactivés lorsque leur primaire est désactivé. Les matériaux de référence avec `routing: 'reference'` sont exclus du rembourrage, y compris sur les dossiers dont la classification est incomplète. Donnez des clés distinctes aux outils primaires indépendants. Avec plusieurs groupes actifs, Jev choisit une clé ou `other` en une seule question. Chaque groupe conserve ses propres données, instructions et compagnons.
- Pour une transcription taguée, activez `shareEvents: true` seulement lorsque chaque événement de l'interface utilisateur étiquetée est sûr d'envoyer à tous les modèles de lecture. Seuls le texte de l'événement et l'index de tour sont inclus.
- Définissez `instructions` et un `readInstructions` plus court une fois sur l'agent. Un enregistrement sélectionné hérite des instructions complètes plus `selection.instructions`. Les dépassements par tour ont priorité.
- Par défaut, les reconnaissances suivent les mêmes instructions linguistiques que les autres réponses.
- Retournez un `acknowledgement` localisé de `prepare` pour répondre à un merci autonome sans génération. L'exécution réserve la contrainte `thanks` et offre la même réponse après une recherche sur les tours de suivi.
- Suppliez `budget: { limitTokens, usedTokens }` sur l'assistant ou retournez-le de `prepare` pour un solde connu, ou `budget: { store, scope, period, limitTokens }` pour les réservations atomiques. Le serveur fournit ces valeurs. L'application restaurant utilise une réservation pour l'ensemble du tour.
- Pour inspecter le routage sans inférence, appelez `assistant.plan(validatedInput)` dans un test de serveur. Il exécute le callback de l'application, y compris toute lecture de base de données. Il saute la validation HTTP et limite le taux. Gardez le plan privé.

## Enregistrer un catalogue une seule fois

Sélectionnez les lectures que l'hôte peut partager avec MCP. Enregistrez leurs permissions une fois, appliquez des gardes d'entrée partagés, puis formatez les mêmes lectures pour l'écran. Gardez des outils d'écran tels que `previousCount` dans la carte de l'écran.

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, formatReply, formatToolError } from '@agent-inside/core';
import { guardReads } from '@agent-inside/core/tools';
import { screenReply } from '@agent-inside/core/structured';
import { createMcpServer } from '@agent-inside/mcp';

const shared = guardReads(shopGuard, createToolCatalog({
  inventory: { tool: inventory, permissions: ['inventory.read'] },
}));
const agent = createAgent({
  model: provider,
  tools: {
    inventory: formatReply(shared.inventory, value =>
      screenReply(typeof value === 'string' ? value : value.sku + ' has ' + value.count + ' bottles left.')),
    previousCount,
  },
  request: {
    schema, prepare,
    policies: { previousCount: { enabled: ctx => !!ctx.previous } },
    onToolError: formatToolError<Services, Reply>({ inventory: ledgerError }),
  },
});
const mcp = createMcpServer({ name: 'shop', version: '1', tools: shared, auth });
```

Pour une lecture de retour `{ sku: 'red', count: 12 }`, MCP reçoit ces deux champs. Affichages de chat Il reste 12 bouteilles.Le formateur fonctionne sans autre appel de modèle. Gardez les champs privés hors du résultat de lecture même si le formateur de chat les ignore.

Pour authentifier MCP utiliser des outils autorisés et fournir les autorisations actuelles dans le résultat `prepare` de la demande de chat. Utilisez `guardReads` pour les vérifications d'entrée partagées. Utilisez `enabled` uniquement pour les entrées de chat. Les soumissionnaires, la progression, le routage et `onToolError` s'appliquent uniquement au chat. L'adaptateur MCP reçoit le résultat portable d'origine après le même garde. Vérifiez qu'il est sûr de partager.

Passer une carte des noms d'outils à `formatToolError`. Chaque valeur est soit une fonction de réponse recevant `(error, context)` ou une politique avec `{ when, report, message }`. Défaillances pour les outils sans propagation de gestionnaire. Seul un retour `when(error)` synchrone permet le retour. Core appelle la `report(error, context)` optionnelle une fois et formate `message(context)` même si le rapport échoue. Laissez les erreurs d'autorisation se propager. Évitez d'envoyer des détails d'exception au modèle.

Pour les cartes et les boutons, retournez [données typées](structured.md) et rendez-le dans l'application. Sélectionnez les champs publics et autorisez les liens sur le serveur avant de les envoyer au client.

## Partager les lectures sans la réponse du chat

Enveloppez une lecture portable en `formatReply` pour du texte déterministe ou `draftReply` pour un modèle révisé. Utilisez `guardReads` de `@agent-inside/core/tools` pour valider un champ partagé sur chaque chemin. Le gardien reçoit le contexte authentifié. L'opération ne reçoit que ses propres arguments. Passez le catalogue résultant à MCP. Utilisez `formatReply` de `@agent-inside/core` pour rendre son résultat en chat.

```ts
const shared = guardReads({
  fields: { shop: z.string() },
  check: ({ shop }, context: Shop) => shop === context.name ? undefined : 'Select this shop first.',
}, { stock });

const chat = {
  stock: formatReply(shared.stock, result =>
    screenReply(typeof result === 'string' ? result : String(result.quantity))),
};
```

Utilisez `screenReply` de `@agent-inside/core/structured` pour un message avec des champs vides et aucune action proposée. Utilisez `stepSchema` avec un schéma `screenStep` pour hériter de la limite de longueur du message. Déclarez les permissions dans `createToolCatalog` et autorisez l'accès courant sur chaque requête. Clavardez le routage (direct par défaut, avec `reference` ou `model` surpasse) et la découverte de contrôle `enabled` dans le chat seulement. Retournez `context: null` pour exclure par défaut les opérations de scoped et déposez la mémoire de point de contrôle. Le dialogue fourni reste visible.

## Requêtes personnalisées

L'entrée `@agent-inside/core/context/schema` fournit `readTurn` pour un index d'observation et `choiceSelections(fields, { groups, items })` pour des positions limitées à une seule base. Résolvez-les par rapport aux offres autorisées originales avec `resolveChoices`. Utilisez `nextCalendarDay` de `@agent-inside/core/tools` pour une augmentation de jour civil. L'application détermine les jours d'ouverture.

Utilisez `createAgent({ model, tools })` à partir de l'entrée racine pour le texte et les threads gérés. Pour une application avec sa propre transcription autorisée, passez `request: { schema, prepare, transcript }` à `createAgent`. Core utilise `screenReply` par défaut. Suppliez `reply` lorsque votre réponse nécessite des champs supplémentaires. Ce mode utilise un fournisseur structuré. Il accepte un objet de requête typé, et l'hôte possède l'autorisation et l'historique. Ne fournissez pas `auth`, stockage de thread de serveur ou exécution durable dans ce mode.

```ts
const turn = await agent.run({ message: 'How much stock is left?' });
if (turn instanceof Response) return turn;
if (turn.finishReason === 'completed') console.log(turn.output);
return turn.toResponse();
```

Pour la livraison JSON ou SSE, utilisez `agent.handle(request)`. Les deux chemins valident la même entrée et utilisent les mêmes outils autorisés, budget et réponse revue. Une demande sans contrôle n'a pas besoin de configuration d'interface utilisateur.

## Contrôles facultatifs

Le second argument de `reply` contient des propositions validées et des choix de clarification. Préservez ces champs si votre application les rend. Le callback formate également le texte simple retourné par une lecture, où le second argument est absent.

```ts
reply: (message, details) => ({ message, fields: [], action: null, ...details }),
```

Indiquez les contrôles visibles avec des identifiants entiers positifs ou nuls et uniques, un `kind` (`input`, `open`, `press` ou `manual`) et des libellés que le modèle peut recevoir. Vous ajoutez ainsi des outils de réponse, de clarification et de signalement des blocages, ainsi que `choose_control` et `fill_form` le cas échéant. Le modèle peut proposer une action ou modifier plusieurs champs distincts. L’interface confirme les propositions et vérifie les droits à l’envoi. Le schéma `screenStep()` de `@agent-inside/core/context/schema` décrit le format de réponse.

`configure` peut renvoyer une réponse HTTP précoce. N'inscrivez que les options sélectionnées par le serveur et les outils autorisés dans le plan. Le gestionnaire accepte les mêmes options de livraison `stream`, `defer` et `errorStatus` que `assistant.handle`.

## Réponses structurées dans l’application du restaurant

Utilisez [l'exemple structuré](../../examples/typescript/structured.ts) avec Zod 4 et un transport direct. L'entrée structurée ne charge pas AI SDK et n'a pas besoin de reliure des Workers.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';

const lookup = tool({
  kind: ToolKind.Read,
  description: 'Look up stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }) => ({ sku, count: await readStock(sku) }),
});

const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: { lookup },
  instructions: 'Check inventory using the requested SKU and report the exact count.',
});
const { reply, usage } = await assistant.run('How many bottles of R12 are left?');
```

La lecture fournit des preuves pour la réponse structurée. Conservez le formatage spécifique à l'application dans l'hôte lorsque l'AC a besoin d'une représentation déterministe.

L'application restaurant ajoute des politiques pour son flux de travail du personnel.

- **Lectures directes.** Définissez `directReads: { tools: authorizedReads }` pour les recherches sans effet de bord. Le moteur déduit des noms et descriptions une seule question `read` et la regroupe avec l’évaluation de la difficulté. Un choix sûr (seuil de 0,8 par défaut) prime sur les routes explicites. En cas de rejet à la vérification, le modèle suivant doit choisir parmi les lectures. En cas de doute, les routes explicites puis les outils par défaut prennent le relais. Réservez `other` au repli et omettez `required` à la racine avec cette option.
- **Sélection.** `classification.questions` accompagne l’évaluation de la difficulté. Définissez `classification.minimumConfidence` par question (par exemple `{ read: 0.8 }`) pour ignorer une confiance faible ou absente. La première route correspondant à toutes les entrées de `when` fournit les outils, dont éventuellement un obligatoire. Elle peut remplacer les consignes initiales, les consignes de nouvelle tentative et les données. En cas de décision absente ou inconnue, les outils par défaut s’appliquent. Chaque ensemble doit se limiter aux outils autorisés. L’API `prepare` reste disponible pour les requêtes personnalisées.
- **Dialogue.** `renderDialogue` de projets `/context` emballés se transforme en messages et conserve les indices originaux pour la preuve. Fournir le dialogue complet incluant la question actuelle, ou l'omettre pour une seule question. Jev reçoit jusqu'à six messages projetés précédents dans `state.dialogue`. Utilisez `classification.context.dialogue` pour annuler cette projection.
- **Progress.** `onProgress` rapporte l'interprétation et la rédaction. Les réponses intégrées et les outils marqués `presentation: true` indiquent l'étape de la réponse sur la sélection. Seule la branche active contribue au progrès.
- **Budget.** En option `budget.reserve(estimatedTokens)` fonctionne avant tout appel de modèle. L'estimation utilise la route initiale la plus grande et `budget.maxOutputTokens`. Retour `{ reply }` à décliner ou `{ settle }` à admettre. L'exécution appelle `settle(usage)` une fois sur succès, annulation ou erreur. L'hôte décide de la réponse compte, quota, stockage et déni.

Le [client](context.md#encrypted-history-with-cursor-pagination) déchiffre les messages autorisés indépendamment du défilement. Il peut charger jusqu'à deux pages supplémentaires par question lors du rattrapage. Un préfixe manquant bloque de nouveaux points de contrôle jusqu'à ce qu'ils soient restaurés. La projection de l'application restaurant utilise du texte modèle-safe, garde les preuves de commande séparément et saute la mémoire générale lorsqu'un événement est sélectionné.

## Utiliser un transport HTTP personnalisé

Pour le XHR ou tout autre transport qui possède une authentification, passez votre schéma de charge utile d'application à `createReplyDecoder({ replySchema, onProgress })` de `@agent-inside/core/client`. Utilisez `isEventStream(contentType)` pour choisir le chemin de décodage et `AgentClientError.fromResponse(status, body)` pour les défaillances HTTP. Utilisez `await decoder.finish(jsonText)` pour JSON. Pour l'appel SSE `decoder.cumulative(textSoFar)` sur progress et `await decoder.finish()` à EOF. Le client attend la validation standard Schema, y compris les transformations asynchrones. Les schémas clients n'ont pas besoin de convertisseur JSON Schema. Lisez votre résultat validé de `data` et l'utilisation validée séparément, budget et checkpoint de `meta`. Un magasin de quotas transactionnel peut importer `mergeOutcomes` et le type `Outcomes` de `@agent-inside/core/structured`.

## Fonder la réponse sur l’enregistrement sélectionné

Une application peut nécessiter une lecture avant la première décision de modèle. À l'intérieur de `prepare(input)`, autoriser l'utilisateur et retourner la sélection avec le contexte de service privé.

```ts
return {
  message: input.message,
  context: { invoices },
  selection: {
    kind: 'invoice',
    async load({ invoices }) {
      const row = await invoices.findVisible(input.id);
      return row && { invoice: { dueDate: row.dueDate, total: row.total } };
    },
  },
};
```

Core charge l'enregistrement une fois par plan. Un contexte manquant ou un résultat non défini arrête la requête avec HTTP 403. Une sélection chargée maintient le dialogue autorisé et perd une mémoire plus large par défaut. Le classificateur reçoit le type public comme `selectedRecord`. L'entrée du modèle reçoit les champs retournés par `load`. Ne retournez jamais une ligne de base de données brute ni n'utilisez le type de sélection comme décision d'autorisation.

Pour les lectures facultatives, mettez des conseils publics dans `lookup.facts` sur la politique d'outil primaire. Core les fusionne avec des faits de demande uniquement pour les outils éligibles.

### Migrer le suivi de progression et les lectures directes

Supprimez `routing: 'direct'` de l'écran ordinaire lit. Ils participent déjà à la sélection directe lorsqu'elle est activée et autorisée. Gardez la priorité `reference` ou `model` là où elle limite la sélection.

Enlever `answerTools` des plans de réponse. Les réponses intégrées, les présentations et les ébauches de preuves indiquent automatiquement les progrès de la réponse. Un nom personnalisé à lui seul ne signale plus de réponse. Pour le texte d'état personnalisé, utilisez le callback de progression de l'outil.
