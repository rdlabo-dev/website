---
title: "Conversations"
sourceRevision: ede6a13742be877dbc07755befc5666e8dd1647e22d347124bedb609bba4c19b
---

La question « Et pour six ? » s’appuie sur [la première vérification de disponibilité](README.md#ask-about-a-table). Regroupez ces tours de conversation, même s’ils arrivent dans des requêtes HTTP distinctes.

### Poursuivre un fil

Utilisez une référence dans un CLI, ou conservez simplement l'ID dans une session de serveur. Les deux routes utilisent la même file d'attente d'exécution et l'historique. Un `agent.run(message)` autonome crée un nouveau thread et retourne son ID.

```js
const thread = agent.startThread();
const first = await thread.run('A table for four tonight?');
if (first.finishReason === 'completed') {
  const resumed = agent.resumeThread(first.threadId);
  await resumed.run('For six?');
  await agent.run('And for five?', { threadId: first.threadId });
}
```

Lors de la configuration de `storage.conversations`, fournissez un principal authentifié ou une portée de confiance. Sur un serveur partagé, passez `{ scope: [tenantId, userId] }` aux deux usines ou directement à `agent.run`. Gardez les poignées privées. Reliez les `context`, `allowedTools`, `budget` et `signal` actuels à chaque exécution. Un ID inconnu ou une portée incorrecte renvoie `thread_not_found` avant inférence. [Exemple HTTP](http.md#share-one-agent)

### Enregistrer durablement une conversation

Par défaut, l'agent conserve en mémoire les 100 chats enregistrés les plus récents. Pour modifier la capacité, importez `memoryThreadStore` depuis le paquet racine et définissez `storage: { conversations: memoryThreadStore(500) }`. Cela limite le nombre de chat, pas les octets ou les comptes de facturation. Un redémarrage efface l'historique local. Un ID expulsé renvoie `thread_not_found` avant inférence.

Pour le jeu de persistance `storage.conversations` à un `ThreadStore` avec `load(key)` et `save(key, snapshot)`. Traiter la clé comme opaque et maintenir la chaîne opaque, y compris les points de contrôle. Exécute le partage d'un objet de magasin et la clé sérialise dans un isolat. Dans l'ensemble des Workers, implémentez `ThreadStore.withLock` sur chaque instance partageant le même magasin de sauvegarde. Par exemple, un stockage soutenu par un service avec une serrure exclusive clé peut lui déléguer.

```ts
const conversations: ThreadStore = {
  load: (key) => db.load(key),
  save: (key, snapshot) => db.save(key, snapshot),
  withLock: (key, work) => locks.exclusive(key, work),
};
```

Vérifier un `ThreadStore` ou `BudgetStore` personnalisé avec les aides de conformité de `@agent-inside/core/testing` :

```ts
import { testThreadStore, testBudgetStore } from '@agent-inside/core/testing';

await testThreadStore(() => createMyThreadStore(), { requireLock: true });
await testBudgetStore(() => createMyBudgetStore());
```

Utilisez un stockage de test isolé. Ces vérifications écrivent des enregistrements synthétiques et exercent une instance de magasin. Testez la coordination entre les Workers séparément. Voir [Magasiner les recettes](store-recipes.md) pour un exemple SQLite et PostgreSQL, Cloudflare D1 et Redis options de persistance.

Le verrouillage en option couvre le chargement, l'inférence, les appels d'outils et l'enregistrement. Utilisez toute la clé opaque. Tenez l'exclusivité jusqu'à ce que le callback se règle, retournez son résultat et relâchez même en cas d'échec. Renouveler les baux par de longs tours. Ne laissez jamais une base de données réessayer le rappel après un conflit. Il a peut-être déjà écrit à un autre service. Sans serrure partagée, des Workers distincts peuvent écraser les mises à jour de l'autre. Appliquer la rétention dans le magasin.

Essayez un redémarrage localement. Enregistrer cela sous `resume.mjs` dans le répertoire de paquets et exécuter `node resume.mjs` après [configuration hors ligne](../../README.md#try-it-offline). Il crée un répertoire temporaire privé et le supprime après la démo.

```js
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { fileThreads } from './examples/typescript/file-threads.mjs';
import { tools } from './examples/typescript/support/inventory.mjs';
import { localProvider as provider } from './examples/typescript/support/local-provider.mjs';

const dir = await mkdtemp(join(tmpdir(), 'stock-'));
async function connect() {
  return createAgent({ model: aiSdk(provider), tools, storage: { conversations: await fileThreads(dir) } });
}
try {
  const first = await (await connect()).run('red', { scope: ['local'] });
  const restarted = await connect();
  const next = await restarted.run('blue', { scope: ['local'], threadId: first.threadId });
  console.log(next.finishReason, next.threadId === first.threadId);
} finally {
  await rm(dir, { recursive: true, force: true });
}
```

Attendez `completed true`. Le [Magasin de fichiers Node](../../examples/typescript/file-threads.mjs) utilise le remplacement de fichiers atomiques avec un auteur et une chaîne d'instantanés en version. Il stocke le texte clair. Pour la production, contrôlez la rétention, protégez les données stockées et coordonnez les auteurs à travers les processus. Persist [Utilisation](usage.md) séparément.

### Actions et outils existants

[Migrer les gestionnaires SDK](tool-migration.md) au constructeur Core. Utilisez un [une conversation durable](confirmation.md) pour l'approbation humaine. Une approbation ne s'applique qu'à la version affichée de l'opération.

Supposons que le restaurant laisse également le personnel réserver des bouteilles. Commencez par votre `model` existant, une lecture `stock` et le service d'inventaire pour l'utilisateur connecté. Importer `createAgent`, `tool` et `ToolKind` de `@agent-inside/core` et `z` de `zod`. Ajouter `reserve` à côté de `stock`. La clé fournit le nom de l'outil. `ToolKind.Read`, `ToolKind.Proposal` et `ToolKind.Action` sont les mêmes valeurs que `'read'`, `'proposal'` et `'action'`. Utilisez `ToolKind.Proposal` sans gestionnaire d'exécution pour préparer un brouillon. Chat renvoie `Proposal prepared. No action taken.` Pour écrire, vérifiez une confirmation authentifiée par rapport aux arguments exacts. L'hôte possède l'autorisation, l'expiration du reçu et l'idempotence.

```js
const reserve = tool({
  kind: ToolKind.Action,
  description: 'Reserve bottles',
  inputSchema: z.strictObject({ sku: z.string(), quantity: z.number().int().positive() }),
  outputSchema: z.object({ quantity: z.int().nonnegative() }),
  approval: 'required',
  async preview({ sku, quantity }) {
    const stock = await inventory.find(user, sku);
    if (!stock || quantity > stock.available) throw new Error('Insufficient stock');
    return {
      revision: stock.version,
      summary: `Reserve ${quantity} bottles of ${sku}?`,
      changes: { available: { before: stock.available, after: stock.available - quantity } },
    };
  },
  execute: (args, { idempotencyKey, expectedVersion }) =>
    inventory.reserveOnce(user, args, { idempotencyKey, expectedVersion }),
  toModelOutput: result => ({ quantity: result.quantity }),
  reply: result => `Reserved. ${result.quantity} bottles remain.`,
});
const agent = createAgent({ model, tools: { stock, reserve } });
```

Une action termine le tour. Après que `execute` ait réussi, l'exécution renvoie `Action completed.` ou la chaîne de `reply(result)`. Sélectionnez uniquement les données publiques pour ce texte. Aucun appel de modèle ne suit l'action.

L'exemple ci-dessus renvoie `Confirmation required. No action taken.` jusqu'à ce que vous [activer les interruptions avec un stockage de verrouillage](confirmation.md). Lors de l'approbation, l'exécution vérifie à nouveau l'aperçu avant d'exécuter l'écriture. Utilisez [outils terminaux structurés](structured.md) pour les réponses typées.

Définir les outils d'application avec `tool` de `@agent-inside/core`. L'adaptateur rejette les gestionnaires SDK locaux et les outils fournisseurs qui nécessitent l'approbation SDK.

Retourne une valeur séparée pour chaque lecture simultanée. Si un gestionnaire d'async réutilise un tampon mutable, copiez son contenu avant de le résoudre. Un autre gestionnaire peut écraser le tampon avant que l'exécution ne reçoive le résultat. Pour les lectures parallèles du modèle, Core rejette la réutilisation du même objet résultat de haut niveau lorsque l'une ou l'autre lecture est asynchrone. Cette vérification ne permet pas de détecter les tampons imbriqués partagés. Copiez-les aussi, par exemple avec `return structuredClone(buffer)` avant de résoudre.

Revenez de la lecture de JSON. Les dates deviennent des chaînes ISO UTC dans la rétroaction du modèle et l'historique sauvegardé. Projet d'objets avec des méthodes personnalisées `toJSON` dans les champs publics vous-même. Un wrapper de lecture public sur l'adaptateur AI SDK peut renvoyer `undefined` de `retain` pour omettre l'appel et son résultat de l’historique future. Cela expose toujours le résultat au modèle actuel et conserve toute référence d'hôte séparée.

### Résultats de la conversation

`run` se résout à un `RunResult`. L'agent et le thread exposent également `runStreamed` pour les événements de progression. L'événement final et la promesse de résultat partagent le même tour. Ces événements décrivent l'exécution, pas les deltas tokens.

```js
const { events, result } = thread.runStreamed('Check again');
for await (const event of events) console.log(event.type);
const turn = await result;
if (turn.finishReason === 'completed') console.log(turn.text);
else console.error(turn.errorCode, turn.text);
```

`text` est la réponse ou un message d'erreur en anglais. Seul un tour achevé fait avancer l’historique. Vérifiez `finishReason` avant d'afficher la réponse. Une configuration non valide peut être lancée. Inspectez `usage.totalTokens`, `usage.cost` et `usage.calls` pour cette exécution, `budget` pour le solde du compte et `trace` pour les choix de modèles, avis et appels d'outils. Utilisez `toResponse()` pour le client JSON. Voir [réponses structurées](screen.md#structured-replies-in-the-restaurant-app) pour les outils de terminal typés et la diffusion de l'écran.
