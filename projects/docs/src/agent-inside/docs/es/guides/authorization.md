---
title: "Autorización MCP"
sourceRevision: c3365f29b7672ad28dfede50d1953c88347428a5b6c3d0df481f6f6e3f76ee7e
---

Un token de acceso puede permitir llamar al servidor de reservas. Tu aplicación aún debe decidir **qué reserva** puede leer o cambiar el solicitante.

Si el host ya verifica las solicitudes, asocia la identidad verificada a los permisos actuales y pasa ese contexto al servidor de [TypeScript](../typescript/mcp.md) o [Python](../python/mcp.md). No incluyas tokens de portador en argumentos de herramientas, datos de hilos ni entradas del modelo.

## Responsabilidades del host

Enruta solo solicitudes para hosts de confianza, conserva la cabecera Origin al pasar por proxies y construye las URL de Fetch a partir de un origen público de confianza. Ambos adaptadores devuelven HTTP 403 si Origin no está permitido. Limita la frecuencia de las solicitudes, valida las entradas y expón solo campos de salida saneados. Habilita explícitamente cada herramienta MCP y vuelve a comprobar los permisos en el servicio al ejecutarla.

TypeScript compara la URL de la solicitud con el recurso protegido en `protectMcp`. Envía a Fetch solo las solicitudes destinadas al host público de confianza. Python usa la lista de hosts permitidos del transporte MCP. Con OAuth, el valor predeterminado es la autoridad de `resource_server_url`, incluido el puerto si no es el predeterminado. Sin OAuth, pasa una lista `allowed_hosts` no vacía. Una lista explícita sustituye al valor predeterminado al enrutar a través de un proxy de confianza.

## OAuth

Para un recurso protegido, usa un emisor de confianza.

1. Verifica la firma o usa introspección. Comprueba el emisor, la caducidad y las declaraciones.
2. Devuelve el recurso y los ámbitos reales del token. Nunca añadas la audiencia esperada si falta.
3. Deja que el SDK de MCP compruebe el recurso y los ámbitos necesarios. Exige una identidad de usuario para el acceso específico de cada cliente.

## TypeScript

Pasa las opciones siguientes a `protectMcp` seguidas de un manejador asíncrono. El manejador recibe una solicitud Fetch y la identidad verificada sin el token original, y devuelve una respuesta.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `resource` | URL | Sí | — | Endpoint MCP público por HTTPS. |
| `issuer` | URL | Sí | — | Servidor de autorización HTTPS de confianza. |
| `verifier` | OAuthTokenVerifier | Sí | — | Verifica el token de portador. |
| `scopes` | string[] | No | `[]` | Ámbitos necesarios para el acceso. |

Para este verificador ejecuta `npm install @agent-inside/auth`. Dirige el recurso y su ruta de metadatos a este controlador Fetch. Usa el contrato oficial OAuthTokenVerifier. Si las credenciales no son válidas devuelve desde el verificador el error de token inválido del SDK. Proporciona tu `server` de MCP y una función `resolveGuest` que asocie las identidades verificadas a los permisos de la aplicación.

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

Usa el extra MCP del paquete wheel. El SDK oficial de Python proporciona middleware y metadatos de recursos. Pasa juntos su TokenVerifier y AuthSettings. El host proporciona `tools`, `verifier` y `resolve_guest`.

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

## Verificar el despliegue

| Comprobación | Respuesta esperada |
| --- | --- |
| `/.well-known/oauth-protected-resource/mcp` | Metadatos del recurso MCP público |
| Token para otra audiencia | 401 |
| Token válido sin ámbito de reservas | 403 |

Consulta las [pruebas Fetch](../../test/auth.mjs) y las [pruebas ASGI](../../test/mcp_change.py).
