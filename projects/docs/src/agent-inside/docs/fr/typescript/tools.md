---
title: "Définir des outils de même portée"
sourceRevision: 4892036d0fdfeaa8c992d11a83de69583ac794308caf450fd9b9328c6473f843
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

Construisez les outils une fois. Chargez l'abonnement actuel et le lieu une fois par demande et passez-les dans le contexte hôte.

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

Utilisez le type `Venue` de votre application. Passez `tools` aux deux constructeurs. Pour l'accès manuel, utilisez `agent.run(message, { context })` et `mcp.handle(request, { context, allowedTools: ['tables'] })`. Avec l'authentification, fournissez le contexte à travers la politique d'accès existante.

Omit `enabled` pour le comportement habituel ou utilise `false` pour désactiver un outil. Un prédicat synchrone peut fonctionner plus d'une fois. Gardez-le libre des E/S et des effets secondaires. Les outils désactivés sont cachés dans la liste des modèles et MCP, et les appels directs sont bloqués. Gardez l'autorisation et les vérifications de cible dans votre service. La disponibilité ne peut que restreindre l'accès.

Avec [autorisation manuelle](http.md#per-user-tool-permissions), changer seul `enabled` laisse les résultats de l'outil précédent dans la conversation. Lorsque l'accès change, mettre à jour `allowedTools`, masquer l'ancienne transcription et démarrer un nouveau thread. Si les mêmes outils exposent des enregistrements différents, modifier la version de permission dans `scope` aussi.

Pour un [écran personnalisé](screen.md), passez le même contexte d'hôte à `prepare`. Pour un plan de réponse, fournissez le même `context` à chaque appel à `run` ou `handle`. Étendue de l'historique au même utilisateur autorisé. La disponibilité est vérifiée avant la classification et la génération.

## Demander ce qui changerait

Un client demande « Combien pour quatre ? » Le service de réservation annonce 19 500 yens pour quatre, soit 8 000 yens de plus que les 11 500 yens pour deux. Sur le serveur, fournissez votre `BookingService` existant comme `context.booking` pour la réservation sélectionnée par le client. Sa méthode `quote` lit la réservation actuelle et calcule le nouveau total sans rien économiser.

```ts
import { ToolKind, tool, createToolCatalog, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  approval: 'required',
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

const bookingTools = createToolCatalog({
  update: {
    tool: updateBooking,
    permissions: ['booking.change'],
    preview: { permissions: ['booking.view'] },
  },
});
```

Passez `bookingTools` comme `tools` avec votre [politique d'authentification](../../sdk/typescript/auth/README.md#in-app-conversations). Pour -Changez-le à trois, -[pause pour confirmation](confirmation.md) et affichez les modifications retournées. Reliez la révision au prix de réservation et le prix indiqué. Lors de l'approbation, `booking.change` doit revérifier l'accès, vérifier que la révision et appliquer le changement une fois par clé d'idempotence dans la même transaction. Le service retourne le nombre d'invités confirmé et le total en yen. Seuls les deux champs du reçu sont projetés pour validation de sortie.

Pour une entrée réutilisable, utilisez `satisfies ToolRegistration` de `@agent-inside/core` pour vérifier les deux autorisations tout en conservant le nom d'aperçu inféré. Les entrées en ligne n'ont pas besoin d'annotations.

Le callback sur l'action calcule les effets. La politique `preview` du catalogue publie une lecture nommée `preview_update`. Omettez la politique de garder un affichage d'approbation privé. Les collisions de nom échouent l'enregistrement. Dans un catalogue scoped, donnez à la lecture ses propres champs et vérifiez la cible dans le callback `authorize` partagé pour les deux noms. Voir [Accès au projet](../../examples/typescript/access.mjs).

Avec les deux opérations disponibles, le framework explique qu'un changement explicite peut aller directement à l'action et qu'un prévisualisation préalable est inutile. Il mentionne la confirmation requise quand elle est connue. Avec juste la lecture, il n'y a pas d'invitation à appeler une action cachée. Aucune configuration rapide n'est nécessaire. Ces descriptions guident la sélection. Elles ne peuvent établir l'intention de l'utilisateur.

Pour un nom personnalisé, une prévision autonome, ou une lecture passée à `catalog.read`, dérivez `quote: previewOf(updateBooking)` avant d'enregistrer les permissions. Importez `previewOf` de `@agent-inside/core/tools`. Les alias explicites ont des descriptions indépendantes.

La lecture exécute la même validation d'entrée, la même politique d'approbation et l'aperçu. Elle ne renvoie que le résumé, les modifications et les avertissements. Elle ne consomme jamais une approbation ou des appels exécutés, y compris lorsque l'approbation est facultative. Traitez ces champs d'affichage comme publics à chaque destinataire. Omettez la lecture partout où cela est dangereux.

Utilisez `summary` pour la cible. Mettez des faits qui affectent une décision dans `changes`. Chaque entrée a un `before`, un `after`, ou les deux. Une valeur imbriquée maintient un délai ainsi que son fuseau horaire et les frais. Utilisez `warnings` pour l'incertitude, comme la livraison qui ne peut pas être garantie. Omettre des valeurs inconnues au lieu de les traiter comme zéro. Inclure tous les effets secondaires que le client devrait connaître avant de confirmer.

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

Comparez les limites de dépenses avec le total de ¥19 500 dans l'hôte, même si le modèle indique un nombre différent.

## Lectures intégrées

Core résout automatiquement les dates relatives dans les champs `z.iso.date()` en utilisant le calendrier configuré. Aucun outil de date n'est nécessaire. Les jours de négociation et les fermetures dépendent des règles de fonctionnement de l'application.

Pour les données qui dépendent de la requête actuelle, optez explicitement.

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

Fournissez uniquement les observations autorisées pour cette requête. Un indice `readTurn` inconnu ou une valeur nulle explicite transmet `undefined` à `project`. L’absence du champ échoue à la validation. Aucun autre tour ne le remplace. Ces lectures ne déclarent pas de droits. Gardez l’historique privé dans le chat et utilisez `createToolCatalog` pour les outils qui exigent des droits déclarés.

## Outils portables

Définissez les opérations partagées avec `tool` depuis `@agent-inside/core`. Importez `bindTools` depuis `@agent-inside/core/tools` uniquement lorsqu'un adaptateur doit les invoquer directement. Ce point d'entrée de l'aide charge Zod. Utilisez la même carte d'outils avec `createAgent`. La clé de carte fournit le nom. Les deux utilisent le même schéma et des vérifications de confirmation.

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

Pour [Agent Inside Auth](../../sdk/typescript/auth/README.md), enregistrez tous les outils protégés avec `createToolCatalog` comme dans l'exemple d'écran ci-dessous. Tous les droits listés sont requis. Plusieurs outils peuvent les partager. Plain `tool()` rejette les déclarations de permission. Les adaptateurs `bindTools` bruts doivent filtrer en utilisant `operation.permits(permissions)` et passer le même `permissions` avec `context` à `operation.execute`. L'opération vérifie à nouveau avant validation, approbation ou exécution.

Passez directement `tools` à `createAgent({ model, tools })` ou `createMcpServer({ name, version, tools })`. Une carte partagée doit éviter les noms réservés de l'agent `other`, `ask_user`, `answer_question` et `explain_blocker`. Les cartes MCP seulement ne réservent pas ces noms.

Utilisez `ToolContext<Services>` pour déclarer les dépendances de chaque gestionnaire. Pour une carte avec des gestionnaires d'inventaire et de prix, TypeScript nécessite les deux services sur le contexte d'exécution et limite `allowedTools` aux clés de cette carte. Les deux chemins décrivent l'entrée avant Zod transforme et valide une fois par invocation.

Pour les appels de modèles, une simple `z.object()` rejette les champs non déclarés avant que Zod puisse les enlever, y compris les champs sur les objets imbriqués et les éléments de tableau. Utilisez `z.discriminatedUnion()` avec une balise littérale ou enum pour les variantes d'objets qui se chevauchent. Dans un `z.union()`, un validateur peut forcer ou remplacer même une valeur littérale. Un appel est rejeté si une branche candidate peut jeter un champ fourni. Pour les unions sans discriminant, le résultat de l’analyse doit aussi conserver les champs fournis. Une valeur de repli ne peut donc pas transformer `[{ booking: "K8" }]` en `["current"]`. Renommez les champs dans le gestionnaire. Si un lot est rejeté avant validation et qu’une union sans discriminant contient un objet ou un tableau dont les champs sont invérifiables, l’agent demande des précisions. Utilisez `z.looseObject()` ou `.catchall()` pour des objets ouverts intentionnellement.

Si une action ou une proposition comporte un champ non déclaré, l'agent peut demander des éclaircissements. Il ne peut pas réessayer l'opération en laissant ce champ jusqu'à ce que l'utilisateur fournisse une nouvelle entrée. Une recherche ou une valeur incorrecte pour un champ déclaré peut encore être corrigée dans le tour.

Les auteurs de l'adaptateur peuvent plutôt utiliser `operations` pour accéder au nom de chaque opération, `kind`, description, JSON Schema dans `parameters`, et `execute(args, { context, abortSignal })`. Les arguments non valides renvoient `undefined` sans invoquer le gestionnaire. Passez une option `onInvalidArguments(fields)` dans les options d'exécution pour distinguer ce cas d'un gestionnaire qui retourne `undefined`. Le callback ne reçoit que les noms de champ déclarés de haut niveau et peut recevoir un tableau vide pour une erreur de niveau objet. Les actions font respecter l'approbation et le [même politique de production](conversations.md#actions-and-existing-tools). Les adaptateurs doivent authentifier les appelants et sélectionner eux-mêmes les outils autorisés. Pour Streamable HTTP, passez la même carte à [createMcpServer](../../sdk/typescript/mcp/README.md). L'adaptateur MCP laisse l'exécution du modèle et la comptabilité au client externe.

Utilisez `tool` de `@agent-inside/core` pour définir chaque opération locale. L'adaptateur AI SDK gère les appels de modèles et la conversion de schéma. Core valide les arguments proposés et maintient l'exécution dans l'hôte. Choisissez un [Mesures à prendre](conversations.md#actions-and-existing-tools) pour écrire.

Les outils hébergés par le fournisseur comme la recherche Web peuvent fonctionner à distance. Envoyez seulement les capacités du fournisseur que l'appelant peut utiliser. L'enregistrement rejette les outils du fournisseur avec une exigence d'approbation SDK parce que l'application ne peut pas faire appliquer cette vérification avant l'exécution à distance.

La racine `tool` accepte les validateurs de schéma standard qui exposent également un schéma d'entrée JSON. Il fonctionne sans Zod ou AI SDK. L'exportation `pageCursor` de `@agent-inside/core/tools` reste un schéma Zod pour utilisation dans les objets Zod.

## Dates dans les outils portables

Configurez `timeZone: 'Asia/Tokyo'` sur l'agent ou le serveur MCP. Continuez à utiliser `z.iso.date()` dans l'outil. L'appelant peut envoyer une date ISO, `today`, `yesterday`, `tomorrow`, `month_start`, `month_end`, un jour tel que `{ dayOfMonth: 31, direction: 'next' }` ou une limite de période telle que `{ period: 'last_week', edge: 'from' }`. Les deux directions incluent aujourd'hui et sautent des mois sans ce jour. Les gestionnaires et les vérifications d'approbation reçoivent des dates ISO. Utilisez `z.iso.date().meta({ relative: false })` pour des dates littérales telles qu'un anniversaire. Le schéma original Zod en dehors de l'outil est inchangé. Les dates relatives fonctionnent dans les propriétés de l'objet, y compris les objets imbriqués, les tableaux, les champs optionnels et nuls, et les syndicats.

La valeur par défaut est UTC et les semaines commencent lundi. Pour un jour de trading différent, passez `calendar: { today, timeZone, weekStartsOn: 0 }` de l'état d'application fiable à l'invocation. Une confirmation sauvegardée conserve sa date d'origine. Les jours d'ouverture et les jours fériés appartiennent à l'entreprise.

### Vérifier l’origine des valeurs fournies par l’utilisateur

Décrivez chaque champ et quand le laisser vide dans le schéma de l'outil. Par exemple, différenciez le stock réel d'une cible ou d'un changement proposé. L'examen de l'opération vérifie les valeurs proposées par rapport à la conversation avant l'exécution. Pour les entrées sensibles, demandez aussi l'extrait source. Validez que cela se produit dans la demande et vérifiez les contraintes d'enregistrement, d'unité et d'entreprise de l'outil.

## Partager un catalogue entre requêtes

Si `inventory.read` accorde le même accès à chaque recherche de stock autorisée, utilisez une carte de permission comme dans le [exemple d'authentification](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp). Pour l'accès qui dépend de l'enregistrement cible, fournissez un deuxième argument à `createToolCatalog`. Ce formulaire lie les outils au propriétaire authentifié. Conservez les données et les services utilisateur dans le contexte de la demande. Le formulaire du propriétaire-scoped accepte les lectures et les actions.

```ts
import { ToolKind, createToolCatalog, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  permissions: readonly string[];
  canRead(sku: string): Promise<boolean>;
  count(sku: string): Promise<number>;
};
const stock = tool({
  kind: ToolKind.Read,
  description: 'Count stock by SKU',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.count(sku),
});
const entries = { stock: { tool: stock, permissions: ['inventory.read'] } } as const;
const catalog = createToolCatalog<typeof entries, Services>(entries, {
  visible: (rule, services) => rule.permissions.every(name => services.permissions.includes(name)),
  async authorize(rule, input, services) {
    if (typeof input.sku !== 'string' || !(await services.canRead(input.sku))) {
      throw new Error('Access denied');
    }
  },
});
```

Utilisez `createMcpServer({ name, version, catalog })` pour un espace de travail. Pour le chat dans l'application, créez l'agent une fois avec `tools: catalog.tools`. Reliez la conversation à un propriétaire dérivé du serveur et à une génération d'adhésion unique sur chaque requête.

```ts
await agent.run(message, {
  ...catalog.access(services, approve),
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

Les agents de catalogue ont besoin d'une portée, y compris sur `startThread` et `resumeThread`. Démarrer un nouveau thread après un changement d'adhésion.

L'omission du rappel d'approbation par demande fait le catalogue en lecture seule. Une autorisation de catalogue est une étiquette de politique d'application. L'hôte authentifie l'appelant et décide quels dossiers d'affaires ils peuvent accéder.

Si votre chat sélectionne déjà une lecture, passez sa définition enregistrée à `await catalog.read(stock, { sku: 'red' }, services)`. Ceci vérifie le schéma, la visibilité et les permissions en direct dans la même portée que MCP. Utilisez l'objet de définition original. Copies, lectures non enregistrées et actions sont rejetées. Projetez seulement les champs dont la réponse a besoin avant de passer le résultat à un modèle.

Pour un calendrier d'affaires partagé, définissez `calendar: services => ({ timeZone: services.timeZone })` sur le catalogue. `catalog.read` et `catalog.access` l'utilisent, y compris l'adaptateur de catalogue MCP. Définissez `today` seulement lorsque la date d'affaires est explicitement connue.

Pour un utilisateur qui ne peut éditer qu'un seul magasin, utilisez ces vérifications.

1. `visible(rule, services)` vérifie si une boutique permet l'opération.
2. `authorize(rule, input, services)` vérifie la boutique spécifique et lance sur déni. Ne retourne rien sur le succès. Toute valeur retournée, y compris un booléen, échoue à la vérification. La `scope(services, work)` optionnelle peut acheminer ces lectures vers la base de données primaire.
3. Pour une action, vérifiez la cible dans `authorize`. Utilisez `approval: 'not_required'` lorsque l'hôte gère l'ensemble du flux de confirmation. Un outil nécessitant sa propre confirmation ne peut pas être déverrouillé par le callback du catalogue. L'hôte doit fournir un callback d'approbation via `catalog.access(services, approve)`. Ne retourner une clé qu'après avoir vérifié une approbation de confiance pour cette opération et ses arguments validés. Un aperçu configuré doit permettre l'opération avant que le catalogue consomme ce reçu. Un catalogue lié au propriétaire rejette les actions enveloppées dans `approvedAction` parce que le catalogue consomme déjà le reçu.
4. Après approbation, l'exécution vérifie l'accès à nouveau avant l’exécution. Utilisez `execute(input, { context, idempotencyKey })` pour appliquer la modification approuvée.
5. Lors de la récupération, le catalogue revérifie la visibilité et les autorisations à l'intérieur de `scope`. L'entrée originale peut ne plus être disponible. Le `reconcile` de l'hôte doit rechercher la clé dans le locataire authentifié et vérifier l'accès de l'utilisateur actuel à ce reçu. La vérification cible originale dans `authorize` n'accorde pas l'accès à un reçu.

Appliquer la propriété, les révisions et l'idempotence dans la transaction commerciale. Sélectionnez les champs publics pour les appels autonomes et MCP avec `toModelOutput`.

### Utiliser un modèle AI SDK et une table de messages existants

Utilisez `aiSdkDecisions(model)` de `@agent-inside/core/ai-sdk` lorsque le fournisseur prend en charge la sortie structurée. La classification et la revue appellent ce modèle et contribuent à l'utilisation du tour.

Pour une application qui possède déjà sa transcription de chat, chargez les lignes autorisées dans l'ordre chronologique. Créez un adaptateur par requête. Chaque ligne a un identifiant de chaîne unique, un rôle utilisateur ou assistant, et du contenu texte.

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-intérieur/core
const agent = createAgent({ model, tools, storage: { conversations: history.conversations } })
const turn = await agent.run(message, { threadId: history.threadId, scope: [session.tenantId, session.userId] })
if (turn.finishReason === 'completed') {
  await appendPair(message, turn.text, history.checkpoint())
}
```

Le thread ID temporaire appartient à cette requête. Sauvegardez la nouvelle paire de messages et tout nouveau point de contrôle atomiquement contre la version que vous lisez. Gardez le point de contrôle précédent lorsque aucun remplacement n'est retourné. Le point de contrôle fait référence à un ID de ligne assistant. Chargez des paires complètes incluant cette ligne. Utilisez un ThreadStore durable pour interrompre ou récupérer.

### Lire un document long

Utilisez `textPage(source, offset)` de `@agent-inside/core/context` dans un outil de lecture. Acceptez un décalage entier optionnel commençant à zéro. Dites au modèle de passer le `nextOffset` retourné inchangé pour la page suivante, en conservant la même version de document et les mêmes filtres. Un curseur nul marque la fin. Revérifiez l'accès à chaque lecture. Le budget par défaut de 8 KiB inclut JSON s'échappant et le curseur. Utilisez le troisième argument pour laisser de la place à d'autres preuves. Une page est un extrait et ne peut pas établir les totaux pour l'ensemble de la source.

Lorsque le routage sélectionne une lecture sur le chemin AI SDK, un `nextCursor` non vide ou un entier positif `nextOffset` conserve cette lecture disponible pour un autre appel. Le modèle peut répondre à partir de la page actuelle. Chaque appel supplémentaire nécessite toujours un examen et compte vers les limites de tour.

Pour modifier les listes, utilisez `pageToolResult(await search(filters), cursor)` de `@agent-inside/core/tools`. Autorisez et procédez à **chaque appel**. Les résultats JSON sont de petite taille. Les plus grands renvoient un extrait JSON dans `text` et un `nextCursor` opaque. Dites au modèle de garder les filtres fixes, jetez les extraits antérieurs lorsque `restarted` est vrai et arrêtez-vous à un curseur nul. Utilisez une commande déterministe. Le curseur détecte les changements de contenu et n'accorde aucun accès.

Utilisez le nom d'entrée `cursor` pour la gestion automatique du redémarrage. Dans un tour, un redémarrage remplace les pages antérieures du même outil et filtre les preuves de conversation du modèle. Le journal d'exécution enregistre toujours chaque lecture. La boucle gérée par défaut peut lire trois 8 pages KiB et répondre en quatre étapes. Un catalogue en lecture seule AI SDK avec plusieurs lectures et au moins un schéma de sortie publique obtient cinq étapes par défaut, assez pour quatre lectures et une réponse. Des limites explicites s'appliquent toujours. Pour des comparaisons plus importantes, retournez une projection compacte ou un agrégat à partir de l'outil. Une page manquante ne peut pas supporter un total complet.

Pour une lecture renvoyant une grande valeur JSON, définissez `paginate: true` dans sa déclaration. Les outils de chat et MCP acceptent alors `cursor` en option et renvoient les mêmes pages. Les appels de confiance à `catalog.read` valident et autorisent toujours l’entrée initiale et renvoient le résultat complet. Désactivez cette option pour les curseurs natifs. Pour une lecture personnalisée, utilisez `pageCursor` de `@agent-inside/core/tools` comme schéma du champ `cursor`. La pagination automatique accepte les schémas d’objets fermés ou supprimant les champs inconnus avec des contrôles par champ. Pour les validations globales, objets ouverts ou curseurs personnalisés, utilisez explicitement `pageToolResult` pour empêcher les champs de transport de satisfaire une règle métier.

L'ajout de champs par `guardReads` nécessite un objet fermé avec validation de niveau de champ. Pour les règles d'objets entiers, déclarer explicitement tous les champs, affiner uniquement les champs d'affaires, et autoriser la cible contre le contexte à l'intérieur de `execute`. Un garde avec des champs vides voit seulement un objet vide et le contexte.

### Identité des actions et notifications

Gardez les entrées d'action approuvées JSON après transformation du schéma. Utilisez des tableaux pour les collections et les chaînes ISO pour les dates. L'ordre des clés d'objet peut varier entre l'approbation et l’exécution. L'ordre des rayons est significatif. Un reçu est à usage unique. L'option `onActionStart` sur une opération liée est une notification du meilleur effort.

## Valider le résultat public

Définissez `outputSchema` sur une lecture portable pour valider ou transformer son résultat avant de lancer un message, l'historique ou la livraison à chat et MCP. Le schéma peut être n'importe quel validateur de schéma standard, y compris ceux asynchrones. Une validation échouée retient le résultat. Un `catalog.read` de confiance obtient la valeur validée et non-paged.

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

Un serveur peut vérifier le stock alors qu'un gestionnaire peut également réserver des bouteilles. Gardez un catalogue pour chat et MCP et n'accordez à chaque personne que les opérations qu'ils peuvent utiliser. [Migrer les outils existants ?](tool-migration.md)

Définissez l'opération une fois avec Core. Pour un catalogue protégé, enregistrez `{ tool: operation, permissions: ['inventory.read'] }` sous son nom public. Toutes les autorisations énumérées doivent être à jour. Une recherche peut fonctionner sans approbation. Une écriture doit déclarer [sa politique d'approbation](confirmation.md).

Donnez à l’outil un `title` facultatif destiné aux utilisateurs. Utilisez `event.title ?? event.name` sur `tool.started` et `tool.completed`. Affichez `interrupt.title` si disponible au-dessus du résumé d’approbation, des changements et des avertissements. Conservez la clé du dictionnaire pour les appels et les droits. Les clients MCP reçoivent le même titre dans `tools/list`.

Pour une conversation normale avec l'outil `stock` protégé ci-dessous, passez `auth` à `createAgent` et un `principal` de confiance à `run`. Voir [conversations dans l'application](../../sdk/typescript/auth/README.md#in-app-conversations). Un écran peut utiliser des lectures portables lorsqu'il a besoin d'un schéma de requête personnalisé, typé une réponse ou une autorisation par demande.

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, draftReply, definePermissions, tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

const Permission = { InventoryRead: 'inventory.read' } as const;
const { isPermission } = definePermissions(Permission);
type Shop = { name: string; count(item: string): Promise<number> };
const countStock = tool({
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

const { stock } = createToolCatalog({
  stock: { tool: countStock, permissions: [Permission.InventoryRead] },
});

// Résoudre l'accès du contexte de demande de confiance à chaque tour.
type CurrentAccess = () => Promise<{ shop: Shop; permissions: readonly string[] } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  return createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock: draftReply(stock, { instructions: 'Explain the current stock.' }) },
    request: {
      schema: z.object({ message: z.string().trim().min(1) }),
      async prepare({ message }) {
        const access = await currentAccess();
        if (!access) return new Response('Forbidden', { status: 403 });
        return { message, context: access.shop, permissions: access.permissions.filter(isPermission) };
      },
      reply: (message, details) => ({ message, fields: [], action: null, ...details }),
      guard: {
        fields: { shop: z.string().nullable() },
        check({ shop: requested }, current: Shop) {
          if (requested !== null && requested !== current.name) return 'Select that shop first.';
        },
      },
    },
  });
}
```

L'outil partagé `stock` ne renvoie que des faits publics tels que `{ stock: 12 }`. Enregistrez-le directement avec MCP ou un agent. Sur un écran, `draftReply` transmet ces faits à un avant-projet examiné et formate le texte accepté avec `reply`. Définissez `includeQuestion: false` pour omettre la dernière question de l'entrée de l'ébauche. Le garde-écran s'exécute avant la lecture. Un refus de garde saute la rédaction. Utilisez `fromEvidence` directement dans des gestionnaires spécifiques à l'écran ou structurés.

Retourne les autorisations actuelles du serveur de `prepare` pour les lectures portables protégées. Chaque autorisation déclarée est requise avant le routage. L'envoi des permissions sélectionne seulement les lectures portables non marquées. Une liste vide masque toutes les lectures portables. Les actions et propositions portables ne peuvent pas fonctionner sur ce chemin en lecture seule.

Enregistrez un autre outil dans `tools` pour hériter de la même vérification. Le `guard` optionnel prolonge l'objet Zod 4 de chaque outil avec des champs partagés, valide toutes les entrées, vérifie la portée, puis supprime les champs partagés avant l'exécution. Un message retourné ou une réponse arrête l'appel. Le serveur doit encore autoriser chaque opération. Dans l'application restaurant, `policies` exempte explicitement les quelques outils qui n'acceptent aucun nom de branche avec `scoped: false`.

Enregistrez ici uniquement des outils serveur en lecture seule avec entrées validées. Les outils des fournisseurs et les circuits d’approbation des SDK sont rejetés. Les chaînes passent par `reply`, les réponses structurées et les résultats `fromEvidence` sont transmis tels quels, et l’absence de résultat provoque une nouvelle tentative. Pour HTTP, consultez [requêtes personnalisées](screen.md#custom-requests).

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
