---
title: "Servidor y cliente MCP (Python)"
sourceRevision: 59c186044f13c276f8af4f5aebededf864cfe42a112eefa5584740f8e2343abf
---

## Iniciar un servidor local

Prueba en local una consulta pública de disponibilidad sin modelo ni clave de API.

```sh
python -m pip install "agent-inside[mcp]"
```

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Check table availability tonight"""
    if guests < 1:
        raise ValueError("Specify at least one guest")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

```sh
python -m pip install uvicorn
```

```python
import uvicorn

uvicorn.run(app, host="127.0.0.1", port=8000)
```

## Llamar a la herramienta

Conéctate a `http://127.0.0.1:8000/mcp` con un cliente Streamable HTTP. Enumera las herramientas y llama a `tables` con `{"guests": 4}`. Deberías ver `19:00` y `20:00`. Cambia la cantidad a seis y solo quedará `20:00`.

Para datos privados, [comprueba el acceso](../python/tools.md#2-pass-app-data-through-context) en cada solicitud.

## Añadir herramientas a un servidor existente

Registra la consulta pública con una instancia `Server` existente del SDK de MCP antes de conectar el transporte.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

El registro instala manejadores para enumerar e invocar herramientas. No puedes registrarlas en un servidor que ya las gestione.

Para parámetros `x-mcp-header`, deja `Server.get_tool_input_schema` sin definir. El SDK busca el esquema entre las herramientas visibles para el solicitante.

## Autenticar solicitudes

En un servidor privado, [configura OAuth para verificar al solicitante](../python/authorization.md#protect-the-mcp-server-with-oauth) y haz que el servicio de reservas compruebe la titularidad.

## Aprobar cambios en el anfitrión

[Registra la acción de reserva y recoge la decisión del usuario](../python/approval.md#request-approval-over-mcp). Guarda la versión del servidor y el ID del hilo antes de mostrar la propuesta.

### Recuperar una respuesta perdida

Usa la misma acción y versión que el servidor. Limita el almacenamiento al usuario autenticado y la reserva. Tras desconectarte, vuelve a abrir el hilo guardado con la misma configuración y el contexto actual del propietario. No reenvíes `tools/call`.

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

Si la aprobación está pendiente, vuelve a mostrar la propuesta. Cuando el usuario la apruebe explícitamente, llama a `await update_booking(action_id=result.action_id, action="approve", **access)`. Si se desconoce el resultado, [comprueba la operación original](../python/approval.md#recover-when-no-response-arrives-after-approval).

[Opciones y reglas de acceso del servidor MCP](../reference/python-mcp.md)
