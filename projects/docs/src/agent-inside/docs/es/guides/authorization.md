---
title: "Autorización MCP"
sourceRevision: e853d90883df14ca99d65b89ff61213b66d4f25daba1c1e1efd1c2323b94de18
---

Un token de acceso puede permitir llamar al servidor de reservas. Tu aplicación aún debe decidir **qué reserva** puede leer o cambiar el solicitante.

Si el host ya verifica las solicitudes, asocia la identidad verificada a los permisos actuales y pasa ese contexto al servidor de [TypeScript](../typescript/mcp.md) o [Python](../python/mcp.md). No incluyas tokens de portador en argumentos de herramientas, datos de hilos ni entradas del modelo.

## OAuth

Para recursos protegidos usa un emisor de confianza y mantén el límite de frecuencia en el host.

1. Verifica la firma o usa introspección. Comprueba el emisor, la caducidad y las declaraciones.
2. Devuelve el recurso y los ámbitos reales del token. Nunca añadas la audiencia esperada si falta.
3. Deja que el SDK de MCP compruebe el recurso y los ámbitos necesarios. Exige una identidad de usuario para el acceso específico de cada cliente.

## TypeScript

Para este verificador ejecuta `npm install @agent-inside/auth@0.3.0`. Dirige el recurso y su ruta de metadatos a este controlador Fetch. Usa el contrato oficial OAuthTokenVerifier. Si las credenciales no son válidas devuelve desde el verificador el error de token inválido del SDK. Proporciona tu `server` de MCP y una función `resolveGuest` que asocie las identidades verificadas a los permisos de la aplicación.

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

Usa el extra MCP del paquete wheel. El SDK oficial de Python proporciona middleware y metadatos de recursos. Pasa juntos su TokenVerifier y AuthSettings. El host proporciona `tools`, `verifier` y `resolve_guest`.

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

## Verificar el despliegue

| Comprobación | Respuesta esperada |
| --- | --- |
| `/.well-known/oauth-protected-resource/mcp` | Metadatos del recurso MCP público |
| Token para otra audiencia | 401 |
| Token válido sin ámbito de reservas | 403 |

Consulta las [pruebas Fetch](../../test/auth.mjs) y las [pruebas ASGI](../../test/mcp_change.py).
