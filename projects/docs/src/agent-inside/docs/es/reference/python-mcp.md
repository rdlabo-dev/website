---
title: "Referencia de la API de MCP (Python)"
sourceRevision: c55e8b59e26bba70ad0584ee997b7dbfcf5340e7152da81843d49ae7a5cc56c3
---

## A qué pueden acceder los clientes MCP

El SDK comprueba [`enabled`](python-tools.md#check-access-with-enabled-and-context) al listar herramientas y de nuevo antes de ejecutarlas. No se pueden invocar herramientas ocultas por su nombre. El anfitrión gestiona la [autorización](../python/authorization.md) en cada solicitud. Las lecturas nunca llaman a la fábrica de almacenamiento.

Cuando una consulta devuelve un array, los clientes MCP 2026-07-28 lo reciben directamente.

### Permitir la ejecución inmediata

La [herramienta que actualiza una reserva](../python/approval.md#ask-for-approval-before-running-a-tool) requiere una revisión aprobada. Desactiva la aprobación solo para los manejadores que puedan escribir sin una revisión. El anfitrión puede usar el ID `action_id` que gestiona el SDK para buscar el comprobante. Los clientes MCP no reciben este ID. Si el servidor permite ejecutar de inmediato todos los cambios que expone, configura `preview=False` al registrar las herramientas y omite `approve`. Conserva la fábrica de almacenamiento por ámbito para poder rastrear las escrituras. Los clientes no pueden configurar esta opción mediante los argumentos de la herramienta.

## create_mcp_server

| Parámetro | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `name` | string | Sí | — | Nombre del servidor. |
| `version` | string | Sí | — | Versión del servidor. |
| `title` | string | No | — | Nombre visible del servidor. |
| `description` | string | No | — | Describe lo que ofrece el servidor. |
| `icons` | Lista de `mcp.types.Icon` | No | — | Cada icono requiere `src` y admite `mimeType`, `sizes` y `theme`. |
| `website_url` | string | No | — | Sitio web del servidor, expuesto como `websiteUrl`. |
| `tools` | Secuencia de herramientas | Sí | — | Define `enabled` en cada herramienta. |
| `instructions` | string | No | — | Indica a los clientes cómo usar el servidor. |
| `tool_options` | Mapa por nombre de herramienta | No | — | Personaliza cómo ve el cliente la herramienta y cómo solicita datos de entrada. |
| `configure` | Función | No | — | Registra recursos, prompts y autocompletado en el `MCPServer` oficial. |
| `extensions` | Lista | No | — | Instala extensiones del SDK oficial. |
| `subscriptions` | Bus de eventos | No | — | Publica cambios para los clientes que escuchan en un bus compartido. |
| `cache_hints` | Mapa por método | No | — | Define indicaciones de vigencia y uso compartido para resultados almacenables en caché. |
| `request_state_key` | `bytes` o `str` | No | Aleatorio por instancia de servidor | Comparte un secreto entre réplicas que gestionan la misma solicitud de entrada. |
| `streaming` | Boolean | No | `False` | Usa `True` para permitir notificaciones intermedias por SSE en MCP 2026-07-28. Las llamadas sencillas pueden devolver JSON. En llamadas largas, el SDK de Python puede pasar a SSE para mantener la conexión activa mediante pings incluso sin notificaciones. Por defecto solo se envía el resultado final. Las suscripciones siempre usan SSE. |
| `logger` | [Registrador](logging.md) | No | Ninguno | Registra llamadas y turnos. |
| `storage` | Función | Acciones | Ninguno | Asocia el contexto actual al [almacenamiento de hilos](../python/storage.md). |
| `preview` | Boolean | No | `True` | Política de aprobación del anfitrión. |
| `approve` | Función | Acciones con vista previa | Ninguno | Recibe `offer` y `context` como argumentos con nombre. Devuelve un booleano directamente o de forma asíncrona. Omítela para escrituras inmediatas. |
| `allowed_hosts` | Lista de cadenas | Sin OAuth | Host y puerto del recurso OAuth | Permite cabeceras Host de confianza. |
| `context` | Función | Para herramientas privadas | Ninguno | Obtiene el contexto del solicitante a partir de la solicitud, opcionalmente de forma asíncrona. |
| `auth` | AuthSettings | Con verificador de tokens | Ninguno | [Configuración de OAuth](../python/authorization.md#protect-the-mcp-server-with-oauth). |
| `token_verifier` | TokenVerifier | Con auth | Ninguno | Verifica el token de acceso. |

Los campos de `name` a `website_url` identifican al servidor. Los clientes MCP 2026-07-28 los reciben en `_meta["io.modelcontextprotocol/serverInfo"]`. Los clientes con el protocolo de inicialización anterior reciben `serverInfo` en el resultado de `initialize`.

Un cliente que [omite el descubrimiento](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle) al fijar una versión del protocolo necesita las capacidades e instrucciones del servidor en caché o una solicitud `server/discover` para obtenerlas. La identidad del servidor en los metadatos de respuesta no las incluye.

La fábrica devuelve una aplicación ASGI. Para reutilizar un anfitrión en ejecución, [registra las herramientas en su servidor](../examples/python-mcp.md#add-tools-to-an-existing-server).

## Personalizar una herramienta para MCP

Pasa `tool_options` junto con `tools`. Usa como clave el nombre registrado.

```python
tool_options = {
    "tables": {
        "title": "Available tables",
        "annotations": {"openWorldHint": False},
    }
}
```

- `title`, `icons`, `annotations` y `_meta` describen la herramienta en `tools/list`. Agent Inside deduce `readOnlyHint` de la herramienta y rechaza valores contradictorios. Las anotaciones nunca conceden acceso.
- `request_input` recibe el contexto de solicitud del servidor oficial antes de la ejecución. Devuelve un `InputRequiredResult` para solicitar raíces, muestreo o información al usuario. Devuelve `None` para continuar. Trata las respuestas y el estado devuelto como datos no fiables. Solo la función `approve` del anfitrión puede aprobar un cambio pendiente.
- `content` recibe una copia del resultado validado. Devuelve bloques de contenido MCP como texto, imágenes, audio, enlaces a recursos o recursos incrustados. El resultado original sigue disponible en `structuredContent`. Si la representación falla, el cliente recibe el texto JSON predeterminado y el resultado de la operación.

## Proteger el estado de las solicitudes

Cuando una [solicitud de varias rondas](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr) devuelve `requestState`, `create_mcp_server()` lo protege automáticamente. El SDK de Python cifra y autentica el estado. Lee el valor verificado con `ctx.params.get("requestState")`. Vuelve a comprobar los permisos del solicitante en cada ronda.

El estado caduca a los 10 minutos. Si cambia el valor, el destino o un argumento, se obtiene `-32602` antes de ejecutar la herramienta. Para continuar entre reinicios o réplicas, usa el mismo nombre de servidor y el mismo secreto en `request_state_key` (al menos 32 bytes aleatorios). Los SDK usan formatos de transmisión distintos. Dirige todas las rondas al mismo lenguaje.

Si pasas un servidor existente a `register_tools()`, instala en el anfitrión el middleware oficial `RequestStateBoundary`.

## Añadir capacidades al servidor

El SDK llama a `configure` una vez al crear la aplicación ASGI. Registra recursos, plantillas de URI, prompts y autocompletado con los decoradores oficiales de `MCPServer`. Por ejemplo, pasa `configure=configure` a `create_mcp_server()` para exponer un menú del día y un prompt.

```python
from mcp.server import MCPServer


def configure(server: MCPServer) -> None:
    @server.resource("menu://{day}")
    def daily(day: str) -> str:
        return f"Menu for {day}"

    @server.prompt(name="menu")
    def menu() -> str:
        return "What is on the menu today?"
```

Las extensiones pueden aportar herramientas nativas, recursos, middleware y métodos personalizados. Cada herramienta nativa debe tener un nombre distinto al de cualquier herramienta de Agent Inside. El anfitrión controla el acceso a herramientas nativas, recursos y prompts. Para reutilizar `enabled` y el flujo de aprobación, registra la función mediante `tools`.

Para notificar cambios, pasa una instancia de `InMemorySubscriptionBus` a `subscriptions` y publica eventos en ella. Limita el bus a solicitantes que puedan ver los mismos eventos. Mantén privados los resultados de cada solicitante al configurar `cache_hints`.

El adaptador HTTP solo confirma los tipos de notificación admitidos que solicita el cliente. Las conexiones antiguas no anuncian suscripciones ni reciben indicaciones de caché.

Si `request_input` devuelve una solicitud de entrada, tanto `create_mcp_server()` como `register_tools()` devuelven `isError: true` a los clientes antiguos sin ejecutar la herramienta. Los clientes MCP 2026-07-28 sin la capacidad necesaria reciben el error JSON-RPC `-32021`.

Consulta las [pruebas del protocolo](../../test/protocol.py) para ver un recurso de menú, un prompt, autocompletado de argumentos y una suscripción.

## register_tools

Pasa un `Server` existente como primer argumento. Los argumentos con nombre `tools`, `tool_options`, `context`, `storage`, `approve`, `preview` y `logger` cumplen las funciones descritas arriba. La función devuelve el servidor con los manejadores instalados. El anfitrión gestiona el transporte y la autenticación.

- [Referencia de Python](python.md#create_mcp_server)
- [Pruebas de registro](../../test/mcp_read.py)
