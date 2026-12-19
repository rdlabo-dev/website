---
title: "API de l’agent"
sourceRevision: e46eb16730b685b51cae8e71a15206bce69f959956adf68c6a3089ef5f6910a7
---

La [première conversation](README.md#ask-about-a-table) donne un exemple exécutable. Consultez la [Référence de Core](reference/core/@agent-inside.core.md) pour les signatures et paramètres, ou l’[index de l’API](reference.md) pour tous les imports publics. Vous trouverez ici comment enregistrer les outils, exécuter un tour et lire son résultat.

## Enregistrer une seule fois

Importez `createAgent` depuis `@agent-inside/core` pour les connexions directes, notamment [Chat Completions](providers/chat-completions.md), les transports personnalisés et Workers AI. Le module racine exporte aussi les types `AgentOptions` et `Provider`. Pour un seul [modèle AI SDK](providers/README.md#ai-sdk), gardez la fabrique racine et passez `model: aiSdk(languageModel)`. Pour les outils hébergés ou le routage par niveau, passez `model: aiSdk(provider, models)`. Les préréglages incluent les niveaux par défaut.

Utilisez `type InventoryAgent = AgentOf<typeof options>` de `@agent-inside/core` pour l’injection de dépendances. `satisfies` permet de vérifier les littéraux de configuration sans élargir les types des noms d’outils ou des indicateurs d’exécution.

`AgentInput` accepte le texte ou [pièces de contenu commandées](client-input.md). Chaque appel commence une exécution. Un thread se lie à un propriétaire et à une conversation. Un `RunResult` rapporte le résultat d'une exécution.

Une exécution correspond à un appel. Un tour réunit une question et sa réponse dans l’historique. `StreamedRun` expose des valeurs `RunEvent`. Lisez la valeur finale `event.result` ou attendez `stream.result`. Les observateurs `AgentEvent` côté serveur reçoivent seulement l’état et les données de consommation. Pour une interface, passez les services privés en second argument de `handle`.

Déclarez les services là où l’outil les utilise. Par exemple, annotez son gestionnaire avec `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)`. L’agent déduit le contexte requis et les noms d’outils du registre. Passez les services à l’exécution. Voir l’[exemple d’approbation typée](invocation.mts).

Les deux méthodes acceptent aussi une [requête Fetch](http.md) authentifiée comme premier argument. Validez [corps de requête personnalisés](screen.md) dans l’application. Les agents de texte ordinaires peuvent renvoyer directement `turn.toResponse()`. Une opération [résultat structuré](invocation.md#get-a-typed-result) terminée exige un sérialiseur.

### Vérification par le modèle

Core évalue les opérations proposées, les réponses et les résumés de conversation. Confirmez les réservations avec le journal d’exécution de l’application. Les droits, l’approbation humaine requise, la validation du schéma et les limites de budget s’appliquent indépendamment.

## Créer un agent

Pour une [connexion directe](providers/README.md), commencez avec `createAgent({ model, tools })`. Associez chaque nom d’opération à un [outil](conversations.md#actions-and-existing-tools). Créez l’agent une seule fois et liez l’appelant actuel à chaque exécution.

| Méthode | Valeur de retour | Quand l’utiliser |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)` | `Promise<RunResult>` | Démarrer un chat ou fournir un identifiant enregistré |
| `agent.runStreamed(message, options?)` | `StreamedRun` | Observer la progression en direct et attendre le résultat final |
| `agent.startThread({ scope }?)` | `Thread` | Conserver un handle avec un nouveau `id` |
| `agent.resumeThread(id, { scope }?)` | `Thread` | Lier un identifiant enregistré et vérifier le propriétaire à la prochaine exécution |
| `thread.run(message, options?)` | `Promise<RunResult>` | Continuer avec le propriétaire et l’identifiant du handle |
| `thread.runStreamed(message, options?)` | `StreamedRun` | Continuer avec les événements de progression |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | Avec une action portable versionnée. [Approuver ou refuser une action enregistrée](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | Avec les points de contrôle activés. [Reprendre une exécution enregistrée](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | Avec les points de contrôle activés. Abandonner un point de contrôle de lecture admissible. |

Si vous configurez `storage.conversations`, fournissez une valeur `scope` issue du serveur à la création ou à la reprise d’un fil, ou à chaque exécution directe de l’agent. L’identifiant de fil sélectionne une conversation. La portée détermine qui peut l’utiliser.

Utilisez `satisfies AgentOptions` pour conserver les noms d’outils. Associez l’historique persistant avec `agent.threads({ conversations })`. Utilisez le handle renvoyé pour chaque requête nécessitant ce stockage.

## Agents authentifiés

L’application authentifie l’appelant. Fournissez [contexte et portée de confiance](http.md#per-user-tool-permissions) côté serveur. Chaque outil détermine sa disponibilité avec son prédicat `enabled`.

Un service MCP distinct peut utiliser `AuthenticatedMcpServerOptions<typeof tools>` de `@agent-inside/mcp`. Son autorité doit vérifier les références au porteur. Une politique de session in-app ne peut pas à elle seule le faire.

## Options d’exécution

Utilisez `ephemeral: { screen: 'inventory' }` pour transmettre jusqu’à 16 Kio de JSON à l’exécution, en streaming, à la reprise ou à la poursuite. Seules la génération et son évaluation reçoivent ces données. Fournissez-les à chaque appel. Elles ne sont jamais directement enregistrées dans l’historique, les résumés, les points de contrôle ou les événements. Un modèle peut les copier dans une réponse enregistrée ou un argument d’outil. Gardez les secrets dans le contexte privé `context`.

À la reprise d’une approbation ou d’un point de contrôle, utilisez le même compte budgétaire. La reprise d’une lecture comptabilise les nouveaux appels au modèle.

Envoyez une chaîne non vide. Le moteur restaure l’historique. TypeScript déduit les noms d’outils et le contexte de service requis des outils enregistrés. Un handle de fil n’accepte que la portée de son propriétaire. Fournissez les droits, les services et l’annulation à chaque exécution. Les passer au constructeur ou associer un budget au handle lève une exception avant tout appel au modèle ou à un outil.

| Option | Par défaut | Signification |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId` | Nouvel UUID | Agent uniquement. Conservez l’identifiant du tour terminé pour chaque chat. |
| `scope` | Facultatif pour un chat local non persistant | Obligatoire pour les stockages de conversations configurés et l’exécution persistante. Utilisez des identifiants fiables comme `[tenantId, userId]`. |
| `context` | Aucun service | Objet privé ou fonction renvoyant le contexte actuel ou null. Obligatoire si le type de l’outil exige un contexte. |
| `budget` | Aucun | Fournissez un quota de tokens par exécution. Utilisez `{ limitTokens, usedTokens, accountId }` pour partager un solde. |
| `limits` | Valeurs par défaut du moteur | [Réduire les limites d’étapes, de tokens, de tentatives, de sortie ou de durée](invocation.md) pour cet appel. |
| `output` | Texte | Fournissez un Standard Schema avec convertisseur d’entrée JSON Schema pour obtenir un [résultat typé](invocation.md#get-a-typed-result). |
| `instructions` | Aucun | Consignes fiables pour cet appel. |
| `onEvent` | Aucun | Observer les événements de cet appel. |
| `signal` | Pas d’annulation | Passez un `AbortSignal` de la requête ou d’un contrôleur d’annulation. |

Le [budget](usage.md) peut aussi indiquer `maxTurnTokens`, un `store` transactionnel, [`holdTtlMs`](usage.md#abandoned-reservations) ou `monthlyTokens` à la place de `limitTokens`. Sans identifiant de compte, le quota par exécution suit la portée du propriétaire. Utilisez le même `accountId` non vide pour partager un solde. Changer l’identifiant de conversation ne réinitialise jamais le compte.

Ne jamais diffuser l'utilisateur JSON dans les options d'exécution. Dériver les permissions sur le serveur et faire appliquer l'accès à l'intérieur de chaque outil. Voir [changements d'autorisation](http.md#per-user-tool-permissions).

### Exécuter sans historique de conversation

```ts
const result = await agent.run('Summarize current stock', { threadId: null });
```

Omettre `threadId` pour démarrer un chat. Passez une carte d'identité existante pour la poursuivre. Passez `null` pour une demande sans fil. L'agent saute les verrous de conversation, lit et écrit. Les mêmes autorisations, les mêmes exigences de propriétaire, les mêmes limites et la même comptabilité d'utilisation s'appliquent toujours. Le résultat a `threadId: null` et la réponse omet `X-Thread-Id`. Les interruptions et les points de contrôle d'exécution nécessitent un fil. Une poignée de fil stockée conserve toujours sa propre identité.

## RunResult

Utilisez `turn.finishReason` pour réduire `RunResult`. Lors du succès, lisez la réponse de `turn.text`. Pour les objets terminaux spécifiques à une application, voir [réponses structurées](structured.md).

| Champ | Contrat |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| `text` | Réponse acceptée ou message d’échec en anglais |
| `runId` | Identifiant d’exécution côté serveur pour la [reprise depuis un point de contrôle](execution.md). |
| `output` | Résultat validé uniquement pour une [exécution typée](invocation.md#get-a-typed-result) terminée |
| `threadId` | Identifiant tenté lors de cette exécution. Un premier tour en échec ne crée aucune conversation enregistrée. |
| `usage` | `totalTokens` et `cost` en USD pour cette exécution (chacun peut être nul), plus `calls` par inférence |
| `budget` | Après règlement, `limitTokens`, `usedTokens` et `remainingTokens` facultatifs |
| `trace` | Décisions de routage, appels, évaluations et activité des outils côté serveur |
| `errorCode` | Code exploitable par programme en cas d’échec du tour. [Traduction dans l’application](http.md#translate-assistant-errors). |
| `toResponse()` | Réponse Fetch contenant les [champs du client](http.md#share-one-agent) ou une erreur HTTP |

Lisez `turn.usage.inputTokens` et `turn.usage.outputTokens` indépendamment. Si un appel omet un décompte, la partie correspondante du total vaut `null`. Vérifiez `usageStatus` pour chaque appel avant de traiter les totaux fournis comme une facture complète.

## Finalisation et reprise

| FinishReason | Valeur | Marche à suivre |
| -------------- | ----------------- | ----------------------------------------------------------------------------- |
| Completed | `completed` | Afficher la réponse et conserver l’identifiant |
| Interrupted | `interrupted` | Affichez `turn.interrupt.summary`, conservez l’identifiant du fil et demandez une décision explicite. |
| MaxSteps | `max_steps` | Demander des précisions ou revoir la limite d’étapes |
| BudgetExceeded | `budget_exceeded` | Vérifier le solde avant de réessayer |
| Cancelled | `cancelled` | Arrêter d’afficher la progression et comptabiliser le travail réalisé |
| Error | `error` | Vérifier `errorCode`, par exemple `thread_not_found`, `unavailable` ou `internal_error` |

Les exécutions terminées et interrompues conservent leur état. Utilisez des clés d’idempotence pour les écritures et pensez à [rapprocher les résultats incertains](confirmation.md#reconcile-an-uncertain-write). Une réservation refusée peut ne pas indiquer de solde. Si le règlement échoue, la consommation observée reste disponible mais le solde est incertain. Vérifiez-le dans votre stockage.

Configuration non valide, ID malformés, noms d'outils inconnus et autorisations de réservation malformées peuvent lancer. Gérez ces erreurs d'intégration séparément d'un RunResult échoué. Un ID bien formé sous la mauvaise portée renvoie `thread_not_found`. Ne reessayez jamais cette requête sous un ID non visualisé.

## Diffusion en continu

Passez le POST entrant directement à votre agent après avoir authentifié l'appelant et limité la taille de la demande. Choisissez comment votre itinéraire répond.

```ts
// JSON
return (await agent.run(request)).toResponse();
```

```ts
// Événements en présence de serveurs
return agent.runStreamed(request).toResponse();
```

Sur le client, montrez les progrès pendant que l'agent fonctionne. La réponse finale arrive après les vérifications configurées. Le flux ne contient aucun texte de projet ou deltas jeton.

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/api/chat' });
const result = await client.send(message, { onProgress: setProgress });
```

Voir [HTTP](http.md) pour l'autorisation, le stockage de session et la migration. Pour une sortie structurée, passez la même fonction `serialize` explicite à `toResponse({ serialize })` que pour un tour complété.

### Observer les événements sur le serveur

Utilisez `events` pour la livraison personnalisée ou [diriger et annuler](execution.md). Choisissez un consommateur par exécution, soit `events` ou `toResponse()`. Les deux laissent `result` disponible sans commencer une seconde exécution.

```js
const { events, result } = agent.runStreamed(message, options);
for await (const event of events) {
  if (event.type === 'stage.started') console.log(event.stage);
}
const turn = await result;
```

Chaque événement porte un identifiant de tentative (`runId`), un numéro `sequence` à partir de 1 et un horodatage Unix en millisecondes (`timestamp`). Ordonnez les événements d’une tentative selon ce numéro. Le flux conserve les numéros, donc une lacune peut signaler un événement réservé au serveur. La reprise ouvre une nouvelle tentative. Utilisez `usage.recorded.entry.runId` pour regrouper les frais de plusieurs tentatives d’une même exécution avec point de contrôle. Dédupliquez selon `entry.id`. La comptabilité utilise le registre interne même si l’observateur échoue ou que personne ne lit le flux.

Les messages non valides et les ID de thread malformés renvoient une erreur RunResult avant l'exécution. Dans ce cas, l'itérateur ne produit que `run.completed` et l'observateur du serveur ne reçoit aucun événement. Un ID inconnu bien formé entre l'exécution pour la recherche de stockage et émet les deux événements du cycle de vie.

L'exécution commence immédiatement. La consommation de `events` est facultative. Une exécution valide émet `run.started`, progress et finalement `run.completed` avec le même résultat que `result`. Inspectez sa raison d'achèvement même à l'achèvement. Si l'exécution rejette, l'itérateur et le résultat signalent l'échec. Passez un signal pour annuler. Ne transmettez jamais l'événement final complet au navigateur parce qu'il inclut le diagnostic du serveur.

## Observer une exécution

Passez `onEvent(event)` à `run`, `runStreamed` ou `handle`. Importez l’union discriminée en lecture seule `AgentEvent` depuis le même point d’entrée. Chaque exécution acceptée a un `runId` aléatoire. Les exécutions concurrentes d’un agent partagé peuvent s’entrelacer. Utilisez la paire `(runId, stepId)` pour associer la progression à `turn.trace`. Les identifiants servent au diagnostic, jamais à l’authentification.

| Événement | Signification |
| --- | --- |
| `run.started` | Début de l’exécution. L’analyse HTTP et les vérifications de configuration ont lieu en dehors de l’exécution. |
| `route.selected` | Difficulté minimale et niveau de modèle sélectionné. |
| `stage.started` / `stage.completed` | Une tentative de classification, de génération, d’évaluation ou de compactage. À la fin, l’événement indique le statut, les tokens déclarés et le modèle si connu. |
| `review.completed` | L’évaluation relie sa décision à une génération ou à un résumé via `targetStepId`. Une génération rejetée consomme aussi des tokens. |
| `tool.started` / `tool.completed` | Exécution locale après validation et évaluation, outils de réponse intégrés compris. Les statuts finaux distinguent completed, proposed, confirmation_required, rejected, failed et cancelled. |
| `usage.recorded` | Serveur uniquement. Une entrée de consommation immuable par tentative d’appel du modèle ou d’exécution d’un outil. |
| `run.completed` | Un seul statut final après règlement et sauvegarde éventuelle de l’historique, même en cas d’échec ou d’annulation. Inclut totalTokens et un errorCode stable si disponibles. |

`startedAt` indique l’heure Unix en millisecondes. `durationMs` mesure la durée écoulée. Les opérations imbriquées peuvent référencer l’outil parent avec `parentStepId`. Utilisez `tool.completed.status` pour examiner une Action locale. Voir [confirmation et reprise](confirmation.md).

L'observateur ne reçoit que des métadonnées. Conserver les noms de modèles et d'outils sans renseignements personnels. Les arguments, le texte rapide, les sorties, les ID de thread, la portée et les détails d'exception restent hors des événements d'observateur. Les événements relatifs à l'avancement des travaux correspondent à `runStreamed()`. Le flux de confiance porte en outre un ID de thread au démarrage et un RunResult sur le succès ou un échec résolu. HTTP SSE conserve son propre format de fil. La réception des en-têtes n'implique pas l'achèvement.

Les rappels s'exécutent synchronement dans l'ordre des événements. Les promesses rendues ne sont pas attendues. Les échecs sont isolés. Utilisez un callback rapide et organisez une session d'audit durable à l'intérieur de la transaction commerciale si nécessaire. L'autorisation reste dans la politique et l'outil. Utilisez `turn.usage` pour la comptabilité. Un stade échoué sans utilisation signalée peut avoir zéro jeton observé.

### Signaler un tour sur le serveur

`summarizeRun(turn, imageUsage)` de `@agent-inside/core` renvoie `completedTools` (noms uniques en ordre de trace), `model` (dernière génération, ou null), `inputTokens` et `outputTokens`. Les appels supplémentaires optionnels fournissent les deux chiffres. Passer null pour un nombre inconnu et indéfini pour un appel manqué. Un nombre inconnu rend cette somme nulle. Ce rapport ne modifie jamais `turn.usage`, les coûts ou le règlement budgétaire. Gardez les noms d'outils côté serveur.

## Choisir la limite

| Point d’entrée | Enregistrement des outils | Admission |
| ------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `createAgent` | Utiliser le constructeur racine `tool` avec tous les adaptateurs de modèle. | `budget: { limitTokens }` ou un [réservation propre au fournisseur](providers/README.md) |
| [`run(request)` and `runStreamed(request)`](http.md) | Servir du JSON ou du SSE | Authentifier et limiter d’abord la taille de la requête |
| [`run(message, { output })`](structured.md) | Réutiliser les outils pour les réponses typées | Valider les requêtes personnalisées dans l’application |

## Configuration TypeScript

L'entrée racine exécute des fournisseurs directs avec Core seul. Importez `aiSdk` de `@agent-inside/core/ai-sdk` pour envelopper un modèle SDK. Inclure les dépendances de développement correspondantes `@types/node` pour les types de nœud HTTP et Buffer. La première conversation est cochée avec TypeScript 5.9, `strict` et `NodeNext`.

Avec `exactOptionalPropertyTypes` également activé, AI SDK 6.0.220 signale des erreurs génériques de type d'outil dans son fichier de déclaration. Si votre projet le permet, `skipLibCheck` saute les vérifications de déclaration tout en conservant les vérifications de type sur votre application. L'entrée directe `/structured` évite la dépendance AI SDK et est testée avec des propriétés optionnelles exactes et des vérifications de déclaration complètes.

Le [carte des sources](../../sdk/typescript/core/src/README.md) relie les API publiques aux modules de routage, d'exécution, de contexte et de fournisseur.

Pour essayer la construction locale dans une application séparée, [emballer l'espace de travail principal](../../CONTRIBUTING.md#try-the-package-in-another-project).

## Périmètre de l’API publique

Commencez par `@agent-inside/core` pour les agents, les outils, les permissions, l'analyse des requêtes HTTP et les erreurs. Utilisez `/client` pour les requêtes du navigateur, `/provider` pour connecter un modèle et `/testing` pour vérifier les magasins d'applications.

| Tâche | Module d’importation |
| --- | --- |
| Lier une table d’outils ou dériver un aperçu | `/tools` |
| Renvoyer des données applicatives typées | [`/structured`](structured.md) |
| Conserver les transcriptions ou valider les points de contrôle | [`/context`, `/context/schema`](context.md) |
| Vérifier un instantané de droits validé avec `scopeGrant` | `@agent-inside/core` |
| Connecter un SDK de modèle particulier | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |

## Compatibilité avant la version 1.0

Le [guide du contexte](context.md) répertorie les utilitaires publics de transcription, de réponse et de stockage. `screenStep` et `memorySchemas` dans `/context/schema` sont expérimentaux. Les fichiers internes sont exclus des exports du paquet. Les décisions de routage détaillées de `turn.trace` et le format du registre mensuel sont expérimentaux. Utilisez `onEvent` pour les notifications du cycle de vie. Le format versionné des fils a un [contrat de stockage](execution.md) distinct.

Le [Rapports d'API](../../test/api/) énumère l'état de chaque point d'entrée.

## Choisir les paquets

Démarrez avec `@agent-inside/core`. Installez toutes les extensions à la même version exacte que Core.

| Intégration | Ajouter à Core | Dépendances supplémentaires |
| --- | --- | --- |
| MCP sur HTTP | [`@agent-inside/mcp`](mcp.md) | `zod@^4.5.4` |
| Tokens personnels ou OAuth | [`@agent-inside/auth`](../../sdk/typescript/auth/) | `@cloudflare/workers-oauth-provider@^1.4.2` pour Workers OAuth |
| OpenTelemetry | [`@agent-inside/otel`](../../sdk/typescript/otel/) | `@opentelemetry/api@^1.10.0` |
Pour une connexion directe Chat Completions, Core seul suffit. Vérifiez les importations que vous utilisez pour des dépendances supplémentaires.

Core suffit pour une connexion directe à Chat Completions. Vérifiez les dépendances supplémentaires des modules importés.

| Importation de Core | Installer avec Core |
| --- | --- |
| Racine, `/client`, `/provider`, `/testing`, `/context`, `/structured` | Rien |
| `/tools`, `/context/schema`, `/cloudflare` | `zod@^4.5.4` |
| `/ai-sdk`, `/vercel` | `ai@^6.0.191` et `zod@^4.5.4` |
| `/openrouter` | AI SDK 6, Zod 4 et [pairs OpenRouter](providers/openrouter.md) |
Les schémas d'outils de l'API racine utilisent le schéma standard et le schéma standard JSON. Installez Zod 4 lorsque vos outils utilisent Zod.

Les schémas d’outils de l’API racine utilisent Standard Schema et Standard JSON Schema. Installez Zod 4 pour les outils qui utilisent Zod.
