---
title: "Autenticación y autorización de MCP (Python)"
sourceRevision: 3dcd6cf801814d6e2c281a0e96c0994edb5b85d06d46de25ae68f29688a4c3eb
---

Permite consultar la disponibilidad a cualquiera que pueda conectarse al servidor MCP, pero limita los detalles de cada reserva a quien la hizo.

Cuando un cliente MCP pregunta «¿Para cuántas personas es la reserva B42?», ¿cómo identifica el servidor al usuario y verifica su acceso?

## Cómo funcionan la autenticación y la autorización

La autenticación establece quién envió la solicitud. La autorización determina qué puede hacer ese usuario.

| Pregunta | Dónde comprobarlo | Ejemplo para la reserva B42 |
| --- | --- | --- |
| ¿Quién pregunta? | Sistema de autenticación de la aplicación | Asociar la identidad verificada al usuario U1 |
| ¿Puede consultar reservas? | `enabled` | Comprobar si U1 puede leer reservas |
| ¿Puede ver esta reserva? | Cuerpo de la función | Verificar si la reserva B42 pertenece a U1 |

Si ya autenticas las solicitudes en tu aplicación, pasa la información verificada directamente a las herramientas. Si aceptas tokens de acceso OAuth, [verifica primero el token](#protect-the-mcp-server-with-oauth).

## Pasar información del usuario autenticado a las herramientas

### Identificar al usuario

Conserva [la herramienta `tables` de consulta de disponibilidad](README.md#define-a-tool) y sustituye el código que crea el servidor MCP.

`resolve_guest()` recibe un identificador verificado por un sistema de autenticación de confianza y devuelve el ID y los permisos actuales del usuario. Tres usuarios de ejemplo sustituyen aquí a tu base de datos de usuarios.

```python id=authorization-resolve-guest
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

guests = {
    "guest-1": Context("U1", "readonly"),
    "guest-2": Context("U2", "readonly"),
    "guest-3": Context("U3", "none"),
}

def resolve_guest(subject: str | None) -> Context:
    if not subject or subject not in guests:
        raise PermissionError("Unknown user")
    return guests[subject]
```

### Limitar qué herramientas puede usar cada usuario

Para la herramienta `get_booking`, asigna a `enabled` el valor `can_read`. Esta función devuelve `True` solo si el usuario puede leer reservas.

```python id=authorization-can-read
def can_read(context: Context) -> bool:
    return context.permission in ("readonly", "readwrite")
```

Para U3, `tools/list` solo muestra `tables`. Ni siquiera solicitar `get_booking` directamente mediante `tools/call` permite ejecutar la herramienta.

### Verificar a quién pertenece la reserva

U1 y U2 pueden leer reservas. Para devolver solo las del usuario actual, busca cada reserva por el ID de reserva enviado por el cliente y el ID de usuario determinado por el servidor.

```python id=authorization-get-booking
from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=can_read)
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID."""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}

tools = [tables, get_booking]
```

Supón que el middleware de autenticación guarda el identificador verificado en `request.state.subject`. En cada solicitud, `authenticated_guest()` lo usa para buscar al usuario. Aceptar el ID o los permisos del usuario como argumentos de la herramienta permitiría suplantar identidades.

```python id=authorization-authenticated-request
from agent_inside.mcp import create_mcp_server

def authenticated_guest(request) -> Context:
    return resolve_guest(request.state.subject)

app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=authenticated_guest, allowed_hosts=["example.org"],
)
```

Con `guest-1`, la consulta devuelve una reserva para dos por 100 dólares en total. Con `guest-2`, el mismo ID no da resultados, así que el solicitante desconoce tanto el número de personas como el precio.

## Proteger el servidor MCP con OAuth

Para aceptar tokens de acceso de aplicaciones externas de IA, pasa `auth` y `token_verifier` a `create_mcp_server()`.

```sh id=authorization-install-auth
python -m pip install "agent-inside[mcp]"
```

### Verificar el token de acceso

Usa el sistema de autenticación de tu aplicación para verificar los tokens. El ejemplo supone que el módulo `auth` exporta un objeto `verifier` que implementa `TokenVerifier`.

`verifier.verify_token(token)` verifica la firma del token de portador o usa introspección de tokens. Comprueba que el emisor sea de confianza y el token no haya caducado, y rechaza tokens no válidos. Si todo es correcto, devuelve un `AccessToken` con estos campos.

| Campo | Valor de ejemplo |
| --- | --- |
| `token` | Token de acceso verificado |
| `client_id` | ID de cliente de la aplicación externa de IA |
| `resource` | Recurso de destino del token, `https://example.org/mcp` |
| `scopes` | Ámbitos concedidos, `['booking']` |
| `expires_at` | Caducidad en segundos Unix |
| `subject` | Identificador de usuario verificado, `"guest-1"` |

Lee el recurso y los ámbitos del resultado de la verificación. Si al token le falta `audience`, recházalo. Nunca completes la URL esperada en nombre del solicitante.

### Identificar al usuario autenticado

El SDK de MCP comprueba el recurso de destino y los ámbitos requeridos. `client_id` identifica la aplicación cliente. Para identificar al usuario, usa el valor que el verificador guardó en `subject`.

```python id=authorization-protect-mcp
from mcp.server.auth.settings import AuthSettings
from auth import verifier

app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=lambda request: resolve_guest(request.user.access_token.subject),
    auth=AuthSettings(
        issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp",
        validate_token_resource=True,
        required_scopes=["booking"],
    ),
    token_verifier=verifier,
)
```

### Conectarse al servidor MCP

Configura el cliente MCP con la URL de `resource_server_url`. El cliente obtiene un token de acceso del servidor de autorización y lo envía en la cabecera `Authorization`. No incluyas el token en argumentos de herramientas, historial ni entradas del modelo.

Aquí todo el endpoint exige el ámbito `booking`. Para permitir consultas públicas de disponibilidad, expón otro servidor en una URL distinta y registra únicamente `tables`.

## Configurar la URL pública

La aplicación ASGI del ejemplo sirve dos rutas.

- `/mcp` acepta solicitudes MCP.
- `/.well-known/oauth-protected-resource/mcp` devuelve metadatos del recurso y su servidor de autorización.

Con OAuth, el servidor admite por defecto el host y el puerto de `resource_server_url`. Pasar `allowed_hosts` sustituye ese valor. Sin OAuth, `allowed_hosts` es obligatorio. Detrás de un proxy, reconstruye la URL con un origen público de confianza y conserva la cabecera `Origin` original. Limita la frecuencia y el tamaño de las entradas en la aplicación.

## Verificar el despliegue

Conecta un cliente MCP a `https://example.org/mcp` y alterna entre usuarios. Enumera las herramientas con `tools/list` y después usa `tools/call` para pasar `{ "booking_id": "B42" }` a `get_booking`.

| Comprobación | Resultado esperado |
| --- | --- |
| Enviar GET a la ruta de metadatos | URL pública del recurso y URL del servidor de autorización |
| Omitir el token o usar uno para otro recurso | 401 |
| Enviar un token válido sin el ámbito `booking` | 403 |
| Enviar un token válido sin usuario conocido asociado | Sin detalles de la reserva |
| Enviar una solicitud autenticada con otro origen en la cabecera `Origin` | 403 |
| U1 consulta B42 | Dos personas, 100 dólares en total |
| U2 consulta B42 | Error de herramienta sin detalles de reserva |
| U3 enumera las herramientas | Solo aparece `tables` |

Consulta las [pruebas de verificación de tokens y metadatos](../../test/mcp_change.py).

## Resumen

El servidor MCP pasa información del usuario autenticado a las herramientas mediante `context`. Tanto si la aplicación autentica las solicitudes directamente como si acepta tokens OAuth, `get_booking` verifica los permisos de lectura y la titularidad para que cada usuario solo vea sus reservas.
