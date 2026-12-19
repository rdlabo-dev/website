---
title: "Définir des outils de même portée"
sourceRevision: 97206de0bb03a1c679e7dc5c11fb6528b6378b8332c8fc072a41dd7c2baec7fd
---

## Rechercher des tables disponibles

Pour cette requête, utilisez l’établissement auquel le client a accès. Le modèle indique le nombre de personnes. L’application choisit le restaurant à interroger. Définissez les arguments avec `inputSchema` et le résultat public avec `outputSchema`. Ici, l’appelant indique un nombre de personnes strictement positif et reçoit une liste d’horaires.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  kind: ToolKind.Read,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});
```

Passez `tools: { tables }` à `createAgent` ou [proposez la même recherche via MCP](mcp.md). Sur un serveur partagé, déterminez l’établissement à partir de l’identité authentifiée à chaque requête. Renvoyez uniquement les horaires que l’appelant est autorisé à consulter.

Si la fonction ne prend aucun argument, omettez `inputSchema`. Core fournit un schéma d'objet vide et rejette les arguments supplémentaires avant d'appeler la fonction. Cette recherche n'a pas besoin de bibliothèque de schéma.

```ts
import { ToolKind, tool } from '@agent-inside/core';

const listGroups = tool({
  kind: ToolKind.Read,
  description: 'List accessible groups.',
  execute: () => getGroups(),
});
```

## Proposer un outil uniquement lorsqu’il est disponible

Créez les outils une seule fois. Pour chaque requête, chargez une fois les droits actuels du membre et l’établissement, puis passez-les dans le contexte fourni par l’hôte.

```ts
import { ToolKind, tool, type Tools } from '@agent-inside/core';
import { z } from 'zod';

type Context = { canViewTables: boolean; venue: Venue };

const tools = {
  tables: tool({
    kind: ToolKind.Read,
    description: 'Find tables tonight',
    inputSchema: z.object({ guests: z.int().min(1) }),
    outputSchema: z.array(z.string()),
    enabled: ({ canViewTables }) => canViewTables,
    execute: ({ guests }, { context }) => context.venue.findTables(guests),
  }),
} satisfies Tools<Context>;
```

Utilisez le type `Venue` de votre application. Transmettez `tools` aux deux constructeurs. Pour un accès manuel, utilisez `agent.run(message, { context })` et `mcp.handle(request, { context })`. Avec l'authentification, fournissez le contexte via la politique d'accès existante.

Pour MCP, définissez explicitement `enabled`. Utilisez `true` pour tous les membres authentifiés. Pour les outils publics ordinaires, l'omission signifie activé. Un prédicat synchrone peut s'exécuter plus d'une fois. Gardez-le exempt d'E/S et d'effets secondaires. Les outils désactivés sont masqués du modèle et de la liste MCP, et les appels directs sont bloqués. Conservez les vérifications d'autorisation et de cible dans votre service. La disponibilité ne peut que restreindre l'accès.

L’ensemble des outils disponibles détermine le partitionnement de l’historique des conversations. Après un changement de droits, masquez l’ancienne transcription et démarrez un nouveau fil. Si les mêmes outils exposent d’autres enregistrements, modifiez aussi la [portée](http.md#per-user-tool-permissions).

Passez le même contexte privé `context` à chaque appel de `run` ou de `handle`. Limitez l’historique au même utilisateur autorisé. La disponibilité est vérifiée avant la classification et la génération.

## Demander ce qui changerait

Un client demande « Combien pour quatre ? » Le service de réservation annonce 19 500 yens pour quatre, soit 8 000 yens de plus que les 11 500 yens pour deux. Sur le serveur, fournissez votre `BookingService` existant comme `context.booking` pour la réservation sélectionnée par le client. Sa méthode `quote` lit la réservation actuelle et calcule le nouveau total sans rien économiser.

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService; canChange: boolean }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  enabled: (context: BookingContext['context']) => context.canChange,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  async preview({ guests }, { context }: BookingContext) {
    const { revision, date, current, totalJPY } = await context.booking.quote(guests);
    return {
      revision, summary: `Change the booking for ${date}?`,
      changes: {
        guests: { before: current.guests, after: guests },
        totalJPY: { before: current.totalJPY, after: totalJPY },
      },
    };
  },
  execute({ guests }, { context, expectedVersion, idempotencyKey }) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing approval data');
    return context.booking.change(guests, { expectedVersion, idempotencyKey });
  },
  toModelOutput: receipt => ({ guests: receipt.guests, totalJPY: receipt.totalJPY }),
});

const bookingTools = { update: updateBooking };
```

