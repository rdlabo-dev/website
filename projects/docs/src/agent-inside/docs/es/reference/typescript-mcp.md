---
title: "Referencia de la API de MCP (TypeScript)"
sourceRevision: c1c1928c0541787f396f9cbfe5f553d55414d099678def2d694a42b836c5da94
---

## A qué pueden acceder los clientes MCP

El SDK comprueba [`enabled`](typescript-tools.md#access-control-and-visibility) al listar herramientas y de nuevo antes de ejecutarlas. No se pueden invocar herramientas ocultas por su nombre. El anfitrión gestiona la [autorización](../typescript/authorization.md) en cada solicitud. Las lecturas nunca llaman a la fábrica de almacenamiento.

Cuando una consulta devuelve un array, los clientes MCP 2026-07-28 lo reciben directamente.

### Permitir la ejecución inmediata

La [herramienta que actualiza una reserva](../typescript/approval.md#ask-for-approval-before-running-a-tool) requiere una revisión aprobada. Desactiva la aprobación solo para los manejadores que puedan escribir sin una revisión. El anfitrión puede usar el ID `actionId` que gestiona el SDK para buscar el comprobante. Los clientes MCP no reciben este ID. Si el servidor permite ejecutar de inmediato todos los cambios que expone, configura `preview: false` al registrar las herramientas y omite `approve`. Conserva la fábrica de almacenamiento por ámbito para poder rastrear las escrituras. Los clientes no pueden configurar esta opción mediante los argumentos de la herramienta.

## createMcpServer

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `name` | string | Sí | — | Nombre del servidor. |
| `version` | string | Sí | — | Versión del servidor. |
| `title` | string | No | — | Nombre visible del servidor. |
| `description` | string | No | — | Describe lo que ofrece el servidor. |
| `icons` | Lista de `Icon` | No | — | Cada icono requiere `src` y admite `mimeType`, `sizes` y `theme`. |
| `websiteUrl` | string | No | — | Sitio web del servidor, expuesto como `websiteUrl`. |
| `tools` | Mapa de herramientas por nombre | Sí | — | Define `enabled` en cada herramienta. |
| `instructions` | string | No | — | Indica a los clientes cómo usar el servidor. |
| `toolOptions` | Mapa por nombre de herramienta | No | — | Personaliza cómo ve el cliente la herramienta y cómo solicita datos de entrada. |
| `configure` | Función | No | — | Registra recursos, prompts y autocompletado en el `McpServer` oficial. |
| `extensions` | Lista | No | — | Instala extensiones del SDK oficial. |
| `subscriptions` | Bus de eventos | No | — | Publica cambios para los clientes que escuchan en un bus compartido. |
| `cacheHints` | Mapa por método | No | — | Define indicaciones de vigencia y uso compartido para resultados almacenables en caché. |
| `requestStateKey` | `Uint8Array` o cadena | No | Aleatorio por instancia de servidor | Comparte un secreto entre réplicas que gestionan la misma solicitud de entrada. |
| `streaming` | Boolean | No | `false` | Usa `true` para permitir notificaciones intermedias por SSE en MCP 2026-07-28. Las llamadas sencillas pueden devolver JSON. Por defecto solo se envía el resultado final. Las suscripciones siempre usan SSE. |
| `logger` | [Registrador](logging.md) | No | Ninguno | Registra llamadas y turnos. |
| `storage` | Función | Cuando una herramienta define `preview` | Ninguno | Obtiene el [almacenamiento del hilo](../typescript/storage.md) para el contexto actual. |
| `preview` | Boolean | No | `true` | Política de aprobación del anfitrión. |
| `approve` | Función | Acciones con vista previa | Ninguno | Recibe una propuesta pendiente con `threadId` y `context`. Devuelve un booleano directamente o de forma asíncrona. Omite esta opción para las escrituras inmediatas. |

Los campos de `name` a `websiteUrl` identifican al servidor. Los clientes MCP 2026-07-28 los reciben en `_meta["io.modelcontextprotocol/serverInfo"]`. Los clientes con el protocolo de inicialización anterior reciben `serverInfo` en el resultado de `initialize`.

Un cliente que [omite el descubrimiento](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle) al fijar una versión del protocolo necesita las capacidades e instrucciones del servidor en caché o una solicitud `server/discover` para obtenerlas. La identidad del servidor en los metadatos de respuesta no las incluye.

## Personalizar una herramienta para MCP

Pasa `toolOptions` junto con `tools`. Usa como clave el nombre registrado.

```ts
const toolOptions = {
  tables: {
    title: 'Available tables',
    annotations: { openWorldHint: false },
  },
}
```

- `title`, `icons`, `annotations` y `_meta` describen la herramienta en `tools/list`. Agent Inside deduce `readOnlyHint` de la herramienta y rechaza valores contradictorios. Las anotaciones nunca conceden acceso.
- `requestInput` recibe el `mcpReq` del SDK oficial antes de la ejecución. Devuelve un `InputRequiredResult` para solicitar raíces, muestreo o información al usuario. Devuelve `undefined` para continuar. Trata las respuestas y el estado devuelto como datos no fiables. Solo la función `approve` del anfitrión puede aprobar un cambio pendiente.
- `content` recibe una copia del resultado validado. Devuelve bloques de contenido MCP como texto, imágenes, audio, enlaces a recursos o recursos incrustados. El resultado original sigue disponible en `structuredContent`. Si la representación falla, el cliente recibe el texto JSON predeterminado y el resultado de la operación.

## Proteger el estado de las solicitudes

Para [solicitudes de varias rondas](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr) que llegan al manejador mediante `handle()`, Agent Inside firma automáticamente el `requestState` saliente y lo verifica al recibirlo de vuelta. En `requestInput`, lee el valor verificado con `req.requestState()`. Los clientes pueden leer el estado firmado, así que no incluyas secretos. Vuelve a comprobar la identidad y el acceso del solicitante en cada ronda.

El estado caduca a los 10 minutos. Si cambia el valor, el destino o un argumento, se obtiene `-32602` antes de ejecutar la herramienta. Para continuar entre reinicios o réplicas, usa el mismo nombre de servidor y el mismo secreto en `requestStateKey` (al menos 32 bytes aleatorios). Los SDK usan formatos de transmisión distintos. Dirige todas las rondas al mismo lenguaje.

Hay dos vías en las que no se aplica esta protección automática.

- `register()` añade herramientas al `McpServer` del anfitrión sin instalar la protección del estado de solicitudes. El anfitrión debe configurar `requestState.verify` y firmar el estado saliente con el códec correspondiente. Configurar `requestStateKey` en `createMcpServer()` no afecta al servidor del anfitrión.
- El middleware de extensiones registrado con `ctx.use()` se ejecuta antes de verificar. Si responde sin llamar a `next()`, la extensión debe verificar cualquier `requestState` entrante que use y firmar el estado que devuelva.

## Añadir capacidades al servidor

El SDK llama a `configure` en cada servidor nuevo creado por `handle()` y al llamar a `register()`. Registra solo capacidades permitidas al solicitante. Las comprobaciones de `enabled` de las herramientas de Agent Inside no se aplican a los recursos ni a los prompts que registres por tu cuenta.

Usa `configure` para los métodos oficiales de registro de alto nivel de `McpServer`. Las extensiones también pueden registrar herramientas nativas mediante `ctx.mcp.registerTool()`. Comprueba tú mismo el acceso a esas herramientas.

Para notificar cambios, pasa una instancia de `InMemoryServerEventBus` a `subscriptions` y publica eventos en ella. Limita el bus a solicitantes que puedan ver los mismos eventos. Mantén privados los resultados de cada solicitante al configurar `cacheHints`.

El adaptador HTTP solo confirma los tipos de notificación admitidos que solicita el cliente. Las conexiones antiguas no anuncian suscripciones ni reciben indicaciones de caché.

Consulta las [pruebas del protocolo](../../test/protocol.mjs) para ver un recurso de menú, un prompt, autocompletado de argumentos y una suscripción.

## Gestionar solicitudes y registrar herramientas

Para herramientas que comprueban permisos, incluye `context` en el segundo argumento de ambos métodos. Autentica al usuario en cada solicitud a `handle()`. El método `register()` determina las herramientas expuestas al registrarlas. Vuelve a registrarlas cuando cambie el usuario o el ámbito de permisos.

| Método | Argumento obligatorio | Valor devuelto |
| --- | --- | --- |
| `handle(request, { context })` | `request` de Fetch | `Promise<Response>` |
| `register(server, { context })` | `server` MCP existente | El `McpServer` registrado |

Para solicitar datos adicionales, tanto `handle()` como `register()` requieren MCP 2026-07-28 o posterior. Si `requestInput` solicita datos a un cliente antiguo, la herramienta devuelve `isError: true` sin contactar con el cliente ni ejecutarse. Los clientes modernos sin la capacidad solicitada reciben el error JSON-RPC `-32021`.

- [Referencia de TypeScript](@agent-inside.mcp.md#createmcpserver)
- [Pruebas de registro](../../test/mcp-read.mjs)
