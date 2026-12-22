---
title: "Servidor MCP · Python"
sourceRevision: 21ca9c69da2c82090bf0450504ccf06aea626911bce22c40760e5653d2d9c432
---

Un cliente MCP puede descubrir e invocar la [herramienta `tables`](README.md#read) sin pasar por tu agente de chat. El cliente ejecuta su propio bucle. El servidor no necesita modelo.

```sh
python -m pip install "agent-inside[mcp]==0.3.0"
```

## create_mcp_server

Pasa las herramientas que quieras exponer. La consulta pública `tables` establece `enabled=True`. Si omites `enabled`, el registro falla.

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

### ASGI

Para una prueba local, configura `allowed_hosts=["127.0.0.1:8000"]` y guarda la herramienta y la aplicación en `restaurant.py`. Con Uvicorn instalado, ejecuta `python -m uvicorn restaurant:app`. Conecta el cliente a `http://127.0.0.1:8000/mcp`.

En producción usa el host real. Para herramientas privadas, proporciona una función `context` que identifique al solicitante autenticado en cada petición.

Para verificar al solicitante, consulta [Autorización de MCP](../guides/authorization.md).

### Qué ve el cliente

Al enumerar las herramientas, el cliente ve `tables` con un argumento entero `guests`. En la consulta de ejemplo, una llamada con `{"guests": 6}` devuelve una sola hora, `20:00`. Un cliente que negocia MCP 2026-07-28 recibe `["20:00"]` como contenido estructurado. Los clientes antiguos reciben `{"result":["20:00"]}`.

## Añadir herramientas a un servidor existente

Registra las herramientas antes de conectar el transporte. El host gestiona la autenticación, los límites de solicitudes, las comprobaciones de origen, los recursos y los prompts.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=tools, context=resolve_guest)
```

Pasa un `Server` de la API de bajo nivel del SDK. Con un transporte local, es posible que la función de contexto no reciba ninguna solicitud. El registro instala los manejadores de listado e invocación y rechaza los servidores que ya gestionan herramientas. Para las acciones, proporciona `storage` y `approve` y usa la versión del contrato como versión del servidor.

Para parámetros `x-mcp-header`, deja `Server.get_tool_input_schema` sin definir para que el SDK busque el esquema entre las herramientas visibles para el solicitante.

## Aprobar un cambio en el host

Usa las mismas [herramientas de reserva](drafts.md#define-an-action), el mismo almacenamiento y la misma versión para MCP y la recuperación. Haz que la interfaz de confirmación guarde el ID del hilo antes de esperar al usuario autenticado.

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

### Recuperar una respuesta perdida

Tras una desconexión, no repitas `tools/call`. Vuelve a abrir el hilo guardado con la misma configuración y el contexto actualizado del titular.

```python
from agent_inside import Agent

actions = Agent(**options)
result = await actions.thread(id=thread_id).restore(context=context)
```

Si la oferta sigue pendiente, vuelve a mostrarla. Si el resultado es incierto, [comprueba la operación original](../concepts/recovery.md#restore-the-operation).

[Referencia de Python](../api/python.md#create_mcp_server) · [Pruebas de registro](../../test/mcp_read.py)
