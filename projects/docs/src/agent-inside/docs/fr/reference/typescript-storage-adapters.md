---
title: "Adaptateurs de stockage (TypeScript)"
sourceRevision: 88255904c3414becd800c0ebca45124764d8ab9d0b6717d597d9bff3bb8ff981
---

Chaque fonction renvoie un objet implémentant l’interface [`ThreadStorage`](typescript-storage.md#threadstorage). Passez-le comme `storage` dans le deuxième argument de `agent.run()` pour enregistrer le dernier instantané de chaque fil.

| Stockage | Appel | Module d’importation |
| --- | --- | --- |
| Mémoire | [`memoryStorage()`](#memorystorage) | `@agent-inside/core` |
| Redis / Valkey | [`redisStorage(client, options?)`](#redisstorage) | `@agent-inside/core/redis` |
| Cloudflare Durable Objects | [`durableStorage(store, options?)`](#durablestorage) | `@agent-inside/core` |
| IndexedDB | [`webStorage(options?)`](#webstorage) | `@agent-inside/core` |

## Clés de stockage

Les trois adaptateurs à stockage externe acceptent un objet `options` facultatif de type `{ prefix?: string }`. La valeur par défaut est `{}`.

| Propriété `prefix` | Clé de stockage |
| --- | --- |
| Omise (`'agent-inside'` par défaut) | `agent-inside:<thread ID>` |
| `'user:U1'` | `user:U1:<thread ID>` |
| Chaîne vide `''` | `<thread ID>` |

Pour isoler les fils de chaque utilisateur, déduisez le préfixe de l’identité authentifiée dans votre application. Utilisez ce même préfixe pour recharger le fil.

## `memoryStorage()`

Cette fonction ne prend aucun argument. Chaque appel crée une nouvelle instance de `Map`. Réutilisez la même instance pour les conversations d’un utilisateur dans un même processus. Les données disparaissent à l’arrêt du processus.

## `redisStorage()`

Le premier argument, `client`, doit être un client `node-redis` connecté doté d’une méthode `eval(script, { keys, arguments })`. Le deuxième argument facultatif configure les [clés de stockage](#storage-keys).

```ts
import { redisStorage } from '@agent-inside/core/redis'

const storage = redisStorage(client, { prefix: 'user:U1' })
```

Lectures et écritures exécutent des scripts Lua. Connectez-vous à un serveur primaire accessible en écriture et autorisant les scripts. Voir l’[exemple Redis et Valkey](../../examples/storage/README.md#redis-and-valkey).

## `durableStorage()`

Le premier argument, `store`, est obligatoire. Dans un Durable Object, passez `ctx.storage` avec ses méthodes `get()` et `transaction()`. Le deuxième argument facultatif configure les [clés de stockage](#storage-keys).

```ts
import { durableStorage } from '@agent-inside/core'

const storage = durableStorage(ctx.storage)
```

L’adaptateur vérifie la version et applique la mise à jour dans une même transaction. Acheminez les requêtes d’un fil donné vers le [même Durable Object](../../examples/storage/README.md#cloudflare-durable-objects).

## `webStorage()`

Le premier argument facultatif configure les [clés de stockage](#storage-keys). L’adaptateur utilise le magasin d’objets `threads` dans la base IndexedDB `agent-inside:threads`. Si IndexedDB est absent, l’appel lève `Error: IndexedDB is unavailable`.

Les utilisateurs du navigateur peuvent lire et modifier les instantanés. Réservez cet adaptateur aux [démonstrations avec données synthétiques](../../examples/storage/README.md#browser-demos).
