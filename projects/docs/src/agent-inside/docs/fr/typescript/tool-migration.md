---
title: "Migrer vers le contrat unifié des outils"
sourceRevision: 5e701f6555edaecda054be642ad9bd5886a3387c9a35fee3ade20b8c5fda518e
---

Si vous avez conservé des conversations ou des approbations en attente de la version 0.1.0, suivez [l’ordre de mise à niveau](#upgrade-order-from-010) avant de déployer de nouveaux outils.

## Mise à niveau depuis la version 0.2.0

Mettez à niveau tous les paquets Agent Inside ensemble et utilisez Node.js 22 ou une version ultérieure. Mettez à jour vos [imports de Core](#core-imports) et remplacez le [module NestJS](#nestjs) si vous l’utilisez.

Utilisez `createAgent` du module racine pour toutes les connexions aux modèles. Si vous l’importiez depuis `@agent-inside/core/ai-sdk`, n’y conservez que la connexion et passez `model: aiSdk(languageModel)`. Remplacez `createAgentHandler` et `createStructuredAgent` par `createAgent({ model, tools })`. Utilisez `typeof agent` pour le résultat. Remplacez `assistant.ask(question, signal)` par `agent.run(question, { signal })`.

Importez `ToolKind` et `tool` depuis `@agent-inside/core`. Remplacez les littéraux TypeScript `'read'`, `'action'` et `'proposal'` par `ToolKind.Read`, `ToolKind.Action` et `ToolKind.Proposal`. Les valeurs sérialisées restent inchangées.

Supprimez `handleAgent` et sa fonction de rappel. Dans la route HTTP authentifiée, renvoyez `(await agent.run(request, options)).toResponse()` pour JSON ou `agent.runStreamed(request, options).toResponse()` pour SSE. Conservez les droits, le contexte et le propriétaire du fil dans les options fournies par le serveur. Consultez [HTTP](http.md) pour les mises à jour de session et la gestion des erreurs.

Core applique l’[évaluation par le modèle](api.md#model-review) et maintient les approbations humaines obligatoires. Recherchez dans les entrées imbriquées des outils les clés supplémentaires que Zod supprimait auparavant. Déclarez explicitement les champs acceptés et gardez dans le contexte les identifiants gérés par l’application.

## Incompatibilités avec la version 0.1.0

Le chat, les réponses typées et MCP partagent désormais un même [contrat des outils](../tool-contract.md). Conservez les politiques d’approbation existantes. Si vous retirez `approval` d’une action dotée d’un aperçu, le chat peut afficher cet aperçu et l’exécution exige une approbation. Vérifiez chaque champ affiché avant ce changement.

Pour l'enregistrement direct, changez `createAgent({ provider, tools })` en `createAgent({ model: provider, tools })`. L'instance de fournisseur existante peut être réutilisée.

Mettez à niveau les paquets concernés et le code de l’application en même temps. Aucune période de transition, aucun adaptateur de compatibilité et aucune version intermédiaire des paquets ne sont prévus.

**Avant le déploiement**, recensez les approbations en attente et les écritures non finalisées. Une ancienne confirmation conserve un résumé et une version. Elle ne permet pas de savoir quels changements et avertissements la personne a examinés. Suivez les [étapes de migration](#cut-over-persisted-operations) avant de démarrer de nouveaux workers.

## Imports de Core

Importez `tool`, `ToolKind` et les types partagés depuis `@agent-inside/core`. Continuez à importer `bindTools` depuis `@agent-inside/core/tools`. Importez `createAgent` et les types partagés de budget, d’événement, de fil et de consommation depuis la racine. Prévoyez le cas `null` lorsque le fournisseur omet le décompte des tokens.

Déplacez `scopeGrant` de `@agent-inside/core/access` vers `@agent-inside/core`. Mettez à niveau Auth et Core ensemble. Auth utilise les mêmes vérifications de portée Rust.

La racine exporte également `readAgentRequest`, `AgentErrorCode`, `agentError` et `errorMessage`. Supprimez les importations de `/http` et `/errors`.

Les points d’entrée expérimentaux et `/presentation` ont été supprimés. Utilisez `defineProvider` avec `createAgent({ model })` pour une connexion personnalisée. Importez `DecisionProvider` et `StructuredTransport` depuis `/provider`. Utilisez les [réponses structurées](structured.md) pour alimenter votre propre moteur de rendu. Aucune API publique ne remplace le contrôle de session de bas niveau ni le catalogue A2UI.

## NestJS

Désinstallez `@agent-inside/nestjs` lors de la mise à niveau de Core. Remplacez `AgentInsideModule.forRoot(services)` par un fournisseur NestJS utilisant `{ provide: INVENTORY_AGENT, useValue: services }`. Pour `forRootAsync`, conservez votre fabrique et ses dépendances dans le tableau `providers` du module.

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

Définissez `INVENTORY_AGENT` une seule fois avec `Symbol('INVENTORY_AGENT')` et utilisez `@Inject(INVENTORY_AGENT)` dans le contrôleur. Si vous utilisiez `@InjectAgent()` ou `@InjectMcpServer()`, injectez l’objet de services et utilisez sa propriété `agent` ou `mcp`. Utilisez un jeton distinct pour chaque enregistrement nommé. Consultez le [module de gestion des stocks](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts) et son [contrôleur](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts).

## Ordre de mise à niveau depuis la version 0.1.0

1. Mettez à niveau les clients Core et les décodeurs d’événements **avant d’activer le nouveau processus d’approbation**, même si aucune action n’a de titre. Le client 0.1.0 ne conserve que le résumé, l’identifiant d’interruption et la date d’expiration. Il élimine silencieusement `changes`, `warnings` et `title`. Testez l’écran d’approbation avec des frais modifiés et un avertissement. Affichez les deux avant d’activer les boutons de décision. Affichez `title` lorsqu’il est présent et utilisez le nom de l’outil pour les appels et les autorisations. Tant que les anciens clients ne peuvent pas afficher toutes les conséquences importantes, gardez-les sur l’ancienne route ou désactivez les approbations pour eux.
2. Mettez à jour les composants qui lisent le stockage avant de déployer ceux qui écrivent au nouveau format. Ils doivent comprendre l’aperçu complet dans `previewJson` et la portée budgétaire des opérations en attente ou déjà prises en charge. Suivez la [procédure de migration](#cut-over-persisted-operations) avant de changer d’outils.
3. Mettez à niveau les paquets npm ensemble. Auth exige désormais la version correspondante de Core comme dépendance homologue. OpenTelemetry conserve son API. Vérifiez le stockage d’authentification personnalisé et le code de délégation. Conservez les restrictions de ressources, vérifiez-les au regard des droits actuels du membre et refusez les autorisations que vous ne pouvez pas faire respecter. Voir [Auth](../../sdk/typescript/auth/README.md) pour le consentement et le renforcement de l’authentification OAuth.
4. Vérifiez que chaque clé MCP respecte `^[A-Za-z0-9._-]{1,128}$`. Les noms sont sensibles à la casse. Renommez simultanément les clés invalides dans les appels clients, les annotations des outils et les listes d’autorisation. Conservez les anciens noms sur les workers qui terminent les opérations antérieures. Réutilisez le serveur MCP entre les requêtes. Examinez la limite par défaut de 100 appels par seconde et le [comportement du protocole](../../sdk/typescript/mcp/README.md#wire-behavior).
5. Vérifiez les destinations autorisées pour les données de routage. Configurez les niveaux de modèle et le routage des évaluations sur la [connexion](providers/chat-completions.md#migrating-independent-reviewers).

## Remplacer les anciennes API

| Ancienne API ou pratique | Migration |
| --- | --- |
| `tool()` d’AI SDK, `tool()` et son `@agent-inside/core/ai-sdk`, outils bruts du SDK et `fromAiSdkTool()` | Redéfinissez le gestionnaire avec `tool` de `@agent-inside/core`. N’utilisez pas la syntaxe de décomposition pour incorporer un objet du SDK dans la définition. |
| Objets `ReadTool` écrits à la main et transmis aux modèles en connexion directe | Enregistrez `tool({ kind: ToolKind.Read, description, inputSchema, execute })` depuis `@agent-inside/core`. Utilisez la clé de la table comme nom. Déplacez la validation dans `inputSchema`. Le gestionnaire reçoit directement les arguments analysés. |
| `defineTool()`, `defineTerminalTool()` | Passez à `createAgent` une table d’outils Core indexée par nom. Utilisez le nom comme clé. Laissez à l’hôte le contrôle de la présentation et des réponses structurées. |
| `approvedAction(...).approve` | Incorporez l’utilitaire à une action Core par décomposition. Il consomme un reçu fiable à usage unique fourni par l’hôte. Sa méthode de bas niveau s’appelle désormais `consume`. |
| Type implicite ou écriture sans gestionnaire | Utilisez `ToolKind.Read`, `ToolKind.Action` ou `ToolKind.Proposal` de `@agent-inside/core`. Les propositions n’ont pas de gestionnaire et ne sont jamais exécutées. |
| `ServerTool`, SDK `ToolExecutionOptions` | Déterminez le type d’outil enregistré. Utilisez `ToolContext<Services>` pour les lectures, les politiques et les aperçus, et `ActionContext<Services>` pour les écritures. |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | Utilisez `options.context`, transférez `options.abortSignal` et tracez `options.toolCallId`. Utilisez `runStreamed()` pour les événements de phase et d'outil. Seul un appelant `bindTools()` personnalisé peut fournir `options.progress`. |
| SDK `messages` | Transmettez uniquement les faits fiables dont l’opération a besoin à travers le contexte de l’application. |
| `toAiSdkTools()` | Passez la table directement à l’agent. Pour un adaptateur de protocole personnalisé, utilisez `bindTools` du sous-module des outils. |
| `needsApproval`, `approve()`, `Confirmation` | Pour les changements confirmés, mettez en œuvre `preview` en retournant `ToolPreview`. Collectez la décision de la personne dans l’hôte. |
| Tables des droits d’accès aux outils | Définissez `enabled` sur chaque outil. Fournissez un contexte fiable depuis l’hôte. |
| `defineReads()`, `RegisterReads`, `ReadCatalog` | Partagez la même table de lectures entre l’écran et MCP. |

Supprimez `request`, `prepare`, `replies` et `agent.plan()`. Validez les corps personnalisés et gérez les réponses immédiates dans l’hôte. Utilisez le [catalogue des outils](tools.md) pour les lectures directes. Passez les services privés dans `context` et les données publiques du tour dans `ephemeral`. Utilisez la [sortie de l’exécution](structured.md) pour les réponses typées et les [propositions d’écran](screen.md). Remplacez `RequestAgent` par `typeof agent`.

Conservez uniquement `model` et `tools` sur `createAgent`. Les anciennes clés sont rejetées même lorsqu'elles sont non définies.

| Ancienne option | Nouvel emplacement |
| --- | --- |
| `auth` | Fournissez [la portée et le contexte](http.md#per-user-tool-permissions) côté serveur. Conservez l’authentification par jeton au porteur pour MCP. |
| `storage`, `execution` | Utilisez le handle renvoyé par `agent.threads({ conversations, artifacts }, execution)`. |
| `budget`, `limits` | Passez les [quotas par utilisateur](usage.md#per-user-allowances) à chaque appel. Déplacez `storage.usage` vers `budget.store`. |
| `instructions`, `onEvent` | Transmettez-les à chaque invocation, y compris les continuations. |
| `rates`, `modelInputBytes` | Placez-les à côté de `modelHistory` sur la connexion du modèle. |
| `maxToolOutputBytes` | Définissez `limits.maxToolOutputBytes` par exécution. |

Avant de changer les clés de propriété, finalisez les écritures en attente avec les gestionnaires d’origine. Démarrez de nouveaux fils dans la nouvelle portée. Avant d’accepter de nouvelles exécutions, migrez tout solde anonyme vers un compte nommé stable avec la valeur de `usedTokens` arrêtée pour la période correspondante. Les fils versionnés déduisent les interruptions des actions portables. Supprimez l’indicateur d’interruption. Activez explicitement les points de contrôle pour conserver les résultats intermédiaires.

Remplacez `calendar` et le paramètre MCP `timeZone` par des dates précises au format ISO. Fournissez la date d’activité de l’établissement dans les consignes d’exécution. Avant la mise à niveau, terminez les opérations en attente et reprenez ou abandonnez les points de contrôle de lecture sur la version précédente. Le nouveau décodeur refuse les anciens points de contrôle contenant `execution.calendar` même si vous changez la version d’exécution. Incrémentez cette version pour les fils enregistrés. Pour les nouvelles exécutions dépendant de la date, conservez la date d’activité et la limite de semaine initiales par identifiant d’exécution et transmettez-les lors de la [reprise](./execution.md) dans `instructions`. Si elles ne sont plus disponibles, abandonnez le point de contrôle en lecture seule et confirmez la date avec l’utilisateur.

Déplacez `models` et `reviewer` vers la connexion. Supprimez `contextBytes` et `recall`. Utilisez la recherche de l’application pour retrouver des faits précis. Core gère l’évaluation, le regroupement de l’historique et les nouvelles tentatives.

Supprimez les imports de `guardReads`, `draftReply`, `formatReply`, `formatToolError`, `ChatRead`, `DraftRead` et `FormattedRead`. Passez directement la fonction de lecture de l’application.

Utilisez `typeof stock` pour une lecture enregistrée et laissez `tool()` inférer le résultat. Supprimez `screenReply`, `replyTools` et `fromEvidence`. Retournez les données publiques issues des lectures et sélectionnez le schéma de réponse lors de l'exécution. Utilisez `RunResult` pour le résultat et `agent.startThread()` pour une conversation. Remplacez `ScreenReply` par la sortie inférée de votre schéma d'écran.

Avant d’appeler l’agent, authentifiez les appelants dans l’hôte et refusez ceux qui n’ont pas accès à la boutique. Omettre `context` ne désactive pas toutes les lectures. Vérifiez la disponibilité avec `enabled` et contrôlez les droits d’accès aux enregistrements dans le service.

Les résultats de lecture peuvent atteindre le modèle même sans un `outputSchema`. Retournez uniquement les preuves publiques. Vérifiez les champs précédemment masqués par un formatteur et conservez les données UI privées dans l'application.

Conservez la version précédente si l'application dépend d'une garde partagée, d'un rendu externe au catalogue autorisé, de preuves séparées par sujet ou de sources de secours restreintes. Ne pas supprimer ces vérifications lors de la migration.

Conservez la connexion au modèle AI SDK via `@agent-inside/core/ai-sdk`. Les outils hébergés par le fournisseur ne peuvent pas exiger l’approbation du SDK. Utilisez une action locale pour les opérations dont le moteur doit contrôler l’exécution. Les définitions d’outils Core fonctionnent sans installer `ai`.

## Définir chaque opération une seule fois

Le service de stock ci-dessous est lié au locataire authentifié. Sa méthode d’écriture vérifie la version et enregistre le résultat sous la clé fournie en une seule opération atomique.

```ts
import {
  ToolKind, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  canRead: boolean; canWrite: boolean;
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
  enabled: (ctx: Services) => ctx.canRead,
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
  enabled: (ctx: Services) => ctx.canWrite,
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

export const tools = {
  getStock,
  updateStock,
};
```

Utilisez `preview` seul pour proposer dans le chat une estimation soumise au contrôle d’accès de l’action. Une politique d’approbation explicite réserve l’aperçu à l’action. Pour d’autres publics, enregistrez une estimation indépendante comme lecture. Si les clients dépendent des noms MCP actuels, conservez-les comme clés de la table.

Passez `tools` directement au chat et à MCP. Remplacez l’accès au catalogue par [le contexte de requête et la portée du propriétaire](tools.md#share-tools-across-requests). Déplacez les vérifications de la cible dans le service, y compris avant un aperçu et au moment de l’appel. Résolvez les identifiants délégués dans [Auth](../../sdk/typescript/auth/README.md). Une décision MCP gérée par l’hôte utilise [consumeApproval](../../sdk/typescript/mcp/README.md#host-approval).

Conservez `paginate` pour les lectures. Dans un flux, la dernière valeur émise devient le résultat. Un flux vide produit `undefined`. Validez la valeur finale avec `outputSchema`. Pour les actions, utilisez `toModelOutput` afin de sélectionner les champs publics avant la validation de sortie et `reply` pour un reçu public dans le chat.

## Vérifier chaque ancienne fonction de rappel d’approbation

- Vérifiez le sens initial de `approve: () => true`. Ne choisissez `'not_required'` que si l’exécution immédiate est sûre ou si une couche de confiance fait respecter la décision. Gardez les règles de refus dans le contrôle des droits. Renvoyer `'required'` demande une confirmation sans refuser l’accès.
- `'required'` et une fonction telle que `approval: ({ quantity }) => quantity > 100 ? 'required' : 'not_required'` exigent toutes deux un aperçu. L’hôte peut renforcer la politique avec `execution.requireApproval`. Fournissez un aperçu pour chaque action soumise à cette politique.
- Si le modèle doit examiner les modifications proposées, affectez à `execution.reviewPreview` un rappel asynchrone renvoyant `'continue'` ou `'stop'`. Il reçoit les champs d’affichage sans la révision. Pour poursuivre, il faut toujours obtenir les approbations humaines exigées par la politique.
- Les aperçus ne doivent avoir aucun effet de bord. Renvoyez au maximum 16 Kio de JSON simple avec `revision` et `summary` non vides, un objet `changes` et, éventuellement, une chaîne `warnings`. Chaque modification contient `before`, `after` ou les deux. Incluez les frais, les cibles et les autres informations importantes. Ne placez jamais de secrets dans les champs d’affichage.
- Utilisez les arguments normalisés dans `execute`. Faites respecter les autorisations et `expectedVersion` dans la transaction d’écriture. Renvoyez `{ status: 'version_conflict' }` uniquement si l’opération n’a eu **aucun effet**. Conservez la clé d’idempotence et le résultat dans le service métier. Le moteur seul ne peut pas garantir qu’un autre système recevra l’opération exactement une fois.

## Migrer les opérations enregistrées

1. N’acceptez plus de nouvelles écritures sur l’ancien déploiement. Terminez, refusez ou laissez expirer les confirmations en attente sur cette version. Avant de retirer les anciens gestionnaires, rapprochez les écritures prises en charge ou incertaines du registre métier à l’aide de leurs clés initiales. Conservez les reçus et les enregistrements opaques du stockage. Gardez l’identité authentifiée, le locataire, le compte budgétaire et la clé métier d’origine. Si une ancienne clé de prise en charge diffère de la clé métier, procédez au rapprochement manuellement.
2. Laissez les anciens workers terminer leur travail avant de les arrêter. Changez `execution.version` pour ce déploiement incompatible. Ne migrez jamais un enregistrement en attente en inventant un aperçu ou en réutilisant sa décision. S’il reste une ancienne approbation, vérifiez qu’aucune écriture n’a eu lieu avant de demander une nouvelle opération et une nouvelle décision.
3. Utilisez `agent.threads({ conversations }, { version: 'inventory-v2' })` avec un stockage persistant `storage.conversations` et un verrou `withLock` partagé entre les workers. Liez chaque requête à une portée de confiance correspondant au locataire et à l’utilisateur. Actualisez les droits et les services à la reprise.
4. Affichez le résumé actuel, les modifications, les avertissements et la date d’expiration. Transmettez uniquement `{ interruptId, approved }` après une décision humaine explicite. Un aperçu modifié peut provoquer une nouvelle interruption avec un nouvel identifiant et la date d’expiration initiale. Affichez-le de nouveau. Une réponse du modèle ne peut pas approuver l’opération.
5. Considérez une déconnexion après envoi comme un résultat incertain. Vérifiez le registre avec `reconcile` et renvoyez `'completed'`, `'not_executed'` ou `'unknown'`. Gardez les opérations prises en charge bloquées tant que leur issue reste incertaine. Ne répétez jamais une écriture pour corriger un reçu manquant ou une erreur de formatage de la sortie.

En cas de retour à la version précédente, redirigez les opérations inachevées vers le moteur qui les a créées. Si ce worker n’est plus disponible, conservez l’enregistrement et consultez le registre métier. Ne traitez jamais une recherche en échec comme une nouvelle requête. Voir les [mises à niveau progressives](execution.md#rolling-upgrades).

Consultez le [guide de confirmation et de reprise](confirmation.md) et l’[exemple d’approbation hors ligne](../../examples/typescript/approval.mjs) pour suivre le processus complet, de la requête à la reprise.
