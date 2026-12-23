---
title: "Autorisation MCP"
sourceRevision: c3365f29b7672ad28dfede50d1953c88347428a5b6c3d0df481f6f6e3f76ee7e
---

Un jeton d’accès peut permettre d’appeler le serveur de réservation. Il appartient toujours à l’application de déterminer **quelle réservation** l’appelant peut consulter ou modifier.

Si l’hôte vérifie déjà les requêtes, associez l’identité vérifiée aux droits actuels et transmettez ce contexte au serveur [TypeScript](../typescript/mcp.md) ou [Python](../python/mcp.md). Gardez les jetons au porteur hors des arguments des outils, des données de fil et des entrées du modèle.

## Responsabilités de l’hôte

Limitez le routage aux hôtes de confiance, préservez Origin lors du passage par des proxys et construisez les URL Fetch à partir d’une origine publique de confiance. Les deux adaptateurs renvoient HTTP 403 si Origin n’est pas autorisé. Limitez le débit, validez les entrées et n’exposez que des champs de sortie assainis. Activez explicitement chaque outil MCP et revérifiez les droits dans le service au moment de l’exécution.

TypeScript compare l’URL de la requête à la ressource protégée dans `protectMcp`. N’acheminez vers Fetch que les requêtes destinées à l’hôte public de confiance. Python utilise la liste des hôtes autorisés du transport MCP. Avec OAuth, la valeur par défaut est l’autorité de `resource_server_url`, y compris tout port non standard. Sans OAuth, passez une liste `allowed_hosts` non vide. Pour un proxy de confiance, une liste explicite remplace la valeur par défaut.

## OAuth

Pour une ressource protégée, utilisez un émetteur de confiance et conservez la limitation de débit sur l’hôte.

1. Vérifiez la signature ou utilisez l’introspection. Contrôlez l’émetteur, la date d’expiration et les revendications.
2. Renvoyez la ressource et les portées réelles du jeton. Si l’audience manque, ne la remplacez jamais par celle attendue.
3. Laissez le SDK MCP vérifier la ressource et les portées requises. Exigez une identité utilisateur pour les accès propres à un client.

## TypeScript

Passez à `protectMcp` les options ci-dessous puis un gestionnaire asynchrone. Il reçoit une requête Fetch et l’identité vérifiée sans le jeton brut et renvoie une réponse.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `resource` | URL | Oui | — | Point de terminaison MCP HTTPS public. |
| `issuer` | URL | Oui | — | Serveur d’autorisation HTTPS de confiance. |
| `verifier` | OAuthTokenVerifier | Oui | — | Vérifier le jeton Bearer. |
| `scopes` | string[] | Non | `[]` | Portées requises pour l’accès. |

Pour ce vérificateur, exécutez `npm install @agent-inside/auth`. Dirigez vers ce gestionnaire Fetch les requêtes destinées à la ressource et au chemin de ses métadonnées. Respectez le contrat officiel OAuthTokenVerifier. Si les identifiants sont invalides, renvoyez depuis le vérificateur l’erreur de jeton invalide du SDK. Fournissez votre `server` MCP ainsi qu’une fonction `resolveGuest` qui associe les identités vérifiées aux droits dans l’application.

```ts
import { protectMcp } from '@agent-inside/auth'
import { resolveGuest, verifier } from './auth'
import { server } from './mcp-server'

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
from auth import resolve_guest, verifier
from tools import tools

app = create_mcp_server("venue", version="1", tools=tools,
    context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

## Vérifier le déploiement

| Vérification | Réponse attendue |
| --- | --- |
| `/.well-known/oauth-protected-resource/mcp` | Métadonnées de la ressource MCP publique |
| Jeton destiné à une autre audience | 401 |
| Jeton valide sans la portée de réservation | 403 |

Voir les [tests Fetch](../../test/auth.mjs) et les [tests ASGI](../../test/mcp_change.py).
