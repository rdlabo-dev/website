---
title: "Proteger una herramienta y solicitar un cambio"
sourceRevision: fc98b6a687aac3e91e26d7ac55325fe0da08b694b7c08ac6faaaf9ca6f97cb48
---

Empieza con el [servidor de solo lectura](README.md#expose-the-same-lookup-over-mcp). Pasa contexto fiable del host en cada llamada. Si tu aplicación ya verifica a los solicitantes, pasa ese contexto directamente y omite la configuración de OAuth.

## Usar un emisor OAuth existente

El verificador del emisor debe validar la firma o introspección, el emisor, la caducidad y las declaraciones, y devolver el recurso y los ámbitos **reales**. Nunca añadas la audiencia esperada a un token que no la indique. El SDK de MCP comprueba el recurso y los ámbitos necesarios. Asocia la identidad verificada a los permisos vigentes de la aplicación. Excluye los tokens de argumentos de herramientas, datos del hilo y entradas del modelo. Mantén activo el límite de frecuencia del host.

Para este verificador ejecuta `npm install @agent-inside/auth@0.3.0`. Dirige el recurso y su ruta de metadatos a este controlador Fetch. Usa el contrato oficial OAuthTokenVerifier. Si las credenciales no son válidas devuelve desde el verificador el error de token inválido del SDK.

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

Usa un único emisor de confianza y deniega el acceso específico del cliente si falta la identidad del usuario. Prueba el descubrimiento en `/.well-known/oauth-protected-resource/mcp`, una audiencia no válida (401) y un ámbito insuficiente (403). Consulta las [pruebas Fetch](../../test/auth.mjs).

## Aprobar un cambio en el host

Usa las [herramientas de reservas](drafts.md#from-a-question-to-a-confirmed-change) del chat. Comparte herramientas, almacenamiento y versión del contrato con el agente que recupera cambios. Aquí el host obtiene la [aprobación](../concepts/approval.md).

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

Para recuperar, llama a `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })` con el mismo propietario autorizado. La versión del servidor MCP también identifica el contrato guardado. Otra versión devuelve `thread_conflict`. Resuelve las operaciones pendientes con la versión original antes de cambiar.

El host debe guardar el ID del hilo antes de esperar, mostrar la oferta completa en una interfaz fiable y devolver un booleano con la decisión de ese usuario autenticado. Nunca aceptes indicadores de aprobación en argumentos MCP. Aquí no se ejecuta ningún modelo. El rechazo devuelve un comprobante de rechazo. Si se aprueba, se verifican otra vez permisos, revisión, condiciones y caducidad y se registra la toma de control de la operación antes de ejecutarla. Por MCP solo se transmiten estado y texto público del comprobante.

Si hay un error o se pierde la conexión, **no envíes otro tools/call**. Vuelve a abrir el hilo registrado con el [agente del host](drafts.md#from-a-question-to-a-confirmed-change). Una nueva llamada MCP crea otra oferta. [Comprueba primero el comprobante original](../concepts/recovery.md). Ninguna respuesta del cliente MCP, incluida la mera solicitud de datos, cuenta como aprobación vinculada a una identidad. El host controla la confirmación y la recuperación.

## Añadir herramientas a un servidor existente

Registra las herramientas antes de conectar un transporte. El host gestiona autenticación, límites de frecuencia, verificación de origen y cualquier recurso o prompt.

Llama a `server.register(existingMcpServer, { context })` en el adaptador anterior. Usa un servidor SDK por ámbito autorizado. Las herramientas visibles se eligen al registrarlas y el acceso vuelve a comprobarse al usarlas. Recrea el servidor si cambia el ámbito. Usa nombres únicos junto a las herramientas nativas.

Consulta las [pruebas de registro](../../test/mcp-read.mjs).
