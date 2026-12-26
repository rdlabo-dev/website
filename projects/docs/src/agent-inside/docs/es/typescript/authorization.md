---
title: "Autenticación y autorización de MCP (TypeScript)"
sourceRevision: b129683508ca09f039ce0eee6be68942ef85d94dd24cef5cc7c80358b821a344
---

Permite consultar la disponibilidad a cualquiera que pueda conectarse al servidor MCP, pero limita los detalles de cada reserva a quien la hizo.

Cuando un cliente MCP pregunta «¿Para cuántas personas es la reserva B42?», ¿cómo identifica el servidor al usuario y verifica su acceso?

## Cómo funcionan la autenticación y la autorización

La autenticación establece quién envió la solicitud. La autorización determina qué puede hacer ese usuario.

| Pregunta | Dónde comprobarlo | Ejemplo para la reserva B42 |
| --- | --- | --- |
| ¿Quién pregunta? | Sistema de autenticación de la aplicación | Asociar la identidad verificada al usuario U1 |
| ¿Puede consultar reservas? | `enabled` | Comprobar si U1 puede leer reservas |
| ¿Puede ver esta reserva? | `execute` | Comprobar si la reserva B42 pertenece a U1 |

Si ya autenticas las solicitudes en tu aplicación, pasa la información verificada directamente a las herramientas. Si aceptas tokens de acceso OAuth, [verifica primero el token](#protect-the-mcp-server-with-oauth).

## Pasar información del usuario autenticado a las herramientas

### Identificar al usuario

Conserva [la herramienta `tables` de consulta de disponibilidad](README.md#define-a-tool) y sustituye el código que crea el servidor MCP.

`resolveGuest()` recibe un identificador verificado por un sistema de autenticación de confianza y devuelve el ID y los permisos actuales del usuario. Tres usuarios de ejemplo sustituyen aquí a tu base de datos de usuarios.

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

### Limitar qué herramientas puede usar cada usuario

Para la herramienta `getBooking`, asigna a `enabled` el valor `canRead`. Esta función devuelve `true` solo si el usuario puede leer reservas.

```ts id=authorization-can-read
function canRead(context: Context) {
  return context.permission === 'readonly' || context.permission === 'readwrite'
}
```

Para U3, `tools/list` solo muestra `tables`. Ni siquiera solicitar `getBooking` directamente mediante `tools/call` permite ejecutar la herramienta.

### Verificar a quién pertenece la reserva

U1 y U2 pueden leer reservas. Para devolver solo las del usuario actual, busca cada reserva por el ID de reserva enviado por el cliente y el ID de usuario determinado por el servidor.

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
Tras autenticar cada solicitud, pásala junto con el identificador verificado a `handleAuthenticated()`. Aceptar el ID de usuario o los permisos como argumentos de la herramienta permitiría suplantar identidades.

```ts id=authorization-authenticated-request
async function handleAuthenticated(request: Request, subject: unknown) {
  const context: Context | undefined = resolveGuest(subject)
  if (!context) {
    return new Response(null, { status: 403 })
  }
  return server.handle(request, { context })
}
```

Con `guest-1`, la consulta devuelve una reserva para dos por 100 dólares en total. Con `guest-2`, el mismo ID no da resultados, así que el solicitante desconoce tanto el número de personas como el precio.

## Proteger el servidor MCP con OAuth

<!-- text=authorization-install -->
Usa `protectMcp()` de `@agent-inside/auth` para aceptar tokens de acceso de aplicaciones de IA externas.

```sh id=authorization-install-auth
npm install @agent-inside/auth
```

### Verificar el token de acceso

Usa el sistema de autenticación de tu aplicación para verificar los tokens. El ejemplo supone que el módulo `./auth` exporta un objeto `verifier` que implementa `OAuthTokenVerifier`.

<!-- text=authorization-verifier -->
`verifier.verifyAccessToken(token)` verifica la firma del token de portador o usa introspección de tokens. Comprueba que el emisor sea de confianza y el token no haya caducado, y rechaza tokens no válidos. Si todo es correcto, devuelve estos campos.

<!-- text=authorization-claims -->
| Campo | Valor de ejemplo |
| --- | --- |
| `token` | Token de acceso verificado |
| `clientId` | ID de cliente de la aplicación externa de IA |
| `resource` | Recurso de destino del token, `new URL('https://example.org/mcp')` |
| `scopes` | Ámbitos concedidos, `['booking']` |
| `expiresAt` | Caducidad en segundos Unix |
| `extra` | Identificador de usuario verificado en `{ sub: 'guest-1' }` |

Lee el recurso y los ámbitos del resultado de la verificación. Si al token le falta `audience`, recházalo. Nunca completes la URL esperada en nombre del solicitante.

### Identificar al usuario autenticado

<!-- text=authorization-scopes -->
`protectMcp()` comprueba el recurso de destino y los ámbitos requeridos, luego elimina el token original antes de enviar el resultado al manejador. `clientId` identifica la aplicación cliente. Para identificar al usuario, usa el valor guardado por el verificador en `extra.sub`.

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

### Conectarse al servidor MCP

<!-- text=authorization-resource -->
Configura el cliente MCP con la URL de `resource`. El cliente obtiene un token de acceso del servidor de autorización y lo envía en la cabecera `Authorization`. No incluyas el token en argumentos de herramientas, historial ni entradas del modelo.

Aquí todo el endpoint exige el ámbito `booking`. Para permitir consultas públicas de disponibilidad, expón otro servidor en una URL distinta y registra únicamente `tables`.

## Configurar la URL pública

<!-- text=authorization-paths -->
Dirige ambas rutas al manejador asignado a `fetch`.

- `/mcp` acepta solicitudes MCP.
- `/.well-known/oauth-protected-resource/mcp` devuelve metadatos del recurso y su servidor de autorización.

<!-- text=authorization-host -->
`protectMcp()` compara la URL de la solicitud con la pública. Detrás de un proxy, reconstruye la URL con un origen público de confianza y conserva la cabecera `Origin` original. Limita la frecuencia y el tamaño de las entradas en la aplicación.

## Verificar el despliegue

Conecta un cliente MCP a `https://example.org/mcp` y alterna entre usuarios. Enumera las herramientas con `tools/list` y después usa `tools/call` para pasar `{ "bookingId": "B42" }` a `getBooking`.

<!-- text=authorization-checks -->
| Comprobación | Resultado esperado |
| --- | --- |
| Enviar GET a la ruta de metadatos | URL pública del recurso y URL del servidor de autorización |
| Omitir el token o usar uno para otro recurso | 401 |
| Enviar un token válido sin el ámbito `booking` | 403 |
| Enviar un token válido sin usuario conocido asociado | 403 |
| Enviar una solicitud autenticada con otro origen en la cabecera `Origin` | 403 |
| U1 consulta B42 | Dos personas, 100 dólares en total |
| U2 consulta B42 | Error de herramienta sin detalles de reserva |
| U3 enumera las herramientas | Solo aparece `tables` |

Consulta las [pruebas de verificación de tokens y metadatos](../../test/auth.mjs).

## Resumen

El servidor MCP pasa información del usuario autenticado a las herramientas mediante `context`. Tanto si la aplicación autentica las solicitudes directamente como si acepta tokens OAuth, `getBooking` verifica los permisos de lectura y la titularidad para que cada usuario solo vea sus reservas.
