---
title: "Options d’exécution"
sourceRevision: 0486cc8f75bd70a0a9d2add5c9304489c26b2c23a17672568ec9539f9e1ba2c2
---

Une recherche depuis l’écran de réservation peut nécessiter un délai plus court que la production d’un rapport en arrière-plan. Définissez les valeurs par défaut sur l’agent et réduisez les délais pour cet écran. Consultez [l’exemple avec vérification des types](invocation.mts) pour la configuration complète.

## Définir les plafonds et les réduire par requête

```ts
const agent = createAgent({
  model,
  tools,
  limits: { maxSteps: 5, maxTokens: 10000, maxRetries: 1, timeoutMs: 30000 },
});

const turn = await agent.run(message, {
  limits: { maxSteps: 3, maxOutputTokens: 800 },
  budget: { accountId, limitTokens, usedTokens },
  signal: request.signal,
});
```

`limits` s'applique à une invocation. Chaque champ utilise la valeur configurée plus serrée. `budget` possède un compte cumulatif, des réservations et un règlement. `signal` permet l'annulation externe. Ne jamais copier JSON sans confiance dans ces options. Dériver le compte et les plafonds sur le serveur.

| Limite | Ce que ça compte |
| --- | --- |
| `maxSteps` | Les tentatives de génération, y compris les ébauches, les corrections et les relevés de transport. |
| `maxTokens` | L'admission à travers la classification, la génération, l'examen et le compactage. Zéro désactive le travail modèle. La dernière réponse en cours peut franchir le seuil et est facturée en entier. |
| `maxOutputTokens` | Les transports directs personnalisés doivent déclarer et mettre en œuvre le support. |
| `maxRetries` | Les tentatives de récupération à travers les échecs de génération rétryable, par défaut. Zéro désactive la récupération de transport. |
| `timeoutMs` | Date limite coopérative commençant avant la file d'attente. La première date limite ou l'annulation de l'appelant gagne. |
Pour comparer les fournisseurs, définissez le même `maxSteps` explicite. Les quotas de génération par défaut varient selon le chemin d'exécution. Un workflow qui lit deux sources puis écrit une réponse nécessite au moins trois générations de tentatives si chaque lecture est proposée séparément. Une correction peut consommer une autre tentative. Les lectures parallèles peuvent s'exécuter simultanément après des examens individuels. Ces revues fonctionnent séquentiellement et consomment également des tokens.

Étapes, bouchons de sortie et timeouts sont des entiers sûrs positifs. Les temps d'attente doivent correspondre à une minuterie signée 32 bits. Voir [lectures parallèles](execution.md) pour l'entier positif `maxParallelReads`. D'autres limites permettent zéro. Utilisez `limits.maxSteps` et `limits.maxTokens` au démarrage ou par requête. Les limites erronées sont rejetées avant inférence. Une limite n'augmente jamais une réserve plus petite. L'annulation ne peut pas faire reculer un écrit. L'exécution attend un travail et un règlement exceptionnels, même lorsqu'un gestionnaire ignore le signal. Passer le signal aux opérations en aval. Les demandes de modèle non liées à l'intérieur des outils d'application sont à l'extérieur du compteur d'exécution.

## Obtenir un résultat typé

```ts
const output = z.object({
  wines: z.array(z.object({ name: z.string(), remaining: z.number() })),
});

const turn = await agent.run('Which wines are low?', { output });
if (turn.finishReason === 'completed') {
  for (const wine of turn.output.wines) console.log(wine.name, wine.remaining);
}
```

Le même schéma fonctionne avec `thread.run` et les deux méthodes `runStreamed`. Checkpointed runs accepte le texte seulement. L'approbation seule supporte la sortie typée. Utilisez un validateur de schéma standard de confiance avec un convertisseur d'entrée standard JSON Schema pour le projet 2020-12. Zod 4.5.4 et plus tard dans la ligne 4.x fournissent les deux. Avec Valibot, passez `output: toStandardJsonSchema(schema)` de `@valibot/to-json-schema`. Un convertisseur manquant échoue avant tout appel de modèle.

Les entrées d'outils utilisent le même contrat. Fournir un schéma d'objet et garder les arguments transformés en forme d'objet. Le chat et le MCP annoncent les champs avant la transformation. Le gestionnaire reçoit des valeurs validées. Par exemple, `inputSchema: toStandardJsonSchema(v.strictObject({ sku: v.string() }))` rejette les champs supplémentaires. Utilisez des transformations déterministes car une action confirmée valide à nouveau l'entrée stockée avant l’exécution. L'exécution fournit le schéma au modèle, valide le JSON avant l'examen et ne retourne que la valeur analysée acceptée. Les candidats invalides consomment des tentatives de génération. Il n'y a pas de sortie partielle en cas d'échec. La validation d'Async et les transformations s'effectuent avant l'examen, donc gardez-les libres des effets secondaires. L'examen sémantique vérifie le candidat du modèle par rapport à la preuve. Votre application possède toute transformation.

Un RunResult typé conserve le texte brut et la sortie parsée sur le serveur. Au succès, sélectionnez explicitement le corps public JSON. La même règle s'applique au résultat final d'une exécution en streaming.

```ts
if (turn.finishReason === 'completed') {
  return turn.toResponse({ serialize: ({ wines }) => ({ count: wines.length }) });
}
return turn.toResponse();
```