Passez `bookingTools` dans `tools` et fournissez le [contexte](http.md#per-user-tool-permissions) à chaque tour. Pour « Passez à trois personnes », [suspendez l’exécution pour confirmation](confirmation.md) et affichez les modifications renvoyées. Liez la révision à la réservation et au prix proposé. Après approbation, `booking.change` doit revérifier les droits, contrôler la révision et appliquer la modification une seule fois par clé d’idempotence, dans la même transaction. Le service renvoie le nombre de convives confirmé et le total en yens. La projection ne conserve que ces deux champs du reçu pour la validation de sortie.

Avec uniquement `preview`, l'agent de chat propose une lecture sous le même contrôle `enabled` et nécessite l'approbation du changement. Un devis ne crée aucune approbation en attente. Une demande de changement explicite obtient un nouveau devis.

N’omettez `approval` que si tous les champs affichés peuvent être divulgués au modèle et à l’appelant. Gardez `approval: 'required'` pour réserver l’aperçu à la confirmation. Toute politique d’approbation explicite désactive la publication automatique. MCP et `bindTools` n’exposent que les entrées enregistrées.

Pour un devis séparé, enregistrez une lecture avec son propre contrôle d'accès et partagez la logique de tarification avec l'action. Cela permet également aux clients MCP de demander un devis. Voir [accès au projet](../../examples/typescript/access.mjs). Chat préfixe le nom de l'action par `preview_` et conserve les 64 premiers caractères. Choisissez des noms distincts dans cette limite.

Lorsque les deux opérations sont disponibles, le framework explique qu’une demande explicite de modification peut déclencher directement l’action sans aperçu préalable. Il indique si une confirmation est requise lorsque cette information est connue. Si seule la lecture est disponible, rien n’incite à appeler une action masquée. Aucun réglage du prompt n’est nécessaire. Ces descriptions orientent la sélection sans pouvoir établir l’intention de l’utilisateur.

La lecture utilise la validation des entrées et la prévisualisation de l'action. Elle ne renvoie que le résumé, les modifications et les avertissements. Elle ne consomme jamais une approbation ni n'appelle `execute`. Considérez ces champs d'affichage comme publics pour chaque destinataire. Fournissez des services en lecture seule à la prévisualisation. Un rappel est du code d'application et la bibliothèque ne peut pas l'empêcher d'envoyer un e-mail ou de facturer une carte.

Utilisez `summary` pour la cible. Placez dans `changes` les faits susceptibles d’influencer la décision. Chaque entrée contient `before`, `after` ou les deux. Une valeur imbriquée permet de regrouper un horaire, son fuseau horaire et les frais. Utilisez `warnings` pour les incertitudes, par exemple une livraison non garantie. Omettez les valeurs inconnues au lieu de les assimiler à zéro. Précisez tous les effets dont le client doit avoir connaissance avant de confirmer.

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

Comparez les limites de dépenses avec le total de ¥19 500 dans l'hôte, même si le modèle indique un nombre différent.

## Lectures intégrées

Pour utiliser les données propres à la requête en cours, activez explicitement cette option.

```ts
import { currentSelection, previousRead } from '@agent-inside/core/tools';

type Context = { shop: string | null; counts: ReadonlyMap<number, { total: number }> };
const tools = {
  selectedShop: currentSelection((ctx: Context) => ctx.shop),
  explainCount: previousRead({
    description: 'Explain a count from a past reply.',
    history: (ctx: Context) => ctx.counts,
    project: row => row ? String(row.total) : 'Count unavailable.',
  }),
};
```

Fournissez uniquement les observations autorisées pour cette demande. Un index `readTurn` inconnu ou une valeur nulle explicite passe `undefined` vers `project`. L'omission du champ échoue à la validation. Aucun autre tour n'est substitué. Conservez l'historique privé dans le chat. Utilisez `enabled` pour limiter une recherche à l'utilisateur actuel.

## Outils portables

Définissez les opérations partagées avec `tool` de `@agent-inside/core`. Importez `bindTools` depuis `@agent-inside/core/tools` uniquement si un adaptateur doit les appeler directement. Ce module utilitaire charge Zod. Utilisez la même table d’outils avec `createAgent`. La clé de chaque entrée détermine le nom de l’outil. Les deux chemins utilisent le même schéma et les mêmes contrôles de confirmation.

```ts
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { bindTools } from '@agent-inside/core/tools';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const inventory = tool({
  kind: ToolKind.Read,
  description: 'Look up current stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});

export const tools = { inventory };
export const operations = bindTools(tools);
```

Avec [Agent Inside Auth](../../sdk/typescript/auth/README.md), définissez `enabled` sur chaque outil. Les adaptateurs de bas niveau filtrent avec `operation.enabled(context)` et passent le même `context` fiable à `operation.execute`. L’opération vérifie à nouveau les droits avant la validation, l’approbation ou l’exécution.

Passez `tools` directement à `createAgent({ model, tools })` ou à `createMcpServer({ name, version, tools })`. Dans une table partagée, évitez les noms réservés par l’agent, à savoir `ask_user`, `answer_question` et `explain_blocker`. Ces noms ne sont pas réservés dans les tables utilisées exclusivement par MCP.

Utilisez `ToolContext<Services>` pour déclarer les dépendances de chaque gestionnaire. Pour une table contenant des gestionnaires d'inventaire et de tarification, TypeScript nécessite les deux services dans le contexte d'exécution. Les deux chemins décrivent l'entrée avant que Zod ne la transforme et la valide une fois par invocation. Les schémas de modèle stricts peuvent exiger des valeurs explicites où les clients MCP peuvent s'appuyer sur les valeurs par défaut.

Pour les appels de modèles, une simple `z.object()` rejette les champs non déclarés avant que Zod puisse les enlever, y compris les champs sur les objets imbriqués et les éléments de tableau. Utilisez `z.discriminatedUnion()` avec une balise littérale ou enum pour les variantes d'objets qui se chevauchent. Dans un `z.union()`, un validateur peut forcer ou remplacer même une valeur littérale. Un appel est rejeté si une branche candidate peut jeter un champ fourni. Pour les unions sans discriminant, le résultat de l’analyse doit aussi conserver les champs fournis. Une valeur de repli ne peut donc pas transformer `[{ booking: "K8" }]` en `["current"]`. Renommez les champs dans le gestionnaire. Si un lot est rejeté avant validation et qu’une union sans discriminant contient un objet ou un tableau dont les champs sont invérifiables, l’agent demande des précisions. Utilisez `z.looseObject()` ou `.catchall()` pour des objets ouverts intentionnellement.

Si une action ou une proposition comporte un champ non déclaré, l’agent peut demander des précisions. Il ne peut pas réessayer en supprimant ce champ tant que l’utilisateur n’a pas fourni de nouvelle entrée. Une recherche ou la valeur erronée d’un champ déclaré peut encore être corrigée pendant le tour.

Les auteurs de l'adaptateur peuvent plutôt utiliser `operations` pour accéder au nom de chaque opération, `kind`, description, JSON Schema dans `parameters`, et `execute(args, { context, abortSignal })`. Les arguments non valides renvoient `undefined` sans invoquer le gestionnaire. Passez une option `onInvalidArguments(fields)` dans les options d'exécution pour distinguer ce cas d'un gestionnaire qui retourne `undefined`. Le callback ne reçoit que les noms de champ déclarés de haut niveau et peut recevoir un tableau vide pour une erreur de niveau objet. Les actions font respecter l'approbation et la [même politique de sortie](conversations.md#actions-and-existing-tools). Les adaptateurs doivent authentifier les appelants et sélectionner eux-mêmes les outils autorisés. Pour Streamable HTTP, passez la même table à [createMcpServer](../../sdk/typescript/mcp/README.md). L'adaptateur MCP laisse l'exécution du modèle et la comptabilité au client externe.

Utilisez `tool` de `@agent-inside/core` pour définir chaque opération locale. L’adaptateur AI SDK gère les appels au modèle et la conversion des schémas. Core valide les arguments proposés et conserve l’exécution dans l’hôte. Choisissez une [action](conversations.md#actions-and-existing-tools) pour les écritures.

Les outils hébergés par le fournisseur comme la recherche Web peuvent fonctionner à distance. Envoyez seulement les capacités du fournisseur que l'appelant peut utiliser. L'enregistrement rejette les outils du fournisseur avec une exigence d'approbation SDK parce que l'application ne peut pas faire appliquer cette vérification avant l'exécution à distance.

La fonction `tool` du module racine accepte les validateurs Standard Schema qui exposent également un schéma JSON d’entrée. Elle fonctionne sans Zod ni AI SDK. L’export `pageCursor` de `@agent-inside/core/tools` reste un schéma Zod utilisable dans les objets Zod.

## Dates dans les outils portables

Utilisez `z.iso.date()` pour une date de réservation. Le chat et le MCP transmettent la même valeur ISO, comme `2026-12-20`. Affichez cette valeur dans la vue d'aperçu afin que la personne approuvant la modification voie exactement quel jour sera mis à jour.

Pour les dates relatives, fournissez la date d’activité de l’établissement sélectionné à partir de l’état de confiance de l’application. Par exemple, un restaurant qui poursuit le service du samedi après minuit peut utiliser le contexte suivant.

```ts
await agent.run('How many bookings tomorrow?', {
  instructions: 'Business date: 2026-12-19 (Saturday). Weeks start Monday.',
});
```

Si la date d’activité ou la référence est incertaine, demandez la précision manquante avant de rechercher les réservations. Un schéma vérifie le format de la date. L’application doit toujours vérifier les disponibilités et appliquer les autres règles métier.

### Vérifier l’origine des valeurs fournies par l’utilisateur

Décrivez chaque champ et quand le laisser vide dans le schéma de l'outil. Par exemple, différenciez le stock réel d'une cible ou d'un changement proposé. L'examen de l'opération vérifie les valeurs proposées par rapport à la conversation avant l'exécution. Pour les entrées sensibles, demandez aussi l'extrait source. Validez que cela se produit dans la demande et vérifiez les contraintes d'enregistrement, d'unité et d'entreprise de l'outil.

## Partager les outils entre requêtes

Réutilisez la même table `tools` pour le chat et MCP. Déterminez les services et les droits à partir de la requête actuelle. Liez l’historique partagé à une portée de propriétaire calculée par le serveur. Modifiez la révision d’adhésion lorsque les droits changent.

```ts
const agent = createAgent({ model, tools });
await agent.run(message, {
  context: services,
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

Pour un appel direct, importez `bindTools` depuis `@agent-inside/core/tools`.

```ts
const [lookup] = bindTools({ stock });
const result = await lookup.execute({ sku: 'red' }, { context: services });
```

Vérifiez les droits sur chaque enregistrement dans le service. Une lecture paginée revérifie les droits à chaque page. Pour les modifications, consultez [Approbation et reprise](confirmation.md).

### Utiliser un modèle AI SDK et une table de messages existants

Utilisez `aiSdkDecisions(model)` de `@agent-inside/core/ai-sdk` lorsque le fournisseur prend en charge la sortie structurée. La classification et la revue appellent ce modèle et contribuent à l'utilisation du tour.

Pour une application qui possède déjà sa transcription de chat, chargez les lignes autorisées dans l'ordre chronologique. Créez un adaptateur par requête. Chaque ligne a un identifiant de chaîne unique, un rôle utilisateur ou assistant, et du contenu texte.

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools }).threads({ conversations: history.conversations })
const turn = await agent.run(message, { threadId: history.threadId, scope: [session.tenantId, session.userId] })
if (turn.finishReason === 'completed') {
  await appendPair(message, turn.text, history.checkpoint())
}
```

L’identifiant de fil temporaire appartient à cette requête. Sauvegardez la nouvelle paire de messages et tout nouveau point de contrôle atomiquement contre la version que vous lisez. Gardez le point de contrôle précédent lorsque aucun remplacement n'est retourné. Le point de contrôle fait référence à un ID de ligne assistant. Chargez des paires complètes incluant cette ligne. Utilisez un ThreadStore durable pour interrompre ou récupérer.

### Lire un document long

Utilisez `textPage(source, offset)` de `@agent-inside/core/context` dans un outil de lecture. Acceptez un décalage entier optionnel commençant à zéro. Dites au modèle de passer le `nextOffset` retourné inchangé pour la page suivante, en conservant la même version de document et les mêmes filtres. Un curseur nul marque la fin. Revérifiez l'accès à chaque lecture. Le budget par défaut de 8 KiB inclut JSON s'échappant et le curseur. Utilisez le troisième argument pour laisser de la place à d'autres preuves. Une page est un extrait et ne peut pas établir les totaux pour l'ensemble de la source.

Lorsque le routage sélectionne une lecture sur le chemin AI SDK, un `nextCursor` non vide ou un entier positif `nextOffset` conserve cette lecture disponible pour un autre appel. Le modèle peut répondre à partir de la page actuelle. Chaque appel supplémentaire nécessite toujours un examen et compte vers les limites de tour.

Pour modifier les listes, utilisez `pageToolResult(await search(filters), cursor)` de `@agent-inside/core/tools`. Autorisez et procédez à **chaque appel**. Les résultats JSON sont de petite taille. Les plus grands renvoient un extrait JSON dans `text` et un `nextCursor` opaque. Dites au modèle de garder les filtres fixes, jetez les extraits antérieurs lorsque `restarted` est vrai et arrêtez-vous à un curseur nul. Utilisez une commande déterministe. Le curseur détecte les changements de contenu et n'accorde aucun accès.

Nommez l’entrée `cursor` pour gérer automatiquement les redémarrages. Au cours d’une même exécution, un redémarrage remplace les pages antérieures du même outil avec les mêmes filtres, aussi bien dans les entrées du modèle que dans les éléments de preuve conservés dans la conversation. Le journal d’exécution conserve chaque lecture. Cinq étapes permettent quatre demandes de page et une réponse si aucune nouvelle tentative n’est nécessaire. Le nombre d’outils visibles ne change pas cette limite. Pour des comparaisons plus volumineuses, faites renvoyer à l’outil une projection ou un agrégat compact. Si une page manque, on ne peut pas établir un total complet.

Pour une lecture qui renvoie un grand volume de JSON, ajoutez `paginate: true` à sa définition. Les outils de chat et MCP acceptent alors un paramètre facultatif `cursor` et renvoient les mêmes pages qu’une liaison directe. Désactivez cette option pour les curseurs natifs. Pour une lecture personnalisée, utilisez `pageCursor` de `@agent-inside/core/tools` comme schéma du champ `cursor`. La pagination automatique accepte les schémas d’objets fermés ou qui suppriment les champs inconnus, avec des contrôles par champ. Pour les validations portant sur l’objet entier, les objets ouverts ou les curseurs personnalisés, utilisez explicitement `pageToolResult` pour empêcher les champs de transport de satisfaire une règle métier.

### Identité des actions et notifications

Gardez les entrées d'action approuvées JSON après transformation du schéma. Utilisez des tableaux pour les collections et les chaînes ISO pour les dates. L'ordre des clés d'objet peut varier entre l'approbation et l’exécution. L'ordre des rayons est significatif. Un reçu est à usage unique. L'option `onActionStart` sur une opération liée est une notification du meilleur effort.

## Valider le résultat public

Définissez `outputSchema` sur une lecture portable pour valider ou transformer son résultat avant pagination, ajout à l’historique ou transmission au chat et à MCP. Tout validateur Standard Schema convient, même asynchrone. Si la validation échoue, le résultat n’est pas transmis.

```ts
const stock = tool({
  kind: ToolKind.Read,
  description: 'Check warehouse stock',
  inputSchema: z.object({ sku: z.string() }),
  execute: ({ sku }) => inventory.find(sku),
  outputSchema: z.object({ quantity: z.number().int() }),
});
```

Pour les actions, `outputSchema` valide uniquement les champs explicitement sélectionnés par `toModelOutput`. Si la projection ou la validation échoue après l'écriture, les appels standalone et MCP ne reçoivent que `{ status: 'completed' }`. Pour le chat, utilisez un [Réponse](conversations.md#actions-and-existing-tools). Les propositions ne peuvent pas avoir de schéma de sortie.

## Limiter un écran au magasin actuel

Un serveur de restaurant peut consulter le stock et un responsable peut aussi réserver des bouteilles. Partagez une table d’outils entre le chat et MCP. Utilisez `enabled` pour vérifier les droits actuels du membre dans la boutique. [Vous migrez des outils existants ?](tool-migration.md)

Définissez l’opération une seule fois. Pour les écritures, consultez [Approbation et reprise](confirmation.md).

Attribuez à l’outil un `title` facultatif destiné aux utilisateurs. Utilisez `event.title ?? event.name` pour `tool.started` et `tool.completed`. Si `interrupt.title` est présent, affichez-le au-dessus du résumé d’approbation, des modifications et des avertissements. Continuez à utiliser la clé de la table pour les appels. Les clients MCP reçoivent le même titre dans `tools/list`.

Passez les services de confiance dans `context` à chaque exécution. Un écran peut utiliser des lectures portables s’il lui faut un schéma de requête personnalisé, une réponse typée ou des autorisations propres à la requête. Après authentification, le serveur fournit une boutique de confiance.

```ts
import { createAgent } from '@agent-inside/core';
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

type Shop = { name: string; canReadInventory: boolean; count(item: string): Promise<number> };
const stock = tool({
  enabled: (context: Shop) => context.canReadInventory,
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

// Resolve access from the trusted request context on every turn.
type CurrentAccess = () => Promise<{ shop: Shop } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  const agent = createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock },
  });
  return async (request: Request) => {
    const access = await currentAccess();
    if (!access) return new Response('Forbidden', { status: 403 });
    return agent.handle(request, { context: access.shop });
  };
}
```

Le service de la boutique authentifiée assure la recherche. N’enregistrez cette recherche que si la boutique actuelle est bien la cible prévue. Si la requête peut désigner une autre boutique, vérifiez la cible avec le mécanisme existant de l’application avant de renvoyer le stock.

L’écran utilise le résultat validé `{ stock: 12 }` pour étayer une réponse évaluée. Le même outil renvoie directement l’enregistrement via MCP. Passez un contexte à jour à `handle` à chaque tour. Voir les [requêtes personnalisées](screen.md#custom-requests).

### Vérifier les lectures associées

Une liste de groupes peut renvoyer un `groupId` qu'une recherche de magasin accepte. Décrivez ce que les outils font et déclarent leurs entrées et sorties publiques. Par exemple, l'examinateur peut voir ces signatures pour les lectures proposées dans une étape.

```text
listGroups() -> { groupId, name }[]
listStores(groupId) -> { storeId, name }[]
getStock(storeId) -> number
listTags() -> string[]
```

Les agents directs et AI SDK dérivent ce contexte lorsque plusieurs lectures sont disponibles et au moins une déclare un schéma de sortie publique. Le résumé montre les noms de champs, les types primitifs et les tableaux. Il omet les valeurs d'enregistrement. Un catalogue en lecture seule répondant à ces conditions laisse le premier choix à la génération, de sorte que le modèle peut commencer par une condition préalable.

L'examinateur ne reçoit le résumé que lorsqu'il se situe dans les 4 096 unités de code UTF-16, en comptant chaque signature codée JSON plus un séparateur. L'omission d'un gros résumé ne change ni le premier choix ni la limite d'étape.

Si aucune source autorisée ne peut établir un fait, l'agent peut expliquer cette limitation. Les refus répétés de recherche de la même lecture et les arguments conduisent à une explication révisée. Une recherche requise avec une génération de réserves gauche cette étape pour l'explication.
