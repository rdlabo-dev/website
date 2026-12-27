---
title: "Référence de l’API MCP (TypeScript)"
sourceRevision: c1c1928c0541787f396f9cbfe5f553d55414d099678def2d694a42b836c5da94
---

## Accès des clients MCP

Le SDK vérifie [`enabled`](typescript-tools.md#access-control-and-visibility) lorsqu’il dresse la liste des outils, puis avant leur exécution. Impossible d’appeler un outil masqué par son nom. L’hôte gère l’[autorisation](../typescript/authorization.md) à chaque requête. Les lectures n’appellent jamais la fabrique de stockage.

Si une consultation renvoie un tableau, les clients MCP 2026-07-28 le reçoivent directement.

### Autoriser l’exécution immédiate

L’[outil de modification d’une réservation](../typescript/approval.md#ask-for-approval-before-running-a-tool) exige une révision approuvée. Ne désactivez l’approbation que pour les gestionnaires qui acceptent les écritures sans révision. L’hôte peut utiliser l’identifiant `actionId` géré par le SDK pour rechercher un reçu. Les clients MCP ne reçoivent pas cet identifiant. Si toutes les modifications exposées par le serveur peuvent s’exécuter immédiatement, définissez `preview: false` lors de l’enregistrement et omettez `approve`. Conservez la fabrique de stockage par périmètre pour suivre les écritures. Les clients ne peuvent pas définir cette option via les arguments des outils.

## createMcpServer

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `name` | string | Oui | — | Nom du serveur. |
| `version` | string | Oui | — | Version du serveur. |
| `title` | string | Non | — | Nom affiché du serveur. |
| `description` | string | Non | — | Décrivez les services du serveur. |
| `icons` | Liste de `Icon`  | Non | — | Chaque icône requiert `src` et peut inclure `mimeType`, `sizes` et `theme`. |
| `websiteUrl` | string | Non | — | Site du serveur, exposé sous `websiteUrl`. |
| `tools` | Table d’outils nommés | Oui | — | Définir `enabled` sur chaque outil. |
| `instructions` | string | Non | — | Indiquez aux clients comment utiliser ce serveur. |
| `toolOptions` | Correspondance par nom d’outil | Non | — | Personnalisez la présentation d’un outil au client et la demande de saisie. |
| `configure` | Fonction | Non | — | Enregistrez ressources, prompts et complétions sur le `McpServer` officiel. |
| `extensions` | Liste | Non | — | Installez des extensions du SDK officiel. |
| `subscriptions` | Bus d’événements | Non | — | Diffusez les changements aux clients à l’écoute via un bus partagé. |
| `cacheHints` | Correspondance par méthode | Non | — | Indiquez la durée de validité et les règles de partage des résultats pouvant être mis en cache. |
| `requestStateKey` | `Uint8Array` ou chaîne | Non | Aléatoire par instance de serveur | Partagez un secret entre les réplicas qui traitent la même demande de saisie. |
| `streaming` | Booléen | Non | `false` | Définissez `true` pour autoriser les notifications intermédiaires via SSE avec MCP 2026-07-28. Les appels simples peuvent renvoyer du JSON. Par défaut, seul le résultat final est envoyé. Les flux d’abonnement utilisent toujours SSE. |
| `logger` | [Enregistreur](logging.md) | Non | Aucune | Consigner les appels et les tours. |
| `storage` | Fonction | Quand un outil définit `preview` | Aucune | Associez le contexte actuel au [stockage du fil](../typescript/storage.md). |
| `preview` | Booléen | Non | `true` | Règle d’approbation de l’hôte. |
| `approve` | Fonction | Actions avec aperçu | Aucune | Reçoit une proposition en attente incluant `threadId` et `context`. Renvoyez un booléen directement ou de façon asynchrone. Omettez cette option pour les écritures immédiates. |

Les champs de `name` à `websiteUrl` identifient le serveur. Les clients MCP 2026-07-28 les reçoivent dans `_meta["io.modelcontextprotocol/serverInfo"]`. Les clients utilisant l’ancienne procédure d’initialisation reçoivent `serverInfo` dans le résultat de `initialize`.

Un client qui [ignore la découverte](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle) en fixant la version du protocole doit disposer des capacités et instructions du serveur en cache ou envoyer une requête `server/discover` pour les récupérer. L’identité du serveur dans les métadonnées de la réponse ne les inclut pas.

## Personnaliser un outil pour MCP

Passez `toolOptions` avec `tools`. Utilisez le nom enregistré comme clé.

```ts
const toolOptions = {
  tables: {
    title: 'Available tables',
    annotations: { openWorldHint: false },
  },
}
```

- `title`, `icons`, `annotations` et `_meta` décrivent l’outil dans `tools/list`. Agent Inside déduit `readOnlyHint` de l’outil et rejette les valeurs contradictoires. Les annotations n’accordent jamais l’accès.
- `requestInput` reçoit `mcpReq` du SDK officiel avant l’exécution. Renvoyez `InputRequiredResult` pour demander des racines, un échantillonnage ou une saisie. Renvoyez `undefined` pour continuer. Ne faites confiance ni aux réponses ni à l’état retransmis. Seul le rappel `approve` de l’hôte peut approuver une modification en attente.
- `content` reçoit une copie du résultat validé. Renvoyez des blocs de contenu MCP comme du texte, des images, de l’audio, des liens vers des ressources ou des ressources intégrées. Le résultat original reste disponible sous `structuredContent`. Si le rendu lève une exception, le client reçoit le texte JSON par défaut et le résultat de l’opération.

## Protéger l’état de la requête

Pour les [requêtes en plusieurs tours](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr) arrivant au gestionnaire via `handle()`, Agent Inside signe automatiquement `requestState` à l’envoi et le vérifie au retour. Dans `requestInput`, lisez la valeur vérifiée avec `req.requestState()`. Les clients peuvent lire l’état signé. N’y mettez aucun secret. Revérifiez l’identité et les droits de l’appelant à chaque tour.

L’état expire au bout de 10 minutes. Toute modification de la valeur, de la cible ou d’un argument entraîne `-32602` avant l’exécution de l’outil. Pour poursuivre après un redémarrage ou sur un autre réplica, utilisez le même nom de serveur et le même secret dans `requestStateKey` (au moins 32 octets aléatoires). Les deux SDK ont des formats de transmission différents. Dirigez donc tous les tours vers le même langage.

Deux cas échappent à cette protection automatique.

- `register()` ajoute des outils au `McpServer` de l’hôte sans installer la protection de l’état de requête. L’hôte doit configurer `requestState.verify` et signer l’état sortant avec le codec correspondant. Définir `requestStateKey` sur `createMcpServer()` n’a aucun effet sur le serveur de l’hôte.
- Le middleware des extensions enregistrées avec `ctx.use()` s’exécute avant la vérification. S’il répond sans appeler `next()`, l’extension doit vérifier tout `requestState` entrant utilisé et signer tout état renvoyé.

## Ajouter des capacités au serveur

Le SDK appelle `configure` sur chaque nouveau serveur créé par `handle()` et lors d’un appel à `register()`. N’enregistrez que les capacités accessibles à l’appelant. Les vérifications `enabled` des outils Agent Inside ne couvrent pas les ressources ou prompts que vous enregistrez vous-même.

Utilisez `configure` pour les méthodes d’enregistrement de haut niveau officielles de `McpServer`. Les extensions peuvent aussi enregistrer des outils natifs via `ctx.mcp.registerTool()`. Contrôlez vous-même l’accès à ces outils.

Pour les notifications de changement, passez une instance de `InMemoryServerEventBus` à `subscriptions` et publiez les événements sur cette instance. Limitez le bus aux appelants autorisés à voir les mêmes événements. Lors du réglage de `cacheHints`, gardez privés les résultats propres à chaque appelant.

L’adaptateur HTTP ne confirme que les types de notification pris en charge et demandés par le client. Les anciennes connexions n’annoncent pas d’abonnements et ne reçoivent pas d’indications de cache.

Voir les [tests du protocole](../../test/protocol.mjs) pour une ressource de menu, un prompt, une complétion d’argument et un abonnement.

## Traiter les requêtes et enregistrer les outils

Pour les outils vérifiant les droits, incluez `context` dans le deuxième argument des deux méthodes. Authentifiez l’utilisateur à chaque requête adressée à `handle()`. La méthode `register()` détermine les outils exposés lors de l’enregistrement. Réenregistrez-les si l’utilisateur ou le périmètre des droits change.

| Méthode | Argument obligatoire | Valeur de retour |
| --- | --- | --- |
| `handle(request, { context })` | Fetch `request` | `Promise<Response>` |
| `register(server, { context })` | `server` MCP existant | `McpServer` enregistré |

Les saisies supplémentaires exigent MCP 2026-07-28 ou ultérieur pour `handle()` et `register()`. Si `requestInput` demande une saisie à un ancien client, l’outil renvoie `isError: true` sans contacter le client ni s’exécuter. Les clients modernes sans la capacité demandée reçoivent l’erreur JSON-RPC `-32021`.

- [Référence TypeScript](@agent-inside.mcp.md#createmcpserver)
- [Tests d’enregistrement](../../test/mcp-read.mjs)
