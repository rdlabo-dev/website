---
title: "Autorisation MCP"
sourceRevision: 1d5b5ef623f05f0d786cb3d7fb158596606a5b42eea5925bbdcc9a628a088f01
---

Déduisez le contexte des outils de l’identité de l’appelant authentifié à chaque requête. Si l’hôte vérifie déjà les appelants, transmettez directement le contexte au serveur [TypeScript](../typescript/mcp.md) ou [Python](../python/mcp.md).

## OAuth

Le vérificateur de l’émetteur doit contrôler la signature ou le résultat de l’introspection, l’émetteur, l’expiration et les revendications, puis renvoyer la ressource et les portées **réelles**. Ne complétez jamais un jeton sans audience avec l’audience attendue. Le SDK MCP contrôle la ressource et les portées requises. Associez l’identité vérifiée aux droits actuels dans l’application. Excluez les jetons des arguments d’outils, des données de fil et des entrées du modèle. Gardez la limitation de débit active sur l’hôte.

## TypeScript

Pour ce vérificateur, exécutez `npm install @agent-inside/auth@0.3.0`. Dirigez vers ce gestionnaire Fetch les requêtes destinées à la ressource et au chemin de ses métadonnées. Respectez le contrat officiel OAuthTokenVerifier. Si les identifiants sont invalides, renvoyez depuis le vérificateur l’erreur de jeton invalide du SDK. Fournissez votre `server` MCP ainsi qu’une fonction `resolveGuest` qui associe les identités vérifiées aux droits dans l’application.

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

## Python

Utilisez le complément MCP du wheel. Le SDK Python officiel fournit le middleware et les métadonnées de ressource. Fournissez ensemble son TokenVerifier et ses AuthSettings. L’hôte fournit `tools`, `verifier` et `resolve_guest`.

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

## Vérifier le déploiement

Utilisez un seul émetteur de confiance et refusez tout accès propre à un client si son identité manque. Testez la découverte à l’adresse `/.well-known/oauth-protected-resource/mcp`, une audience invalide (401) et une portée insuffisante (403). Voir les [tests Fetch](../../test/auth.mjs) et les [tests ASGI](../../test/mcp_change.py).
