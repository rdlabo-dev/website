---
title: "Protéger un outil et demander une modification"
sourceRevision: fc98b6a687aac3e91e26d7ac55325fe0da08b694b7c08ac6faaaf9ca6f97cb48
---

Commencez par le [serveur en lecture seule](README.md#expose-the-same-lookup-over-mcp). Fournissez un contexte de confiance issu de l’hôte à chaque appel. Si votre application vérifie déjà les appelants, passez ce contexte directement et sautez la configuration OAuth.

## Utiliser un émetteur OAuth existant

Le vérificateur de l’émetteur doit contrôler la signature ou le résultat de l’introspection, l’émetteur, l’expiration et les revendications, puis renvoyer la ressource et les portées **réelles**. Ne complétez jamais un jeton sans audience avec l’audience attendue. Le SDK MCP contrôle la ressource et les portées requises. Associez l’identité vérifiée aux droits actuels dans l’application. Excluez les jetons des arguments d’outils, des données de fil et des entrées du modèle. Gardez la limitation de débit active sur l’hôte.

Pour ce vérificateur, exécutez `npm install @agent-inside/auth@0.3.0`. Dirigez vers ce gestionnaire Fetch les requêtes destinées à la ressource et au chemin de ses métadonnées. Respectez le contrat officiel OAuthTokenVerifier. Si les identifiants sont invalides, renvoyez depuis le vérificateur l’erreur de jeton invalide du SDK.

```ts
import { protectMcp } from '@agent-inside/auth'

const fetch = protectMcp({
  resource: new URL('https://example.org/mcp'),
  issuer: new URL('https://login.example.org/oauth'),
  verifier, scopes: ['booking'],
}, async (request, identity) => {
  const context = await resolveGuest(identity)
  return server.handle(request, { context })
})
```

Utilisez un seul émetteur de confiance et refusez tout accès propre à un client si son identité manque. Testez la découverte à l’adresse `/.well-known/oauth-protected-resource/mcp`, une audience invalide (401) et une portée insuffisante (403). Voir les [tests Fetch](../../test/auth.mjs).

## Approuver une modification dans l’hôte

Réutilisez les [outils de réservation](drafts.md#from-a-question-to-a-confirmed-change) du chat. Partagez les outils, le stockage et la version du contrat avec l’agent chargé de la reprise des modifications. Ici, l’hôte recueille l’[approbation](../concepts/approval.md).

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  async approve({ threadId, actionId, context, ...interrupt }) {
    return await confirmInApp(context, threadId, actionId, interrupt)
  },
})
```

Pour la reprise, appelez `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })` avec le même propriétaire autorisé. La version du serveur MCP identifie aussi le contrat enregistré. Une version différente renvoie `thread_conflict`. Résolvez les opérations en cours avec la version initiale avant de changer de version.

Avant d’attendre, l’hôte doit enregistrer l’identifiant du fil. Il présente l’offre complète dans une interface de confiance et renvoie un booléen correspondant à la décision de cet utilisateur authentifié. N’acceptez jamais d’indicateur d’approbation dans les arguments MCP. Ce parcours n’exécute aucun modèle. Un refus produit un reçu de refus. En cas d’approbation, les droits, la révision, les conditions et l’expiration sont revérifiés et la prise en charge est enregistrée avant l’envoi. Seuls le statut et le texte public du reçu transitent par MCP.

En cas d’erreur ou de déconnexion, **ne relancez pas tools/call**. Rouvrez le fil enregistré avec l’[agent de l’hôte](drafts.md#from-a-question-to-a-confirmed-change). Un nouvel appel MCP crée une autre offre. [Vérifiez d’abord le reçu initial](../concepts/recovery.md). Aucune réponse du client MCP, même à une demande de saisie, ne vaut à elle seule approbation liée à une identité. L’hôte gère la confirmation et la reprise.

## Ajouter des outils à un serveur existant

Enregistrez les outils avant de connecter un transport. L’hôte gère l’authentification, la limitation de débit, le contrôle des origines ainsi que les ressources et les prompts éventuels.

Appelez `server.register(existingMcpServer, { context })` sur l’adaptateur ci-dessus. Utilisez un serveur SDK par portée autorisée. Les outils visibles sont sélectionnés à l’enregistrement, puis les droits sont revérifiés à l’utilisation. Recréez le serveur si la portée change. Évitez tout conflit de noms avec les outils natifs.

Voir les [tests d’enregistrement](../../test/mcp-read.mjs).
