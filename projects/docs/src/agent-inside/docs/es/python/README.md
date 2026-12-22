---
title: "Herramienta · Python"
sourceRevision: 6d55ad99378e014b5e9c90a594c7dad1ca84608f84106eb51c8410dc611bc975
---

Invoca una herramienta de lectura directamente, deja que la invoque un [agente](agent.md) o exponla por [MCP](mcp.md). El paquete wheel admite CPython estándar 3.12+ en Linux (glibc 2.17+, x86-64 o arm64), macOS arm64 y Windows x86-64.

```sh
python -m pip install agent-inside==0.3.0
```

## Lectura

Guarda este código como `lookup.py` y ejecuta `python lookup.py`. No necesitas modelo ni credenciales.

<!-- quickstart -->

```python
from agent_inside import tool

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

times = tables(4)
print(", ".join(times))  # 19:00, 20:00
```

## Contexto y permisos

Define `enabled` explícitamente para MCP. Reserva `enabled=True` para datos públicos. Para una herramienta privada `booking` usa `enabled=lambda ctx: ctx.allowed` y pasa por separado el contexto del solicitante autenticado.

```python
booking(context=context)
```

Deriva el contexto de la solicitud autenticada. Limita sus clientes de servicios a operaciones autorizadas y vuelve a verificar el acceso al ejecutar. Consulta el [ejemplo de reserva privada](../../test/tools.py).

## Esquemas

Las anotaciones de los parámetros definen las entradas. Si `context` solo se pasa por nombre, queda fuera de los argumentos del modelo. La anotación de retorno define el resultado público. Usa un [TypedDict](../../test/tools.py) para exponer campos seleccionados y excluir notas privadas.

## Acciones

Un cambio requiere aprobación humana. Usa `preview` solo para confirmar o `preview_in_chat` para compartir una estimación de solo lectura en el chat. Verifica la revisión aprobada al confirmar la transacción y proporciona `reconcile` para resolver escrituras inciertas por ID de acción.

[Aprobación y recuperación](drafts.md) · [Referencia de Python](../api/python.md#tool)
