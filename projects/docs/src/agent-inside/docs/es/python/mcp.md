---
title: "Proteger una herramienta y solicitar un cambio"
sourceRevision: f74dca4c5798c18cf86ba3f10d3c8b8552c9485c5e0f042198eaaba10032fcd9
---

Empieza con el [servidor de solo lectura](README.md#expose-the-same-lookup-over-mcp). Pasa contexto fiable del host en cada llamada. Si tu aplicación ya verifica a los solicitantes, pasa ese contexto directamente y omite la configuración de OAuth.

## Usar un emisor OAuth existente

El verificador del emisor debe validar la firma o introspección, el emisor, la caducidad y las declaraciones, y devolver el recurso y los ámbitos **reales**. Nunca añadas la audiencia esperada a un token que no la indique. El SDK de MCP comprueba el recurso y los ámbitos necesarios. Asocia la identidad verificada a los permisos vigentes de la aplicación. Excluye los tokens de argumentos de herramientas, datos del hilo y entradas del modelo. Mantén activo el límite de frecuencia del host.

Usa el extra MCP del paquete wheel. El SDK oficial de Python proporciona middleware y metadatos de recursos. Pasa juntos su TokenVerifier y AuthSettings.

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

Usa un único emisor de confianza y deniega el acceso específico del cliente si falta la identidad del usuario. Prueba el descubrimiento en `/.well-known/oauth-protected-resource/mcp`, una audiencia no válida (401) y un ámbito insuficiente (403). Consulta las [pruebas ASGI](../../test/mcp_change.py).

## Aprobar un cambio en el host

Usa las [herramientas de reservas](drafts.md#from-a-question-to-a-confirmed-change) del chat. Comparte herramientas, almacenamiento y versión del contrato con el agente que recupera cambios. Aquí el host obtiene la [aprobación](../concepts/approval.md).

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

Para recuperar, llama a `await Agent(**options).thread(id=thread_id).restore(context=context)` con el mismo propietario autorizado. La versión del servidor MCP también identifica el contrato guardado. Otra versión devuelve `thread_conflict`. Resuelve las operaciones pendientes con la versión original antes de cambiar.

El host debe guardar el ID del hilo antes de esperar, mostrar la oferta completa en una interfaz fiable y devolver un booleano con la decisión de ese usuario autenticado. Nunca aceptes indicadores de aprobación en argumentos MCP. Aquí no se ejecuta ningún modelo. El rechazo devuelve un comprobante de rechazo. Si se aprueba, se verifican otra vez permisos, revisión, condiciones y caducidad y se registra la toma de control de la operación antes de ejecutarla. Por MCP solo se transmiten estado y texto público del comprobante.

Si hay un error o se pierde la conexión, **no envíes otro tools/call**. Vuelve a abrir el hilo registrado con el [agente del host](drafts.md#from-a-question-to-a-confirmed-change). Una nueva llamada MCP crea otra oferta. [Comprueba primero el comprobante original](../concepts/recovery.md). Ninguna respuesta del cliente MCP, incluida la mera solicitud de datos, cuenta como aprobación vinculada a una identidad. El host controla la confirmación y la recuperación.

## Añadir herramientas a un servidor existente

Registra las herramientas antes de conectar un transporte. El host gestiona autenticación, límites de frecuencia, verificación de origen y cualquier recurso o prompt.

Importa `register_tools` de `agent_inside.mcp`. Llama a `register_tools(server, tools=tools, context=resolve_guest)` en un Server de bajo nivel del SDK. La función recibe la solicitud, que puede faltar en un transporte local. El adaptador asume ambos controladores de herramientas y rechaza servidores que ya gestionen herramientas. Para acciones proporciona `storage` y `approve` como antes y usa la versión del contrato como versión del servidor.

Consulta las [pruebas de registro](../../test/mcp_read.py).

Para herramientas con parámetros `x-mcp-header` deja `Server.get_tool_input_schema` sin definir. El SDK de MCP coteja la solicitud con las herramientas visibles para el solicitante. Una búsqueda personalizada sustituiría esa comprobación.