Retour JSON synchrone de `serialize`. Attendre tout travail d'async avant d'appeler `toResponse()`. La valeur sélectionnée se trouve dans `data`. L'exécution ajoute la comptabilité publique et l'ID thread dans `meta`. Texte ordinaire, erreurs et interruptions conservent leurs réponses par défaut. Demandez aux gestionnaires d'utiliser la projection de réponse configurée. Toutes les projections doivent renvoyer des valeurs JSON claires. Les champs d'objet non définis sont omis. Les données de réponse elles-mêmes et les entrées de tableau doivent être définies. Convertir les dates en chaînes de caractères explicitement. Pour les opérations de terminal définies par application, utilisez [réponses structurées](structured.md).

Pour un [chat Action](conversations.md#actions-and-existing-tools) avec un schéma `output`, retournez la correspondance JSON de la fonction `reply` de l'outil, par exemple `reply: result => JSON.stringify({ remaining: result.quantity })`. L'exécution valide directement ce texte.

## Observer un cycle de vie

`stage.completed` signale chaque tentative de modèle. `tool.completed.status` distingue défaillance et confirmation. Une pause se termine par un événement `run.completed` dont le statut est `interrupted`. Seul le RunResult de confiance et sa projection HTTP contiennent l'interruption. Voir [les événements](api.md#observing-a-run).

### Décisions avant exécution

Le serveur `onEvent` reçoit `tool.rejected` une fois par lot de proposition rejeté, avec un ID d'exécution et une raison seulement. Les raisons sont notamment l'absence d'outils, l'invalidité des arguments, les appels multiples, le rejet d'un examen et l'épuisement du budget. Aucun nom ou input n'est exposé aux clients. Un échec après l’exécution utilise `tool.completed` à la place. Une tentative ratée sans nombre fiable a `usageStatus: 'unknown'` dans `turn.usage.calls`. Un compte partiel est une limite inférieure. Un nombre manquant contribue zéro au total sans impliquer une demande gratuite. Les totaux comprennent les relevés et les estimations explicites de l'adaptateur. Voir [sources d'utilisation et de coûts](usage.md#read-the-provenance-of-a-charge).

## Déléguer une recherche publique

`asTool` permet à un parent de poser une question séparée à un agent en lecture seule. Importez-la à partir de `@agent-inside/core`.

```ts
const inventory = createAgent({ model, tools: { stock } });
const concierge = createAgent({
  model,
  tools: { inventory: asTool(inventory, { description: 'Look up public stock by SKU' }) },
});
```

Utilisez des outils de lecture publics explicites qui ne nécessitent aucun service privé. L'enfant reçoit le message sélectionné et le signal d'annulation du parent. Il ne reçoit aucune conversation, pièces jointes, lettres d'identité ou contexte d'application.

Le parent se réserve et règle l'utilisation une fois. Chaque tentative d'enfant conserve ses propres identifiants de charge et signale ses identifiants parent et racine à l'observateur. Le jeton plus serré et les limites de délai s'appliquent. Les allocations d'expédition comprennent les outils pour enfants. Des séances contenant une délégation sérialisent des lectures et permettent au plus trois invocations d'enfants au total, un niveau profond. L'enfant ne peut avoir son propre budget, son propre permis, son propre historique ou son propre stockage. L'exécution durable et l'obligation d'un MCP autonome rejettent ces délégations.

### Déléguer une action à approuver

Laissez un enfant proposer des arguments pour une action portable unique. Le parent possède l'approbation durable. Les deux catalogues doivent utiliser le même nom d'action.

```ts
const stock = createAgent({ model, tools: { reserve } });
const parent = createAgent({
  model,
  tools: { reserve: asTool(stock, { action: 'reserve', description: 'Reserve stock' }) },
  storage: { conversations },
  execution: { interrupts: true, version: 'stock-v1' },
});
const thread = parent.startThread({ scope: [userId] });
const result = await thread.run('Reserve one bottle of red');
```

Utilisez un stockage partagé avec `withLock`. Définissez `approval: 'required'` et fournissez un `preview` avec une révision, un résumé et des modifications. Seule une décision humaine sur l'opération stockée peut autoriser un enfant à écrire. Pour un parent authentifié, inclure `permissions` dans les options de délégation. L'enfant ne reçoit aucun service parental, y compris au moment du curriculum vitae et de la réconciliation. N'utilisez que des actions dont les gestionnaires peuvent vérifier leur cible sans ces services.

Afficher la confirmation à l'utilisateur et [reprendre le thread parent](execution.md) avec leur décision. Un nouveau Worker peut rouvrir ce fil avec la même identité. Il revérifie l'accès et la commande exacte avant de réclamer l'écriture. Aucun modèle ne fonctionne à la reprise. Utilisez la clé idempotence et implémentez `reconcile` pour des résultats incertains. Modifier la version d'exécution parentale chaque fois que le contrat d'enfant change. Ce mode exclut les points de contrôle, la délégation imbriquée et la liaison MCP.

### Délégation et outils partagés

Garder les outils d'affaires dans une carte partagée. Ajouter `asTool()` seulement à la copie de l'agent. `bindTools` et MCP rejettent les délégués parce qu'ils ont besoin d'un jeu parent.

```ts
const tools = { stock };
const agent = createAgent({ model, tools: { ...tools, wine: asTool(wineAgent, { description: 'Search wines' }) } });
const mcp = createMcpServer({ name: 'inventory', version: '1', tools });
```

Le `run.completed` de l'enfant indique sa raison d'être. L'outil parent rapporte `failed`, `cancelled`, `max_steps` ou `budget_exceeded` pour les délégations défaillantes. Les messages d'exception restent privés.
