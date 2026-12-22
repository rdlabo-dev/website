---
title: "Servidor MCP · Python"
sourceRevision: 82abab9683a4dbad93a1eec086bfaf342ae63343b92ab7e9ee05097a015a036a
---

Expón las [herramientas habilitadas](README.md#context-and-permissions) a un cliente MCP. El cliente ejecuta su propio bucle. El servidor no necesita modelo.

`python -m pip install "agent-inside[mcp]==0.3.0"`

## create_mcp_server

Para una herramienta pública `tables` de tu aplicación, sustituye `example.org` por tu host y monta `app` como aplicación ASGI.

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

[Autentica las solicitudes](../guides/authorization.md) y proporciona contexto actualizado para las herramientas privadas mediante la función de devolución de llamada `context`.

## Añadir herramientas a un servidor existente

Registra las herramientas antes de conectar un transporte. El host gestiona autenticación, límites de frecuencia, verificación de origen y cualquier recurso o prompt.

Importa `register_tools` de `agent_inside.mcp`. Llama a `register_tools(server, tools=tools, context=resolve_guest)` en un Server de bajo nivel del SDK. La función recibe la solicitud, que puede faltar en un transporte local. El adaptador asume ambos controladores de herramientas y rechaza servidores que ya gestionen herramientas. Para acciones proporciona `storage` y `approve` y usa la versión del contrato como versión del servidor.

Consulta las [pruebas de registro](../../test/mcp_read.py).

Para herramientas con parámetros `x-mcp-header` deja `Server.get_tool_input_schema` sin definir. El SDK de MCP coteja la solicitud con las herramientas visibles para el solicitante. Una búsqueda personalizada sustituiría esa comprobación.

## Aprobar un cambio en el host

Registra el ID del hilo antes de preguntar al usuario. Comparte las [herramientas de reservas](drafts.md#from-a-question-to-a-confirmed-change), el almacenamiento y la versión con el agente que recupera los cambios.

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

Tras una desconexión evita una segunda llamada a la herramienta. Para recuperar la operación llama a `await Agent(**options).thread(id=thread_id).restore(context=context)` con el mismo propietario autorizado.

[Aprobación y recuperación en el host](../concepts/approval.md#mcp) · [Referencia de Python](../api/python.md#create_mcp_server)
