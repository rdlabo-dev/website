---
title: "Servidor MCP · Python"
sourceRevision: 0f1f4b6553ce941b23c4f982cb2e82a69945294604e9d17d64b074bb1551df03
---

Ejecuta un servidor local con una consulta pública. El cliente MCP ejecuta su propio bucle, así que no necesitas modelo ni clave de API.

```sh
python -m pip install "agent-inside[mcp]" uvicorn
```

## create_mcp_server

Guarda el código como `restaurant.py` (Python 3.12 o posterior). MCP exige configurar `enabled` de forma explícita.

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server("restaurant", version="1", tools=[tables],
                        allowed_hosts=["127.0.0.1:8000"])
```

```sh
python -m uvicorn restaurant:app --host 127.0.0.1 --port 8000
```

### Qué ve el cliente

En otra terminal, llama a `tables` para seis comensales. Solo debería devolver `20:00`.

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

En un cliente de Streamable HTTP, conéctate a `http://127.0.0.1:8000/mcp` y enumera las herramientas. MCP 2026-07-28 devuelve `["20:00"]` como contenido estructurado para esta llamada. Los clientes antiguos y la solicitud anterior reciben `{"result":["20:00"]}`.

### ASGI

En producción usa el host real. Proporciona un callback `context` para las herramientas privadas.

## Compartir permisos entre solicitantes

Reutiliza `tool` y `create_mcp_server` del ejemplo anterior. La llamada al chat usa el modelo configurado y puede generar costes. El cliente del ejemplo puede consultar la reserva de las 19:00. En tu aplicación, identifica al cliente a partir de la [solicitud autenticada](../guides/authorization.md) y vuelve a comprobar el acceso en el servicio.

```python
from types import SimpleNamespace
from agent_inside import Agent

@tool(enabled=lambda guest: guest.can_view)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

tools = [booking]
guest = SimpleNamespace(can_view=True, time="19:00")
time = booking(context=guest)

async def ask(model, guest):
    return await Agent(model, tools=tools).run("When is my booking?", context=guest)

private_app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda request: request.state.guest)
```

Ejecuta `await ask(model, guest)` mientras el cliente del modelo esté abierto. Para MCP, el middleware de autenticación debe establecer `request.state.guest` en cada solicitud.

Si se deniega el permiso, la llamada directa falla y la herramienta se oculta tanto en el chat como en MCP.

## Añadir herramientas a un servidor existente

Registra las herramientas antes de conectar el transporte. El host gestiona la autenticación, los límites de solicitudes, las comprobaciones de origen, los recursos y los prompts.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

Pasa un `Server` del SDK de bajo nivel. Para herramientas privadas, proporciona `context=resolve_guest`. En un transporte local, la función de contexto podría no recibir ninguna solicitud. El registro instala los manejadores de listado y llamada y rechaza servidores que ya gestionen herramientas. Para acciones, proporciona una fábrica de almacenamiento limitada al solicitante y `approve`, y usa la versión del contrato como versión del servidor.

Para parámetros `x-mcp-header`, deja `Server.get_tool_input_schema` sin definir para que el SDK busque el esquema entre las herramientas visibles para el solicitante.

## Aprobar un cambio en el host

Usa las mismas [herramientas de reserva](approval.md#define-an-action), el mismo almacenamiento delimitado y la misma versión para MCP y la recuperación. Antes de esperar la decisión del usuario autenticado, la interfaz de confirmación debe guardar el ID de herramienta, la versión, el ID del hilo y el ID de acción mostrado. `storage_for(context)` es el adaptador de la aplicación limitado al propietario autenticado y al recurso.

```python
async def approve(*, offer, context):
    return await confirm_in_app(context, offer.thread_id, offer.action_id, offer)

options = dict(tools=booking_tools, version="booking-v1")
app = create_mcp_server(
    "venue",
    **options,
    storage=storage_for,
    approve=approve,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

Si todos los cambios expuestos por un servidor pueden ejecutarse de inmediato, establece `preview=False` al registrarlos y omite `approve`. Conserva la fábrica de almacenamiento delimitada para hacer un seguimiento de las escrituras. Los clientes no pueden establecer esta opción mediante argumentos de las herramientas.

Si las condiciones cambian durante la aprobación, MCP pide al usuario que revise las nuevas condiciones en la aplicación.
La decisión original no autoriza la nueva oferta. El SDK llama a la función de aprobación solo una vez por solicitud.
Vuelve a abrir el hilo guardado como se indica a continuación, muestra la última oferta y [pide otra decisión](approval.md)
con el nuevo ID de acción. No repitas `tools/call`.

### Recuperar una respuesta perdida

Limita el almacenamiento del servidor MCP al propietario autenticado y al recurso. Usa el mismo ámbito para la recuperación. Tras una desconexión, no repitas `tools/call`. Vuelve a abrir el hilo guardado con la misma configuración y el contexto actualizado del propietario.

```python
access = dict(context=context, storage=storage_for(context), version=options["version"])
result = await update.restore(thread_id, **access)
```

Si la oferta está pendiente, vuelve a mostrarla. Cuando recibas la aprobación explícita, usa `await update(approve=result.action_id, **access)`. Si el resultado es incierto, [verifica la operación original](../guides/recovery.md#restore-the-operation).

[Referencia de Python](../reference/python.md#create_mcp_server) · [Pruebas de registro](../../test/mcp_read.py)
