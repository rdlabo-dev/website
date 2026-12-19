---
title: "Options d’exécution"
sourceRevision: 4e68b7ae64d684201fc4b00b5d31518e1b0f62492991e45326dc9323f43af296
---

Une recherche depuis un écran de réservation peut exiger un délai plus court qu’un rapport en arrière-plan. Fixez les limites de la requête en cours. Appliquez les [limites par utilisateur](usage.md#per-user-allowances) dans l’application. Voir l’[exemple avec vérification des types](invocation.mts) pour la configuration complète.

## Fixer des limites pour une exécution

```ts
const agent = createAgent({ model, tools });
const defaults = { instructions: 'Report exact counts.', onEvent: observe };

const turn = await agent.run(message, {
  ...defaults,
  limits: { maxSteps: 3, maxOutputTokens: 800 },
  budget: { accountId, limitTokens, usedTokens },
  signal: request.signal,
});
```

`limits` s’applique à un seul appel. `budget` gère le compte cumulé, les réservations et le règlement. `signal` permet l’annulation externe. Ne copiez jamais de JSON non fiable dans ces options. Déterminez le compte et les plafonds sur le serveur.

| Limite | Éléments comptabilisés |
| --- | --- |
| `maxToolOutputBytes` | Taille maximale en octets d’une réponse d’outil avant pagination. |
| `maxSteps` | Tentatives de génération, brouillons, corrections et nouvelles tentatives de transport compris. |
| `maxTokens` | Admission pour la classification, la génération, l’évaluation et le compactage. Zéro désactive le travail du modèle. La dernière réponse en cours peut dépasser le seuil et est facturée intégralement. |
| `maxOutputTokens` | Plafond du fournisseur par génération, résumés compris. Les transports directs personnalisés doivent déclarer et implémenter cette prise en charge. |
| `maxRetries` | Tentatives de reprise en cas d’échec de génération récupérable, une par défaut. Zéro désactive la reprise du transport. Les corrections issues de l’évaluation comptent toujours dans les étapes. |
| `timeoutMs` | Délai coopératif commençant avant la mise en file. La première échéance ou annulation de l’appelant prévaut. |

Tous les fournisseurs autorisent par défaut cinq tentatives de génération. Définissez `maxSteps: 0` pour éviter les appels au modèle. Le maximum est de 4 294 967 295. Si chaque lecture est proposée séparément, lire deux sources puis rédiger une réponse exige au moins trois tentatives de génération. Une correction peut consommer une tentative supplémentaire. Les lectures parallèles peuvent s’exécuter ensemble après évaluation individuelle. Ces évaluations sont séquentielles et consomment aussi des tokens.

Les plafonds de sortie et les délais sont des entiers positifs sûrs. Les délais doivent tenir dans un minuteur signé de 32 bits. Voir [lectures parallèles](execution.md) pour l’entier positif `maxParallelReads`. `maxToolOutputBytes` exige au moins 128 octets. Utilisez `limits.maxSteps` et `limits.maxTokens` par requête. Les limites mal placées sont refusées avant l’inférence. Une limite ne relève jamais une réservation inférieure. L’annulation ne peut pas annuler une écriture déjà effectuée. Le moteur attend la fin des opérations et le règlement même si un gestionnaire ignore le signal. Transmettez ce signal aux opérations en aval. Les requêtes de modèle indépendantes dans les outils applicatifs ne sont pas comptabilisées par le moteur.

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
