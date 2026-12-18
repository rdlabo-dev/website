---
title: "Migrer vers le contrat unifié des outils"
sourceRevision: 74ab4e3158db314f7ec19da957c3686bf4ff5ee9ef79e05412c524d809f8f865
---

Si vous avez conservé des conversations ou des approbations en attente de la version 0.1.0, suivez [l’ordre de mise à niveau](#upgrade-order-from-010) avant de déployer de nouveaux outils.

## Mise à niveau depuis la version 0.2.0

Mettez à niveau les paquets Agent Inside ensemble et utilisez Node.js 22 ou plus tard. Mettez à jour votre [Importations de Core](#core-imports) et remplacez le [Module NestJS](#nestjs) si vous l'utilisez.

Utilisez `createAgent` du module racine pour toutes les connexions aux modèles. Si vous l’importiez depuis `@agent-inside/core/ai-sdk`, gardez-y uniquement la connexion et passez `model: aiSdk(languageModel)`. Remplacez `createAgentHandler` par [l’option request](screen.md) et `createStructuredAgent({ provider, models, tools })` de `/structured` par `createAgent({ model: provider, models, tools, replies: {} })`. Déplacez les [paramètres de réponse](structured.md) dans `replies`. Utilisez `typeof agent` à la place de `StructuredAgent`. Sur l’agent configuré avec `replies`, remplacez `assistant.ask(question, signal)` par `agent.run(question, { signal })`.

Importez `ToolKind` et `tool` de `@agent-inside/core`. Remplacez les TypeScript littérales `'read'`, `'action'` et `'proposal'` par `ToolKind.Read`, `ToolKind.Action` et `ToolKind.Proposal`. Les valeurs sérialisées sont inchangées.

Supprimez `handleAgent` et sa fonction de rappel. Dans la route HTTP authentifiée, renvoyez `(await agent.run(request, options)).toResponse()` pour JSON ou `agent.runStreamed(request, options).toResponse()` pour SSE. Conservez les droits, le contexte et le propriétaire du fil dans les options fournies par le serveur. Consultez [HTTP](http.md) pour les mises à jour de session et la gestion des erreurs.

Le [Examen du modèle](api.md#model-review) par défaut reste `all`. Choisir les feuilles `writes` ou `off` nécessite des approbations humaines en place. Vérifiez les entrées d'outils imbriquées pour les clés supplémentaires que Zod a précédemment jetées. Déclarez explicitement les champs acceptés et conservez les identifiants propriétaires d'applications dans leur contexte.

## Incompatibilités avec la version 0.1.0

Chat, plans structurés et MCP partagent maintenant un [contrat d'outil](../tool-contract.md). Choisissez une politique d'approbation explicite pour chaque action.

Pour l'enregistrement direct, changez `createAgent({ provider, tools })` en `createAgent({ model: provider, tools })`. L'instance de fournisseur existante peut être réutilisée.

Mettre à niveau les paquets et le code d'application concernés ensemble. Il n'y a pas de période de déprécation, d'adaptateur de compatibilité ou de libération de paquets intermédiaires.

**Avant le déploiement**, recensez les approbations en attente et les écritures non finalisées. Une ancienne confirmation conserve un résumé et une version. Elle ne permet pas de savoir quels changements et avertissements ont été examinés. Suivez les étapes de [marches à franchir](#cut-over-persisted-operations) avant de démarrer de nouveaux workers.

## Imports de Core

Importez `tool`, `ToolKind`, `createToolCatalog`, les autorisations et les types partagés depuis `@agent-inside/core`. Gardez `bindTools`, `guardReads` et `previewOf` dans `@agent-inside/core/tools`. Importez `createAgent` et les types partagés de budget, d’événement, de fil et de consommation depuis la racine. Gérez `null` si le fournisseur omet le nombre de tokens.

Déplacez `scopeGrant` de `@agent-inside/core/access` à `@agent-inside/core`. Mettre à niveau Auth et Core ensemble. Auth utilise les mêmes vérifications d'autorisation Rust.

La racine exporte également `readAgentRequest`, `immediateReply`, `ImmediateReply`, `AgentErrorCode`, `agentError` et `errorMessage`. Supprimer les importations de `/http` et `/errors`.

Les points d'entrée expérimentaux et `/presentation` ont été supprimés. Utilisez `defineProvider` avec `createAgent({ model })` pour une connexion personnalisée. Importez `DecisionProvider` et `StructuredTransport` depuis `/provider`. Utilisez [réponses structurées](structured.md) pour fournir des données à votre propre rendeur.

## NestJS

Désinstallez `@agent-inside/nestjs` lors de la mise à niveau de Core. Remplacez `AgentInsideModule.forRoot(services)` par un fournisseur NestJS utilisant `{ provide: INVENTORY_AGENT, useValue: services }`. Pour `forRootAsync`, gardez votre usine existante et vos dépendances dans le tableau `providers` du module :

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

Définissez `INVENTORY_AGENT` une fois avec `Symbol('INVENTORY_AGENT')` et utilisez `@Inject(INVENTORY_AGENT)` dans le contrôleur. Si vous avez utilisé `@InjectAgent()` ou `@InjectMcpServer()`, injectez l'objet de services et utilisez sa propriété `agent` ou `mcp`. Utilisez un jeton séparé pour chaque enregistrement nommé. Consultez les [module d ' inventaire](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts) et [contrôleur](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts).

## Ordre de mise à niveau depuis la version 0.1.0

1. Mettre à jour les clients et décodeurs d'événements Core **avant d'activer le nouveau flux d'approbation**, même si aucune action n'a de titre. Le client 0.1.0 conserve seulement le résumé, interrompre l'ID et l'expiration. Il rejette silencieusement `changes`, `warnings` et `title`. Vérifiez l'écran d'approbation avec des frais modifiés et un avertissement. Affichez les deux avant d'activer les boutons de décision. Affichez `title` lorsque présent et utilisez le nom de l'outil pour les appels et les permissions.
2. Mettez à jour les lecteurs avant les nouveaux composants d’écriture. Ils doivent comprendre `previewVersion: 1` et le périmètre budgétaire des opérations et prises en charge en attente. Suivez [la coupe-file](#cut-over-persisted-operations) avant de modifier les outils.
3. Mettez les paquets npm à niveau ensemble. Auth exige désormais la dépendance pair Core correspondante. OpenTelemetry conserve son API. Vérifiez le stockage d’authentification personnalisé et le code de délégation. Conservez les restrictions sur les ressources, vérifiez-les selon les affiliations actuelles et rejetez les autorisations impossibles à faire respecter. Consultez [Auth](../../sdk/typescript/auth/README.md) pour le consentement et le renforcement de l’authentification OAuth.
4. Vérifiez chaque clé MCP selon `^[A-Za-z0-9._-]{1,128}$`. Les noms sont sensibles à la casse. Renommez les clés invalides en même temps dans les appels clients, les annotations des outils et les listes d’autorisation. Comptez les huit caractères de `preview_` dans la limite. Gardez les anciens noms sur les workers qui terminent les opérations précédentes. Réutilisez le serveur MCP entre requêtes. Vérifiez la limite par défaut de 100 appels par seconde et [comportement du fil](../../sdk/typescript/mcp/README.md#wire-behavior).
5. Vérifier où les données de routage peuvent aller. Un examinateur indépendant ne gère maintenant que l'examen. Classification utilise la connexion primaire. Déplacer la classification explicite vers `defineProvider({ ...options, decide })` si un wrapper l'a déjà forcé. Voir [routage de l'examinateur](providers/chat-completions.md#migrating-independent-reviewers).

## Remplacer les anciennes API

| API ou modèle précédent | Migrations |
| --- | --- |
| AI SDK `tool()`, `@agent-inside/core/ai-sdk` `tool()`, outils SDK bruts et `fromAiSdkTool()` | Définissez à nouveau le gestionnaire avec `tool` de `@agent-inside/core`. Ne pas étendre un objet SDK dans la définition. |
| `defineTool()`, `defineTerminalTool()` | Passez une carte nommée des outils Core à `createAgent`. Déplacez le nom vers la touche de la carte. Gardez la présentation et les contrôles de réponse structurés dans l'hôte. |
| `approvedAction(...).approve` | Répartir l'aide dans une action Core. L'aide consomme un reçu d'hôte fiable et à usage unique. Sa méthode de bas niveau s'appelle maintenant `consume`. |
| Type implicite ou sans gestionnaire écrire | Utilisez `ToolKind.Read`, `ToolKind.Action` ou `ToolKind.Proposal` de `@agent-inside/core`. Les propositions n'ont pas de gestionnaire et ne sont jamais exécutées. |
| `ServerTool`, SDK `ToolExecutionOptions` | Inférer le type d'outil enregistré. Utilisez `ToolContext<Services>` pour lire, la politique et l'aperçu, et `ActionContext<Services>` pour écrire. |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | Utilisez `options.context` et `await options.progress?.(stage, detail)`. Forward `options.abortSignal`. Utilisez `options.toolCallId` pour le traçage. |
| SDK `messages` | Ne passez que les faits de confiance dont l'opération a besoin dans le contexte de l'application. |
| `toAiSdkTools()` | Donnez la carte directement à l'agent. Pour un adaptateur de protocole personnalisé, utilisez `bindTools` depuis le sous-chemin des outils. |
| `needsApproval`, `approve()`, `Confirmation` | Choisissez une politique `approval` explicite et implémentez `preview` retour `ToolPreview`. Recueillez la décision de la personne dans l'hôte. |
| `definePermissions(...).tool()`, `PermissionedTool`, `RegisterTool`, callback catalogue `register` | Utilisez `createToolCatalog(entries)`. Gardez `definePermissions` pour valider les noms de permission. Utilisez `ToolRegistration`, types de catalogues inférés ou `ScopedCatalog` pour l'API liée au propriétaire. |
| `defineReads()`, `RegisterReads`, `ReadCatalog` | Partagez une carte des lectures. Appliquez `guardReads` pour les vérifications d'entrées partagées. Placez `formatReply`, `draftReply`, `policies` et `formatToolError` sur le côté de l'écran. |
Gardez la connexion du modèle AI SDK via `@agent-inside/core/ai-sdk`. Ses outils hébergés par le fournisseur ne peuvent pas exiger l'approbation du SDK. Utilisez une action locale pour les opérations qui nécessitent l'exécution. Les définitions des outils Core fonctionnent sans installer `ai`.

## Définir chaque opération une seule fois

Le service d'inventaire ci-dessous est lié au locataire authentifié. Sa méthode écrite vérifie la version et enregistre le résultat sous la clé fournie atomiquement.

```ts
import {
  ToolKind, createToolCatalog, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
  description: 'Look up current stock.',
  inputSchema: item,
  outputSchema: z.object({ quantity: z.number().int() }),
  async execute({ sku }, { context }: ToolContext<Services>) {
    const { quantity } = await context.inventory.get(sku);
    return { quantity };
  },
});

const updateStock = tool({
  kind: ToolKind.Action,
  description: 'Set stock for one item.',
  inputSchema: item.extend({ quantity: z.number().int().nonnegative() }),
  outputSchema: z.union([
    z.object({ quantity: z.int().nonnegative() }),
    z.object({ status: z.literal('version_conflict') }),
  ]),
  approval: 'required',
  async preview({ sku, quantity }, { context }: ToolContext<Services>) {
    const current = await context.inventory.get(sku);
    return {
      revision: current.version,
      summary: `Set ${sku} stock from ${current.quantity} to ${quantity}?`,
      changes: { quantity: { before: current.quantity, after: quantity } },
    };
  },
  execute({ sku, quantity }, { context, expectedVersion, idempotencyKey }: ActionContext<Services>) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing write preconditions');
    return context.inventory.updateOnce(sku, quantity, expectedVersion, idempotencyKey);
  },
  toModelOutput: result => 'quantity' in result
    ? { quantity: result.quantity }
    : { status: result.status },
});

export const tools = createToolCatalog({
  getStock: { tool: getStock, permissions: ['inventory:read'] },
  updateStock: {
    tool: updateStock,
    permissions: ['inventory:read', 'inventory:write'],
    preview: { permissions: ['inventory:read'] },
  },
});
```

Utilisez `{ getStock, updateStock }` directement lorsque les permissions de catalogue sont inutiles. Chaque entrée de catalogue nécessite une liste de permissions non vides. Toutes les permissions énumérées doivent être accordées. Utilisez la carte protégée avec [authentification de l'agent](../../sdk/typescript/auth/README.md) ou [Authentification MCP](../../sdk/typescript/mcp/README.md). Vérifiez la propriété cible dans le service à chaque appel.

Pour un catalogue lié au propriétaire, utilisez `createToolCatalog(entries, { visible, authorize })`. Mettre à jour les callbacks pour lire `rule.permissions`. Gardez `.access()`, `.tools` et `.read(originalRead, input, services)`. Un reçu d'hôte projeté ne peut pas satisfaire à la propre politique `'required'` d'une action. Les appels Standalone et MCP ne peuvent pas reprendre l'interruption d'un agent. Faites passer ces décisions par l'agent authentifié. Pour une décision MCP gérée par l'hôte, fournissez `consumeApproval` sur la autorisation de demande authentifiée. Voir [agrément d'hôte](../../sdk/typescript/mcp/README.md#host-approval).

### Choisir qui peut simuler une modification

Cet exemple partage une prévision avec les lecteurs de l'inventaire via `preview_updateStock`. Supprimez la autorisation `preview` de l'enregistrement s'ils ne doivent pas voir l'affichage complet. Gardez l'aperçu de l'action pour approbation. Gardez l'écriture des autorisations séparément. Vérifiez la propriété des deux opérations. Le cadre complète les descriptions lorsque les deux sont disponibles. Aucune instruction supplémentaire ou appel à l'aperçu n'est nécessaire avant une modification.

Pour une lecture autonome, un nom personnalisé ou une lecture passée à `catalog.read`, utilisez `quote: previewOf(updateStock)` de `@agent-inside/core/tools` avant l'enregistrement. Choisissez une approche par opération. Un callback de prévisualisation permet de garder la prévision à l'intérieur du flux d'approbation.

Conservez `paginate` pour les lectures. Dans un flux, la dernière valeur émise devient le résultat. Un flux vide produit `undefined`. Validez la valeur finale avec `outputSchema`. Pour les actions, utilisez `toModelOutput` afin de sélectionner les champs publics avant la validation de sortie et `reply` pour un reçu public dans le chat.

## Vérifier chaque ancienne fonction de rappel d’approbation

- Vérifiez le sens initial de `approve: () => true`. Ne choisissez `'not_required'` que si l’exécution immédiate est sûre ou si une couche de confiance fait respecter la décision. Gardez les règles de refus dans le contrôle des droits. Renvoyer `'required'` demande une confirmation sans refuser l’accès.
- `'required'` et une fonction telle que `approval: ({ quantity }) => quantity > 100 ? 'required' : 'not_required'` nécessitent un prévisualisation. Un hôte peut resserrer la politique avec `execution.requireApproval`. Fournir un prévisualisation pour chaque action soumise à cette politique.
- Si le modèle doit examiner les modifications proposées, définissez `execution.reviewPreview` à un callback async renvoyant `'continue'` ou `'stop'`. Il reçoit des champs d'affichage sans la révision.
- Revenez au plus 16 KiB de JSON simple avec `revision` et `summary`, un objet `changes` et une chaîne optionnelle `warnings`. Chaque changement contient `before`, `after` ou les deux. Inclure les frais, les cibles et d'autres faits matériels. Ne jamais mettre de secrets dans les champs d'affichage.
- Utilisez les arguments normalisés dans `execute`. Appliquer l'autorisation et `expectedVersion` dans la transaction écrite. Retournez `{ status: 'version_conflict' }` seulement lorsque l'opération a eu **pas d'effet**. Persistez la clé idempotence et obtenez le service d'affaires. L'exécution seule ne peut pas garantir exactement une fois la livraison à un autre système.

## Migrer les opérations enregistrées

1. Arrêter d'accepter de nouvelles écritures sur l'ancien déploiement. Terminer, décliner ou expirer en attendant les confirmations. Réconcilier les écritures revendiquées ou incertaines contre le registre métier avec leurs clés d'origine avant la retraite des anciens gestionnaires. Préserver les reçus et les dossiers de stockage opaques. Conserver le principal original, le locataire, le compte budgétaire et la clé d'affaires.
2. Égoutter les anciens Workers. Changez `execution.version` pour ce déploiement incompatible. Ne mettez jamais à niveau un dossier en attente en inventant un aperçu ou en réutilisant sa décision. Si une ancienne approbation reste, demandez une nouvelle opération et une décision après avoir établi qu'aucune écriture n'a été faite.
3. Activez `execution: { interrupts: true, version: 'inventory-v2' }` avec `storage.conversations` durable et un `withLock` partagé entre les Workers. Reliez chaque demande à la portée du principal ou du locataire et utilisateur de confiance authentifié. Rafraîchir les autorisations et les services à la reprise.
4. Affichez le résumé, les modifications, les avertissements et l'expiration en cours. En avant seulement `{ interruptId, approved }` à partir d'une décision humaine explicite. Un aperçu modifié peut renvoyer une autre interruption avec un nouvel ID et l'expiration originale. Affichez-le à nouveau. Une réponse modèle ne peut pas approuver l'opération.
5. Traitez une déconnexion après l’exécution comme un résultat incertain. Vérifiez le registre avec `reconcile` et retournez `'completed'`, `'not_executed'` ou `'unknown'`. Gardez les revendications incertaines bloquées. Ne répétez jamais un écrit pour réparer une défaillance de formatage de reçu ou de sortie manquante.

Pendant le retour en arrière, diriger les opérations inachevées vers l'exécution qui les a créées. Si ce Worker n'est pas disponible, conservez l'enregistrement et vérifiez le registre d'affaires. Ne traitez jamais une recherche ratée comme une nouvelle demande. Voir [Mises à niveau de roulement](execution.md#rolling-upgrades).

Voir les [Guide de confirmation et de récupération](confirmation.md) et [exemple d'approbation hors ligne](../../examples/typescript/approval.mjs) pour la requête complète et reprendre le flux.
