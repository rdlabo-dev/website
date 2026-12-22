---
title: "Autorización MCP"
sourceRevision: 1d5b5ef623f05f0d786cb3d7fb158596606a5b42eea5925bbdcc9a628a088f01
---

Deriva el contexto de las herramientas del solicitante autenticado en cada petición. Si el host ya verifica a los solicitantes, pasa el contexto directamente al servidor de [TypeScript](../typescript/mcp.md) o [Python](../python/mcp.md).

## OAuth

El verificador del emisor debe validar la firma o introspección, el emisor, la caducidad y las declaraciones, y devolver el recurso y los ámbitos **reales**. Nunca añadas la audiencia esperada a un token que no la indique. El SDK de MCP comprueba el recurso y los ámbitos necesarios. Asocia la identidad verificada a los permisos vigentes de la aplicación. Excluye los tokens de argumentos de herramientas, datos del hilo y entradas del modelo. Mantén activo el límite de frecuencia del host.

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

Usa un único emisor de confianza y deniega el acceso específico del cliente si falta la identidad del usuario. Prueba el descubrimiento en `/.well-known/oauth-protected-resource/mcp`, una audiencia no válida (401) y un ámbito insuficiente (403). Consulta las [pruebas Fetch](../../test/auth.mjs) y las [pruebas ASGI](../../test/mcp_change.py).
