---
title: "Outils (TypeScript)"
sourceRevision: d1541c4dfd61cc8d988aac79928b239065b7cdd8ac29dc40ef607b7e13d381ea
---

Un outil est une fonction de l’application avec une description et des schémas d’entrée et de sortie. Prenons `tables`, qui vérifie les disponibilités.

```ts id=tools-define-tables
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
```

<!-- text=tools-overview -->
Ce guide présente les propriétés passées à `tool()` et explique comment étendre et tester l’outil obtenu.

## Anatomie d’un outil

<!-- text=tools-schema -->
TypeScript déduit les types d’arguments et de retour de `tables` à partir des schémas passés à `tool()`. Ici, `guests` est un `number` et la fonction renvoie un `Promise<string[]>`.

<!-- text=tools-definition -->
| Propriété | Rôle | Exemple dans `tables` |
| --- | --- | --- |
| `description` | Décrire l’outil aux modèles de chat et clients MCP | « Vérifier les disponibilités de ce soir » |
| `enabled` | Définir la disponibilité avec un booléen ou une fonction | `true` autorise tout le monde à vérifier les disponibilités |
| `inputSchema` | Valider les arguments avant exécution | Exiger un entier positif pour `guests` |
| `outputSchema` | Valider la valeur de retour | Attendre un tableau de chaînes horaires. Un tableau vide `[]` est valide si aucune table n’est libre |
| `execute` | Exécuter l’opération avec les arguments validés | Renvoyer `19:00` et `20:00` pour quatre, seulement `20:00` pour six |

## Étendre un outil

### 1. Réutiliser une fonction existante

Supposons que l’écran de recherche utilise déjà `findTables`. Dupliquer les règles dans l’outil obligerait à modifier deux endroits à chaque changement d’horaires ou de capacité maximale.

```ts id=tools-find-tables
function findTables(guests: number) {
  if (guests > 6) {
    return []
  }
  return guests <= 4 ? ['19:00', '20:00'] : ['20:00']
}
```

Dans `tables`, remplacez la logique de disponibilité par un appel à `findTables`.

```diff id=tools-reuse-function
- execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
+ execute: ({ guests }) => findTables(guests),
```

### 2. Transmettre les données de l’application via `context`

« Avez-vous une table pour quatre ce soir ? » indique le nombre de convives. L’application décide si l’utilisateur peut consulter les disponibilités. Passez le nombre à `tables` et les informations de l’utilisateur authentifié séparément via `context`.

Définissez un type `Context` pour l’identifiant et les droits de l’utilisateur connecté. Annotez explicitement `context` pour détecter à la vérification des types les identifiants manquants ou les permissions mal orthographiées.

```ts id=tools-context
type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = {
  userId: 'U1',
  permission: 'readonly',
}
```

### 3. Contrôler l’accès avec `enabled`

Si `enabled` vaut `true`, même les utilisateurs avec la permission `none` peuvent consulter les disponibilités. Fournissez une fonction vérifiant le droit de lecture de chacun.

Le SDK transmet le `context` de l’application à la fonction fournie comme `enabled`.

```diff id=tools-restrict-access
  const tables = tool({
    description: 'Check table availability tonight',
-   enabled: true,
+   enabled: (context: Context) =>
+     context.permission === 'readonly' || context.permission === 'readwrite',
    inputSchema: z.object({ guests: z.int().positive() }),
    outputSchema: z.array(z.string()),
    execute: ({ guests }) => findTables(guests),
  })
```

U1 a le droit `readonly`, donc le contrôle renvoie `true`. L’outil appelle `findTables` et renvoie les horaires disponibles pour quatre.

```ts id=tools-call-with-context
const times = await tables({ guests: 4 }, { context, storage })
console.log(times) // ['19:00', '20:00']
```

Avec le droit `none`, le contrôle renvoie `false`. Un appel direct de `tables` lève `Error: Access denied` avant l’exécution de `findTables`. Un résultat vide `[]` indique une recherche réussie sans table libre.

## Ne renvoyer que les champs publics

Supposons que l’application ait besoin de l’identifiant du fournisseur, alors que les personnes qui consultent le prix d’un vin n’ont besoin que de son nom et de son prix. Gardez la fiche complète dans l’application. Sélectionnez les champs autorisés dans l’outil de lecture avant de transmettre le résultat au chat ou à MCP. Un validateur peut accepter des champs supplémentaires et les laisser en place.

