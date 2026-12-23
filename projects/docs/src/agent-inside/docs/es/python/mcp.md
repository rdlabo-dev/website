---
title: "Servidor MCP · Python"
sourceRevision: c67c855c7880966cccd7943549e6b66df447d2fd0205f06b3ff248cc661792bc
---

Ejecuta un servidor local con una consulta pública. El cliente MCP ejecuta su propio bucle, así que no necesitas modelo ni clave de API.

```sh
python -m pip install "agent-inside[mcp]" uvicorn
```

## create_mcp_server

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `name` | string | Sí | — | Nombre del servidor. |
| `version` | string | Sí | — | Versión del servidor. |
| `tools` | Secuencia de herramientas | Sí | — | Define `enabled` en cada herramienta. |
| `logger` | [Registrador](../guides/context.md#observing-calls) | No | Ninguno | Registra llamadas y turnos. |
| `storage` | Función | Acciones | Ninguno | Asocia el contexto actual al [almacenamiento de hilos](approval.md#thread-storage). |
| `preview` | Boolean | No | `True` | Política de aprobación del anfitrión. |
| `approve` | Función | Acciones con vista previa | Ninguno | Recibe `offer` y `context` como argumentos con nombre. Devuelve un booleano directamente o de forma asíncrona. Omítela para escrituras inmediatas. |
| `allowed_hosts` | Lista de cadenas | Sin OAuth | Host y puerto del recurso OAuth | Permite cabeceras Host de confianza. |
| `context` | Función | Para herramientas privadas | Ninguno | Obtiene el contexto del solicitante a partir de la solicitud, opcionalmente de forma asíncrona. |
| `auth` | AuthSettings | Con verificador de tokens | Ninguno | [Configuración de OAuth](../guides/authorization.md#python). |
| `token_verifier` | TokenVerifier | Con auth | Ninguno | Verifica el token de acceso. |

La fábrica devuelve una aplicación ASGI. Para reutilizar un anfitrión en ejecución, [registra las herramientas en su servidor](#add-tools-to-an-existing-server).

Guarda el ejemplo como `restaurant.py`. MCP requiere configurar `enabled` explícitamente.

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

Pasa el `server` existente a `register_tools` y después las opciones con nombre `tools`, `context`, `storage`, `preview`, `approve` y `logger` de la [tabla de la fábrica](#create_mcp_server). Devuelve el mismo servidor. Registra las herramientas antes de conectar el transporte. El anfitrión gestiona la autenticación, los límites de frecuencia, las comprobaciones de origen, los recursos y los prompts.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

Pasa un `Server` del SDK de bajo nivel. Para herramientas privadas, proporciona `context=resolve_guest`. En un transporte local, la función de contexto podría no recibir ninguna solicitud. El registro instala los manejadores de listado y llamada y rechaza servidores que ya gestionen herramientas. Para acciones, proporciona una fábrica de almacenamiento limitada al solicitante y `approve`, y usa la versión del contrato como versión del servidor.

Para parámetros `x-mcp-header`, deja `Server.get_tool_input_schema` sin definir para que el SDK busque el esquema entre las herramientas visibles para el solicitante.

## Aprobar un cambio en el host

Importa la [acción que definiste](approval.md#define-an-action) y los adaptadores de tu proyecto. La fábrica de almacenamiento limita cada solicitud al cliente autenticado y a su reserva. Antes de consultar al cliente, la interfaz de confirmación guarda el ID de herramienta, la versión, el ID de hilo y el ID de acción mostrado. Solo devuelve un booleano tras una decisión explícita.

```python
from agent_inside.mcp import create_mcp_server
from booking import update_booking
from mcp_ui import confirm_booking_change
from database import storage_for
from auth import authenticated_guest

version = "booking-v1"
app = create_mcp_server(
    "venue",
    tools=[update_booking],
    version=version,
    storage=storage_for,
    approve=confirm_booking_change,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

Tu función `authenticated_guest(request)` proporciona el servicio de reservas del cliente. El SDK llama a la función de tu interfaz con los argumentos con nombre `offer` y `context`.

Si todos los cambios expuestos por un servidor pueden ejecutarse de inmediato, establece `preview=False` al registrarlos y omite `approve`. Conserva la fábrica de almacenamiento delimitada para hacer un seguimiento de las escrituras. Los clientes no pueden establecer esta opción mediante argumentos de las herramientas.

Si las condiciones cambian durante la aprobación, MCP pide al usuario que revise las nuevas condiciones en la aplicación.
La decisión original no autoriza la nueva oferta. El SDK llama a la función de aprobación solo una vez por solicitud.
Vuelve a abrir el hilo guardado como se indica a continuación, muestra la última oferta y [pide otra decisión](approval.md)
con el nuevo ID de acción. No repitas `tools/call`.

### Recuperar una respuesta perdida

Usa la acción y la fábrica de almacenamiento [importadas antes](#approve-a-change-in-the-host). Limita el almacenamiento del servidor MCP al propietario autenticado y al recurso. Usa el mismo ámbito para la recuperación. Tras una desconexión, no repitas `tools/call`. Vuelve a abrir el hilo guardado con la misma configuración y el contexto actualizado del propietario.

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

Si la oferta está pendiente, vuelve a mostrarla. Cuando recibas la aprobación explícita, usa `await update_booking(action_id=result.action_id, action="approve", **access)`. Si el resultado es incierto, [verifica la operación original](../guides/recovery.md#restore-the-operation).

[Referencia de Python](../reference/python.md#create_mcp_server) · [Pruebas de registro](../../test/mcp_read.py)
