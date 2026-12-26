---
title: "Adaptateurs de stockage (Python)"
sourceRevision: c18532c4d554298842bab6e34a1049cf6a946ab0e115988fb93f26f878fd3c98
---

Chaque fonction renvoie un objet implémentant le protocole [`ThreadStorage`](python-storage.md#threadstorage). Passez-le comme `storage` à `agent.run()` pour enregistrer le dernier instantané de chaque fil.

| Stockage | Appel | Module d’importation |
| --- | --- | --- |
| Mémoire | [`memory_storage()`](#memory_storage) | `agent_inside` |
| Redis / Valkey | [`redis_storage(client, *, prefix="agent-inside")`](#redis_storage) | `agent_inside.redis` |

## `memory_storage()`

Cette fonction ne prend aucun argument. Chaque appel crée un stockage indépendant. Réutilisez la même instance pour les conversations d’un utilisateur dans une même boucle d’événements. Les données disparaissent à l’arrêt du processus.

```python
from agent_inside import memory_storage

storage = memory_storage()
```

## `redis_storage()`

| Argument | Type | Obligatoire | Valeur par défaut |
| --- | --- | --- | --- |
| `client` | Client doté d’une méthode `eval(script, numkeys, *keys_and_args)` asynchrone | Oui | — |
| `prefix` | `str`, argument nommé uniquement | Non | `"agent-inside"` |

Lectures et écritures exécutent des scripts Lua. Connectez un client `redis.asyncio` à un serveur primaire accessible en écriture et autorisant les scripts.

```python
from agent_inside.redis import redis_storage

storage = redis_storage(client, prefix="user:U1")
```

Pour isoler les fils de chaque utilisateur, déduisez le préfixe de l’identité authentifiée dans votre application. Utilisez ce même préfixe pour recharger le fil.

| Argument `prefix` | Clé de stockage |
| --- | --- |
| Omis | `agent-inside:<thread ID>` |
| `"user:U1"` | `user:U1:<thread ID>` |
| Chaîne vide `""` | `<thread ID>` |

Voir l’[exemple Redis et Valkey](../../examples/storage/README.md#redis-and-valkey) pour créer le client et configurer le stockage.