```ts id=tools-public-fields
function findWine(id: number) {
  return { id, name: 'Riesling', price: 3200, supplierId: 'internal' }
}

const wine = tool({
  description: 'Look up a wine and its public price in JPY',
  enabled: true,
  inputSchema: z.object({ id: z.int() }),
  outputSchema: z.object({ name: z.string(), price: z.int() }),
  execute: ({ id }) => {
    const { name, price } = findWine(id)
    return { name, price }
  },
})

console.log(await wine({ id: 1 })) // { name: 'Riesling', price: 3200 }
```

Même lors d’un appel direct, l’outil ne renvoie que ces champs. Appelez la fonction d’origine dans la partie de l’application qui a besoin de la fiche complète et qui est autorisée à la consulter. Excluez les noms, exemples et valeurs par défaut privés du schéma public et de la description. Les clients MCP peuvent lire les résultats structurés même si vous personnalisez le texte affiché.

## Tester un outil

### 1. Tester sans modèle

Appelez `tables` directement pour tester chaque effectif sans modèle ni clé d’API.

```ts id=tools-test-availability
import assert from 'node:assert/strict'

assert.deepEqual(await tables({ guests: 4 }, { context, storage }), ['19:00', '20:00'])
assert.deepEqual(await tables({ guests: 6 }, { context, storage }), ['20:00'])
assert.deepEqual(await tables({ guests: 7 }, { context, storage }), [])
await assert.rejects(tables({ guests: 0 }, { context, storage }))
```

Pour sept personnes, le résultat est vide car aucune table n’est assez grande. Zéro est invalide, donc le test attend une exception.

### 2. Tester le contrôle d’accès

Le test précédent utilisait le droit `readonly`. Essayez la même demande pour quatre avec tous les droits (`readwrite`) puis sans aucun droit (`none`).

```ts id=tools-test-permissions
const editor: Context = { ...context, permission: 'readwrite' }
const denied: Context = { ...context, permission: 'none' }

assert.deepEqual(await tables({ guests: 4 }, { context: editor, storage }), ['19:00', '20:00'])
await assert.rejects(tables({ guests: 4 }, { context: denied, storage }), {
  name: 'Error',
  message: 'Access denied',
})
```

## Utiliser plusieurs outils

Permettez aux utilisateurs de consulter leurs propres réservations en plus des disponibilités. L’outil de recherche de réservations `getBooking` utilise le même type `Context` que `tables`.

<!-- text=tools-ownership -->
Vérifiez le droit de lecture dans `enabled` et le titulaire de la réservation dans `execute`. Donnez au second paramètre le type `ToolContext<Context>` pour accéder à l’identifiant utilisateur fourni par l’application via `context.userId`.

```ts id=tools-get-booking
import type { ToolContext } from '@agent-inside/core'

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

Regroupez les deux fonctions dans `tools`. Le chat et MCP les exposent sous les noms `tables` et `getBooking`.

```ts id=tools-collect-tools
const tools = { tables, getBooking }
```

<!-- text=tools-register -->
Passez `tools` à `createAgent()` ou `createMcpServer()` pour enregistrer les deux outils.

```ts id=tools-register-tools
const agent = createAgent({ model: openai('gpt-4.1'), tools })
const server = createMcpServer({ name: 'restaurant', version: '1', tools })
```

Puisque les outils partagent le même type `Context`, il suffit de fournir les informations de l’utilisateur authentifié une fois par requête.

<!-- text=tools-context -->
- Pour le chat, passez `{ context, storage }` comme deuxième argument à `agent.run()`.
- Pour MCP, passez `{ context }` comme deuxième argument à `server.handle()`.

Avec le droit `readonly`, U1 voit `tables` et `getBooking` dans la réponse MCP `tools/list`. Avec `none`, aucun des deux outils n’apparaît et le modèle de chat ne reçoit ni l’un ni l’autre.

Pour vérifier le parcours complet du chat jusqu’à l’approbation, [testez votre agent hors ligne](../testing.md).

## Résumé

Vous avez réutilisé `findTables`, validé les entrées et sorties et vérifié les droits par utilisateur. Vous avez testé ces trois comportements sans modèle ni clé d’API.

Chaque outil supplémentaire peut définir son comportement et ses règles d’accès. La même implémentation et les mêmes tests couvrent les appels directs, le chat et MCP.
