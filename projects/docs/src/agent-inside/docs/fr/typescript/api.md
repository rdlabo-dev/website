---
title: "API de l’agent"
sourceRevision: c6eacd96d1993a28faf814b1bd86f1a0e89b4380966a3e76c6f849caed935f97
---

Pour un exemple exécutable, consultez la [première conversation](README.md#ask-about-a-table). Cette page explique comment enregistrer les outils, exécuter un tour et lire le résultat.

## Enregistrer une seule fois

Importez `createAgent` à partir de `@agent-inside/core` pour les connexions directes, y compris les transports personnalisés [Chat Completions](providers/chat-completions.md), et Workers AI. La racine exporte également les types `AgentOptions`, `AuthenticatedAgentOptions` et `Provider`. Pour un seul [Modèle AI SDK](providers/README.md#ai-sdk), gardez l'usine racine et passez `model: aiSdk(languageModel)`. Pour les outils hébergés ou le routage à plusieurs niveaux, passez `model: aiSdk(provider, models)`.

Pour une conversation sans `request` ou `replies`, utilisez `type InventoryAgent = AgentOf<typeof options>` de `@agent-inside/core` pour l'injection de dépendance. Utilisez `satisfies` pour vérifier la configuration littérale sans élargir les noms d'outils ou les drapeaux d'exécution. Pour les demandes personnalisées et les réponses contrôlées, déduire le type directement avec `typeof agent` ou `ReturnType<typeof buildAgent>` sur votre propre usine. Pour une réponse personnalisée, fournissez son type de résultat à `createAgent<Reply>`.

`AgentInput` accepte le texte ou [pièces de contenu commandées](client-input.md). Chaque appel commence une exécution. Un thread se lie à un propriétaire et à une conversation. Un `RunResult` rapporte le résultat d'une exécution.

Une exécution est une invocation, y compris un appel unique ou une opération déléguée. Un tour est la question et la réponse stockées ensemble dans l’historique de la conversation. `StreamedRun` expose les valeurs de `RunEvent`. Lire le `event.result` final ou attendre `stream.result`. Les observateurs `AgentEvent` côté serveur reçoivent le statut et la comptabilité seulement. Le gestionnaire d'écran reçoit un `RequestContext` séparé avec des permissions et des services étendus à la requête HTTP actuelle.

Déclarez les services lorsqu'un outil les utilise. Par exemple, annotez son gestionnaire comme `execute: ({ sku }, { context }: ToolContext<Inventory>) => context.count(sku)`. L'agent indique le contexte requis et les noms d'outils du registre. Passez les services au moment de l'exécution ou fournissez-les par autorisation. Voir [Exemple d ' homologation](invocation.mts).

Les deux méthodes acceptent également un [Demande de saisie](http.md) authentifié comme premier argument. Pour une [requête typée de l'écran](screen.md), fournir `request: { schema, prepare }` à `createAgent`. Elle est propriétaire de la validation, de la préparation et de la livraison des réponses. Les agents de texte ordinaires peuvent renvoyer directement `turn.toResponse()`. Un [résultat structuré](invocation.md#get-a-typed-result) complété nécessite un serializer.

### Vérification par le modèle

Gardez la valeur par défaut pour un examen complet. Pour réduire les appels de modèle sur les charges de travail lues-lourdes, définissez `review` lors de la création d'un agent direct, AI SDK ou structuré.

```ts
const agent = createAgent({ model, tools, review: 'writes' });
```

| Mode | Ce que l'examinateur vérifie |
| --- | --- |
| `all` (par défaut) | Recherches, opérations, réponses et résumés de conversation |
| `writes` | Opérations autres que les recherches connues ou les réponses intégrées, ainsi que les résumés de conversation |
| `off` | Rien, y compris les résumés de conversation |
Une réponse complète ne peut à elle seule établir qu'une réservation a été effectuée. Utilisez le dossier d'exécution de l'application pour cela. La classification, les contraintes, l'autorisation, l'approbation humaine requise, la validation du schéma et les limites budgétaires s'appliquent toujours dans chaque mode.

## Créer un agent

Commencez par `createAgent({ model, tools })` pour un [connexion directe](providers/README.md). Placez chaque nom d'opération sur un [outil](conversations.md#actions-and-existing-tools). Ajoutez `storage` pour persister les conversations. Créez l'agent une fois et liez l'appelant courant à chaque exécution.

| Méthode                                  | Retourne         | Quand l'utiliser                                      |
| --------------------------------------- | --------------- | --------------------------------------------------- |
| `agent.run(message, options?)`          | `Promise<RunResult>` | Démarrer un chat ou fournir un ID sauvegardé                   |
| `agent.runStreamed(message, options?)`  | `StreamedRun`  | Observer le progrès en direct et attendre le résultat final    |
| `agent.startThread({ scope }?)`         | `Thread`        | Gardez une référence avec un nouveau `id`                       |
| `agent.resumeThread(id, { scope }?)`    | `Thread`        | Restaure un identifiant enregistré et vérifie la propriété à la prochaine exécution |
| `thread.run(message, options?)`         | `Promise<RunResult>` | Continuer avec le propriétaire et l'identité de la poignée             |
| `thread.runStreamed(message, options?)` | `StreamedRun`  | Continuer avec les événements de progrès                       |
| `thread.resume(decision, options?)` | `Promise<RunResult>` | Avec des interruptions activées. [Approuver ou refuser une action stockée](confirmation.md) |
| `thread.recover(runId, options?)` | `Promise<RunResult>` | Avec des points de contrôle activés. [Récupérer une exécution sauvegardée](execution.md) |
| `thread.discard(runId, options?)` | `Promise<boolean>` | Avec des points de contrôle activés. Jeter un point de contrôle de lecture admissible. |
Lorsque vous configurez `storage.conversations` ou utilisez un [catalogue manuel des outils](tools.md#share-a-catalog-across-requests), fournissez un `scope` dérivé du serveur lorsque vous démarrez ou reprendz un thread, ou sur chaque exécution d'agent direct. Les agents authentifiés dérivent le propriétaire de `principal` à la place. Un thread ID sélectionne une conversation. Une portée identifie qui peut l'utiliser.

Une usine qui fait suivre un large `AgentOptions` peut activer des points de contrôle. Ses appelants doivent fournir une portée et utiliser des tours de texte. Utilisez `satisfies AgentOptions` pour conserver les capacités exactes d'une configuration en béton.

## Agents authentifiés

Lorsqu'un outil déclare les permissions, configurer l'agent avec [auth](../../sdk/typescript/auth/README.md). Lorsque `createAuth` reçoit un catalogue d'autorisations, Agent et MCP rejettent les autorisations d'outils inconnues lors de l'enregistrement. Chaque utilisateur peut encore recevoir un sous-ensemble du catalogue. Passez un principal de confiance sur chaque agent exécutez ou liez-le une fois avec `agent.startThread({ principal })`. La politique fournit les services actuels, la portée et les autorisations à chaque tour. Les appelants ne peuvent pas les surpasser.

Pour l'injection de dépendance, validez les paramètres extraits avec `satisfies`. Conservez les clés d'outil et les types de service inférés.

```ts
import { createAgent, type AuthenticatedAgentOptions, type AuthenticatedRunOptions } from '@agent-inside/core';
import type { Principal } from '@agent-inside/auth';

const options = { model, tools, auth } satisfies AuthenticatedAgentOptions<typeof tools, Principal>;
const agent = createAgent(options);
const request = { principal, threadId } satisfies AuthenticatedRunOptions<Principal>;
const turn = await agent.run(message, request);
```

Un service MCP distinct peut utiliser `AuthenticatedMcpServerOptions<typeof tools>` de `@agent-inside/mcp`. Son autorité doit vérifier les références au porteur. Une politique de session in-app ne peut pas à elle seule le faire.

## Options d’exécution

Les options suivantes décrivent un agent sans politique d'autorisation. Pour un agent authentifié, passez `principal` plus `threadId`, `budget`, `limits`, `output` et `signal` en option. Un fil authentifié lié possède déjà son identité. Utilisez `ephemeral: { screen: 'inventory' }` pour jusqu'à 16 KiB de données JSON sur l'exécution, le streaming, la récupération ou la poursuite. Seule la génération et son examen reçoivent ces données. Réapprovisionnez-le sur chaque invocation. Il n'est jamais directement stocké dans l’historique, les résumés, les points de contrôle ou les événements. Un modèle peut le copier dans une réponse enregistrée ou un argument d'outil. Gardez des secrets dans `context`.

Suspension et récupération authentifiées acceptent `ephemeral`, `signal`, `limits` et, avec des points de contrôle, `budget`. Passez le compte budgétaire original. Lire les appels de nouveaux modèles de récupération.

Envoyez une chaîne non vide. L'exécution restaure l’historique. TypeScript indique les noms d'outils et le contexte de service requis à partir des outils enregistrés. Une poignée de thread n'accepte que sa portée propriétaire. Autorisations de fourniture, services et annulation sur chaque exécution. Passer ces derniers au constructeur ou mettre un budget sur la poignée de fil lance avant qu'un modèle ou un outil ne soit appelé.

| Option         | Par défaut                                    | Signification                                                                                                          |
| -------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `threadId`     | Nouveau UUID                                   | Enregistrez l'identité du tour par chat.                                                               |
| `scope`        | Facultatif pour le chat local, non durable | Requis pour les magasins de conversation configurés, les catalogues manuels et l'exécution durable sans auth. Utilisez des ID de confiance tels que `[tenantId, userId]`.           |
| `context`      | Pas de services                                | Objet privé passé aux gestionnaires d'outils. Nécessaire pour les outils tapés avec un contexte requis.                        |
| `allowedTools` | Tous les outils                                  | Liste explicite des noms enregistrés. Passez `[]` pour refuser chaque outil d'application. `undefined` explicite est invalide.            |
| `budget`       | Budget de démarrage, sinon pas de limite de compte | Fournissez une allocation de jeton au démarrage ou par exécution. Utilisez `{ limitTokens, usedTokens, accountId }` pour partager un solde. |
| `limits` | Plafonds de démarrage | [Étapes étroites, tokens, retries, sortie ou timeout](invocation.md) pour cet appel. |
| `output` | Texte | Fournir un schéma standard avec un convertisseur d'entrée JSON Schema pour un [résultat typé](invocation.md#get-a-typed-result). |
| `signal`       | Pas d'annulation                            | Passez un `AbortSignal` de la requête ou d'un contrôleur d'abandon.                                                   |
Le [Budget](usage.md) peut également spécifier `maxTurnTokens`, un `store`, [`holdTtlMs`](usage.md#abandoned-reservations) ou `monthlyTokens` transactionnel au lieu de `limitTokens`. Sans identifiant de compte, une allocation par exécution suit la portée du propriétaire. Une allocation de démarrage couvre l'agent entier. Changer un identifiant de conversation ne réinitialise jamais un compte.

Ne jamais diffuser l'utilisateur JSON dans les options d'exécution. Dériver les permissions sur le serveur et faire appliquer l'accès à l'intérieur de chaque outil. Voir [changements d'autorisation](http.md#per-user-tool-permissions).

### Exécuter sans historique de conversation

```ts
const result = await agent.run('Summarize current stock', { threadId: null });
```

Omettre `threadId` pour démarrer un chat. Passez une carte d'identité existante pour la poursuivre. Passez `null` pour une demande sans fil. L'agent saute les verrous de conversation, lit et écrit. Les mêmes autorisations, les mêmes exigences de propriétaire, les mêmes limites et la même comptabilité d'utilisation s'appliquent toujours. Le résultat a `threadId: null` et la réponse omet `X-Thread-Id`. Les interruptions et les points de contrôle d'exécution nécessitent un fil. Une poignée de fil stockée conserve toujours sa propre identité.

## RunResult

Utilisez `turn.finishReason` pour réduire `RunResult`. Lors du succès, lisez la réponse de `turn.text`. Pour les objets terminaux spécifiques à une application, voir [réponses structurées](structured.md).

| Champ          | Contrat                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| `text`         | Réponse acceptée ou message d'échec en anglais                                                              |
| `runId`        | ID d'exécution côté serveur. Utilisez-le pour [récupération des points de contrôle](execution.md). |
| `output`       | Résultats validés sur un [typé](invocation.md#get-a-typed-result) rempli seulement |
| `threadId`     | ID tenté par cette exécution. Un premier tour échoué ne crée pas de conversation sauvegardée.                            |
| `usage`        | Cette exécution est `totalTokens` et USD `cost` (chaque fois nulle indépendamment), plus `calls` par inférence                   |
| `budget`       | Option après le règlement `limitTokens`, `usedTokens` et `remainingTokens`                              |
| `trace`        | Décisions de routage côté serveur, appels, revues et activité d'outil                                         |
| `errorCode`    | Code lisible par machine sur un tour raté. [Traduire dans votre application](http.md#translate-assistant-errors). |
| `toResponse()` | Répondez avec le [champs clients](http.md#share-one-agent) ou une erreur HTTP                       |
Lire `turn.usage.inputTokens` et `turn.usage.outputTokens` indépendamment. Un compte manquant sur n'importe quel appel fait ce côté du total `null`. Vérifiez `usageStatus` de chaque appel avant de traiter les totaux déclarés comme une facture complète.

## Finalisation et reprise

| FinishReason   | Valeur             | Que faire                                                                    |
| -------------- | ----------------- | ----------------------------------------------------------------------------- |
| Achevé      | `completed`       | Afficher la réponse et conserver l'ID                                          |
| Interruption    | `interrupted` | Afficher `turn.interrupt.summary`, conserver l'ID du thread et recueillir une décision explicite. |
| MaxSteps       | `max_steps`       | Demander des éclaircissements ou revoir la limite d'étape                                |
| BudgetExceeded | `budget_exceeded` | Vérifier les fonds restants avant une autre tentative                                  |
| Annulé      | `cancelled`       | Arrêter d'afficher les progrès et de rendre compte des travaux déjà effectués                    |
| Erreur          | `error`           | Vérifiez `errorCode`, p.ex. `thread_not_found`, `unavailable` ou `internal_error` |
Les parcours terminés et interrompus persistent dans leur état. Utilisez les touches idempotence pour écrire et [concilier les résultats incertains](confirmation.md#reconcile-an-uncertain-write). Une réserve rejetée peut ne pas avoir d'équilibre. Une défaillance de règlement conserve l'usage observé, mais ne peut confirmer un équilibre. Réconciliez-le avec votre stockage.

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

Chaque événement porte un ID de tentative (`runId`), un ID d'exécution racine (`rootRunId`), un `sequence` unique et un horodatage Unix en millisecondes (`timestamp`). Utilisez la séquence pour commander dans une tentative. Le flux conserve ces nombres, de sorte qu'un écart peut signifier un événement uniquement serveur. Une reprise commence une nouvelle tentative. Utilisez `usage.recorded.entry.runId` pour grouper les charges à travers les tentatives de la même course de contrôle. Dupliquer par `entry.id`. La comptabilité utilise le registre interne même lorsque l'observateur échoue ou que personne ne lit le flux.

Les messages non valides et les ID de thread malformés renvoient une erreur RunResult avant l'exécution. Dans ce cas, l'itérateur ne produit que `run.completed` et l'observateur du serveur ne reçoit aucun événement. Un ID inconnu bien formé entre l'exécution pour la recherche de stockage et émet les deux événements du cycle de vie.

L'exécution commence immédiatement. La consommation de `events` est facultative. Une exécution valide émet `run.started`, progress et finalement `run.completed` avec le même résultat que `result`. Inspectez sa raison d'achèvement même à l'achèvement. Si l'exécution rejette, l'itérateur et le résultat signalent l'échec. Passez un signal pour annuler. Ne transmettez jamais l'événement final complet au navigateur parce qu'il inclut le diagnostic du serveur.

## Observer une exécution

Passer `onEvent(event)` à `createAgent` avec `replies.onEvent` pour des plans de réponse personnalisés. Importer l'union en lecture seule discriminée `AgentEvent` à partir du même point d'entrée. Chaque exécution acceptée a un `runId` aléatoire. Concurrent fonctionne sur un agent partagé peut se croiser. Utilisez la paire `(runId, stepId)` pour corréler les progrès avec `turn.trace`.

| Événement | Signification |
| --- | --- |
| `run.started` | L'exécution est entrée. L'analyse HTTP et les vérifications de configuration sont en dehors de l'exécution. |
| `route.selected` | Difficulté minimale et niveau de modèle sélectionné. |
| `stage.started` / `stage.completed` | Une tentative de classification, de génération, d'examen ou de compactage. L'achèvement comprend l'état, les tokens déclarés et le modèle lorsqu'il est connu. |
| `review.completed` | L'étape d'examen relie son verdict à une génération ou un résumé via `targetStepId`. Une génération rejetée coûte toujours des tokens. |
| `tool.started` / `tool.completed` | Expédition locale après validation et examen. Comprend des outils de réponse intégrés. L'achèvement distingue complété, proposé, confirmation_obligatoire, rejeté, échoué et annulé. |
| `usage.recorded` | Serveur seulement. Une entrée d'utilisation immuable par appel de modèle tenté ou envoi d'outils. |
| `run.completed` | Un statut final après le règlement et toute histoire écrire, y compris les échecs et l'annulation. Comprend totalTokens et un code d'erreur stable lorsque disponible. |
`startedAt` est un temps Unix en millisecondes. `durationMs` mesure le temps écoulé. Le travail neigé peut référencer un outil de fermeture avec `parentStepId`. Utilisez `tool.completed.status` pour inspecter une action locale. Voir [confirmation et reprise](confirmation.md).

L'observateur ne reçoit que des métadonnées. Conserver les noms de modèles et d'outils sans renseignements personnels. Les arguments, le texte rapide, les sorties, les ID de thread, la portée et les détails d'exception restent hors des événements d'observateur. Les événements relatifs à l'avancement des travaux correspondent à `runStreamed()`. Le flux de confiance porte en outre un ID de thread au démarrage et un RunResult sur le succès ou un échec résolu. HTTP SSE conserve son propre format de fil. La réception des en-têtes n'implique pas l'achèvement.

Les rappels s'exécutent synchronement dans l'ordre des événements. Les promesses rendues ne sont pas attendues. Les échecs sont isolés. Utilisez un callback rapide et organisez une session d'audit durable à l'intérieur de la transaction commerciale si nécessaire. L'autorisation reste dans la politique et l'outil. Utilisez `turn.usage` pour la comptabilité. Un stade échoué sans utilisation signalée peut avoir zéro jeton observé.

### Signaler un tour sur le serveur

`summarizeRun(turn, imageUsage)` de `@agent-inside/core` renvoie `completedTools` (noms uniques en ordre de trace), `model` (dernière génération, ou null), `inputTokens` et `outputTokens`. Les appels supplémentaires optionnels fournissent les deux chiffres. Passer null pour un nombre inconnu et indéfini pour un appel manqué. Un nombre inconnu rend cette somme nulle. Ce rapport ne modifie jamais `turn.usage`, les coûts ou le règlement budgétaire. Gardez les noms d'outils côté serveur.

## Choisir la limite

| Point d'entrée               | Enregistrement des outils                                       | Admission                                                                         |
| ------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `createAgent`             | Utilisez le constructeur racine `tool` avec chaque adaptateur modèle. | `budget: { limitTokens }` ou [réservation spécifique au fournisseur](providers/README.md) |
| [`run(request)` et `runStreamed(request)`](http.md) | Servir JSON ou SSE | Authentifier et limiter la taille de la demande d'abord |
| `createAgent({ model, tools, request })` | Outils portables visés par `prepare`                        | `allow` fonctionne après validation et avant la préparation                              |
| `createAgent({ model, tools, replies })` | Lectures nominées pour texte, outils de terminal pour les réponses typées  | Indemnité symbolique ou réservation avec `maxOutputTokens`                           |
Les adaptateurs SDK acceptent les outils créés avec le constructeur racine `tool`. Pour un paramètre structuré, authentifiez et autorisez la demande avant d'appeler [`assistant.handle(request)`](http.md#return-an-http-response).

## Configuration TypeScript

L'entrée racine exécute des fournisseurs directs avec Core seul. Importez `aiSdk` de `@agent-inside/core/ai-sdk` pour envelopper un modèle SDK. Inclure les dépendances de développement correspondantes `@types/node` pour les types de nœud HTTP et Buffer. La première conversation est cochée avec TypeScript 5.9, `strict` et `NodeNext`.

Avec `exactOptionalPropertyTypes` également activé, AI SDK 6.0.220 signale des erreurs génériques de type d'outil dans son fichier de déclaration. Si votre projet le permet, `skipLibCheck` saute les vérifications de déclaration tout en conservant les vérifications de type sur votre application. L'entrée directe `/structured` évite la dépendance AI SDK et est testée avec des propriétés optionnelles exactes et des vérifications de déclaration complètes.

Le [carte des sources](../../sdk/typescript/core/src/README.md) relie les API publiques aux modules de routage, d'exécution, de contexte et de fournisseur.

Pour essayer la construction locale dans une application séparée, [emballer l'espace de travail principal](../../CONTRIBUTING.md#try-the-package-in-another-project).

## Périmètre de l’API publique

Commencez par `@agent-inside/core` pour les agents, les outils, les permissions, l'analyse des requêtes HTTP et les erreurs. Utilisez `/client` pour les requêtes du navigateur, `/provider` pour connecter un modèle et `/testing` pour vérifier les magasins d'applications.

| Tâche | Importation de |
| --- | --- |
| Associer des outils, générer un aperçu ou protéger les lectures | `/tools` |
| Données d'application typées de retour | [`/structured`](structured.md) |
| Conservez les transcriptions ou validez les points de contrôle | [`/context`, `/context/schema`](context.md) |
| Vérifiez un instantané d'autorisation vérifié avec `scopeGrant` | `@agent-inside/core` |
| Connectez un modèle spécifique SDK | `/cloudflare`, `/openrouter`, `/vercel`, `/ai-sdk` |
## Compatibilité avant la version 1.0

Le [guide contextuel](context.md) énumère les transcripts publics, les répondeurs et les aides au stockage. D'autres exportations de `/context` et `/context/schema` sont expérimentales. Les dossiers internes sont exclus des exportations de paquets. Les décisions détaillées de routage en `turn.trace` et la mise en page mensuelle du grand livre sont expérimentales. Utilisez `onEvent` pour les notifications de cycle de vie. Le format de thread versionné a un [contrat de stockage](execution.md) séparé.

Le [Rapports d'API](../../test/api/) énumère l'état de chaque point d'entrée.

## Choisir les paquets

Démarrez avec `@agent-inside/core`. Installez toutes les extensions à la même version exacte que Core.

| Intégration | Ajouter à Core | Dépendances supplémentaires |
| --- | --- | --- |
| MCP sur HTTP | [`@agent-inside/mcp`](mcp.md) | `zod@^4.5.4` |
| Tokens personnels ou OAuth | [`@agent-inside/auth`](../../sdk/typescript/auth/) | `@cloudflare/workers-oauth-provider@^1.4.2` pour Workers OAuth |
| OpenTelemetry | [`@agent-inside/otel`](../../sdk/typescript/otel/) | `@opentelemetry/api@^1.10.0` |
Pour une connexion directe Chat Completions, Core seul suffit. Vérifiez les importations que vous utilisez pour des dépendances supplémentaires.

| Importation de Core | Installer avec Core |
| --- | --- |
| Racine, `/client`, `/provider`, `/testing`, `/context`, `/structured` | Rien |
| `/tools`, `/context/schema`, `/cloudflare` | `zod@^4.5.4` |
| `/ai-sdk`, `/vercel` | `ai@^6.0.191` et `zod@^4.5.4` |
| `/openrouter` | AI SDK 6, Zod 4 et [pairs OpenRouter](providers/openrouter.md) |
Les schémas d'outils de l'API racine utilisent le schéma standard et le schéma standard JSON. Installez Zod 4 lorsque vos outils utilisent Zod.
