---
title: "Authentification et autorisation MCP (TypeScript)"
sourceRevision: b129683508ca09f039ce0eee6be68942ef85d94dd24cef5cc7c80358b821a344
---

Permettez à tous ceux qui se connectent au serveur MCP de vérifier les disponibilités, mais réservez les détails de chaque réservation à son titulaire.

Quand un client MCP demande « Pour combien de personnes est la réservation B42 ? », comment le serveur identifie-t-il l’utilisateur et vérifie-t-il ses droits ?

## Fonctionnement de l’authentification et de l’autorisation

L’authentification établit qui a envoyé la requête. L’autorisation détermine ce que cette personne peut faire.

| Question | Où vérifier ? | Exemple de la réservation B42 |
| --- | --- | --- |
| Qui fait la demande ? | Système d’authentification de l’application | Associer l’identité vérifiée à U1 |
| Cet utilisateur peut-il consulter des réservations ? | `enabled` | Vérifier que U1 a le droit de lire les réservations |
| Peut-il voir cette réservation ? | `execute` | Vérifier que U1 est titulaire de B42 |

Si votre application authentifie déjà les requêtes, passez les informations vérifiées directement aux outils. Si vous acceptez les jetons d’accès OAuth, [vérifiez d’abord le jeton](#protect-the-mcp-server-with-oauth).

## Transmettre aux outils les informations de l’utilisateur authentifié

### Identifier l’utilisateur

Gardez l’[outil `tables` de vérification des disponibilités](README.md#define-a-tool) et remplacez le code de création du serveur MCP.

`resolveGuest()` reçoit un identifiant vérifié par un système d’authentification de confiance et renvoie l’identifiant utilisateur et les droits actuels. Ici, trois utilisateurs fictifs remplacent votre base de données.

```ts id=authorization-resolve-guest
type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const guests = new Map<string, Context>([
  ['guest-1', { userId: 'U1', permission: 'readonly' }],
  ['guest-2', { userId: 'U2', permission: 'readonly' }],
  ['guest-3', { userId: 'U3', permission: 'none' }],
])

function resolveGuest(subject: unknown): Context | undefined {
  return typeof subject === 'string' ? guests.get(subject) : undefined
}
```

### Limiter les outils accessibles à un utilisateur

Pour l’outil `getBooking`, affectez à `enabled` la fonction `canRead`. Elle ne renvoie `true` que si l’utilisateur peut lire les réservations.

```ts id=authorization-can-read
function canRead(context: Context) {
  return context.permission === 'readonly' || context.permission === 'readwrite'
}
```

Pour U3, `tools/list` affiche uniquement `tables`. Même une demande directe de `getBooking` via `tools/call` ne peut exécuter l’outil.

### Vérifier le titulaire de la réservation

U1 et U2 peuvent tous deux lire les réservations. Pour ne renvoyer que celles de l’utilisateur actuel, recherchez chaque réservation à la fois par l’identifiant fourni par le client et par l’identifiant utilisateur établi par le serveur.

```ts id=authorization-get-booking
import type { ToolContext } from '@agent-inside/core'
import { createMcpServer } from '@agent-inside/mcp'

const bookings = [{ id: 'B42', userId: 'U1', guests: 2, total: 100 }]

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: canRead,
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute({ bookingId }, { context }: ToolContext<Context>) {
    const booking = bookings.find(b => b.id === bookingId && b.userId === context.userId)
    if (!booking) {
      throw new Error('Booking not found')
    }
    return { guests: booking.guests, total: booking.total }
  },
})

const tools = { tables, getBooking }
const server = createMcpServer({ name: 'restaurant', version: '1', tools })
```

<!-- text=authorization-middleware -->
Après authentification de chaque requête, passez la requête et l’identifiant vérifié à `handleAuthenticated()`. Accepter l’identifiant utilisateur ou les droits comme arguments d’outil permettrait d’usurper une identité.

```ts id=authorization-authenticated-request
async function handleAuthenticated(request: Request, subject: unknown) {
  const context: Context | undefined = resolveGuest(subject)
  if (!context) {
    return new Response(null, { status: 403 })
  }
  return server.handle(request, { context })
}
```

Avec `guest-1`, la recherche renvoie une réservation pour deux à 100 $ au total. Avec `guest-2`, le même identifiant ne donne rien. L’appelant ne découvre ni l’effectif ni le prix.

## Protéger le serveur MCP avec OAuth

<!-- text=authorization-install -->
Utilisez `protectMcp()` de `@agent-inside/auth` pour accepter les jetons d’accès d’applications d’IA externes.

```sh id=authorization-install-auth
npm install @agent-inside/auth
```

### Vérifier le jeton d’accès

Implémentez la vérification avec le système d’authentification de l’application. Ici, le module `./auth` exporte un objet `verifier` qui implémente `OAuthTokenVerifier`.

<!-- text=authorization-verifier -->
`verifier.verifyAccessToken(token)` vérifie la signature du jeton Bearer ou utilise l’introspection. Elle contrôle la fiabilité de l’émetteur et la validité temporelle et rejette les jetons invalides. En cas de succès, elle renvoie les champs suivants.

<!-- text=authorization-claims -->
| Champ | Exemple de valeur |
| --- | --- |
| `token` | Jeton d’accès vérifié |
| `clientId` | Identifiant client de l’application d’IA externe |
| `resource` | Ressource cible du jeton, `new URL('https://example.org/mcp')` |
| `scopes` | Portées accordées, `['booking']` |
| `expiresAt` | Expiration en secondes Unix |
| `extra` | Identifiant utilisateur vérifié dans `{ sub: 'guest-1' }` |

Lisez la ressource et les portées dans le résultat de la vérification. Rejetez tout jeton sans `audience`. Ne complétez jamais l’URL attendue à la place de l’appelant.

### Identifier l’utilisateur authentifié

<!-- text=authorization-scopes -->
`protectMcp()` vérifie la ressource cible du jeton et les portées requises, puis retire le jeton brut avant de transmettre le résultat au gestionnaire. `clientId` identifie l’application cliente. Pour identifier l’utilisateur, utilisez la valeur enregistrée par le vérificateur dans `extra.sub`.

```ts id=authorization-protect-mcp
import { protectMcp } from '@agent-inside/auth'
import { verifier } from './auth'

const fetch = protectMcp({
  resource: new URL('https://example.org/mcp'),
  issuer: new URL('https://login.example.org/oauth'),
  verifier,
  scopes: ['booking'],
}, async (request, identity) => {
  return handleAuthenticated(request, identity.extra?.sub)
})
```

### Se connecter au serveur MCP

<!-- text=authorization-resource -->
Configurez le client MCP avec l’URL de `resource`. Le client obtient un jeton d’accès du serveur d’autorisation et l’envoie dans l’en-tête `Authorization`. Excluez le jeton des arguments d’outils, de l’historique et des entrées du modèle.

Ici, tout le point de terminaison exige la portée `booking`. Pour permettre des consultations sans authentification, exposez à une autre URL un serveur distinct où seul `tables` est enregistré.

## Configurer l’URL publique

<!-- text=authorization-paths -->
Acheminez les deux chemins vers le gestionnaire affecté à `fetch`.

- `/mcp` accepte les requêtes MCP.
- `/.well-known/oauth-protected-resource/mcp` renvoie les métadonnées de la ressource et de son serveur d’autorisation.

<!-- text=authorization-host -->
`protectMcp()` compare l’URL de la requête à l’URL publique. Derrière un proxy, reconstruisez l’URL à partir d’une origine publique de confiance et conservez l’en-tête `Origin` initial. Limitez le débit et la taille des entrées dans l’application.

## Vérifier le déploiement

Connectez un client MCP à `https://example.org/mcp` et changez d’utilisateur. Listez les outils avec `tools/list` puis utilisez `tools/call` pour passer `{ "bookingId": "B42" }` à `getBooking`.

<!-- text=authorization-checks -->
| Vérification | Résultat attendu |
| --- | --- |
| Envoyer une requête GET au chemin des métadonnées | URL publique de la ressource et URL du serveur d’autorisation |
| Omettre le jeton ou fournir un jeton pour une autre ressource | 401 |
| Envoyer un jeton valide sans la portée `booking` | 403 |
| Envoyer un jeton valide ne correspondant à aucun utilisateur connu | 403 |
| Envoyer une requête authentifiée avec une autre origine dans l’en-tête `Origin` | 403 |
| U1 consulte B42 | Deux personnes, 100 $ au total |
| U2 consulte B42 | Erreur d’outil sans détail sur la réservation |
| U3 liste les outils | Seul `tables` apparaît |

Voir les [tests de vérification des jetons et des métadonnées](../../test/auth.mjs).

## Résumé

Le serveur MCP passe aux outils les informations de l’utilisateur authentifié via `context`. Que l’application authentifie les requêtes directement ou accepte les jetons OAuth, `getBooking` vérifie le droit de lecture et le titulaire pour que chacun ne voie que ses réservations.
