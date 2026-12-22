---
title: "Herramienta · Python"
sourceRevision: 020c57ddee0acda307d534937c73b4e7506341882847bcbc497cc4eedabcde14
---

Una herramienta de lectura es una función que puedes invocar directamente. Pasa esa misma función a un [agente](agent.md) o [servidor MCP](mcp.md) para que otros puedan usarla.

```sh
python -m pip install agent-inside==0.3.0
```

El paquete wheel admite CPython estándar 3.12+ en Linux (glibc 2.17+, x86-64 o arm64), macOS arm64 y Windows x86-64.

## Lectura

Guarda el código como `lookup.py` y ejecuta `python lookup.py`. No necesitas modelo ni clave de API.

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

La consulta devuelve dos horarios para cuatro personas. Para seis, `tables(6)` solo devuelve `["20:00"]`.

## @tool()

El nombre de la función pasa a ser el de la herramienta en el chat y MCP.

| Definición | Finalidad |
| --- | --- |
| Cadena de documentación | Indicar al modelo cuándo usar la herramienta. |
| Anotaciones de parámetros | Validar los argumentos del solicitante. |
| Anotación de retorno | Validar el resultado público. |
| Cuerpo de la función | Llamar al servicio con argumentos validados. |
| `enabled` | [Controlar el acceso](#context-and-permissions) de cada solicitante. |

## Esquemas

En registros, un [TypedDict](../../test/tools.py) puede exponer horarios disponibles y precios sin revelar notas privadas.

Admite `context` del solicitante solo como argumento por nombre. El SDK lo pasa separado de los argumentos del modelo.

## Contexto y permisos

| `enabled` | Lectura directa | Chat | MCP |
| --- | --- | --- | --- |
| Omitido | Permitida | Disponible | Falla el registro |
| `True` | Permitida | Disponible | Disponible |
| `False` | Denegada | Oculta | Oculta |
| Predicado | Permitida si es verdadero | Visible si es verdadero | Visible si es verdadero |

Usa `True` para datos públicos. Para reservas privadas deriva [`context`](../guides/context.md) del cliente autenticado y vuelve a verificar el acceso en el servicio.

```python
@tool(enabled=lambda ctx: ctx.allowed)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

booking(context=context)
```

## Acciones

Una lectura devuelve datos. Una acción propone un cambio y espera aprobación.

| Opción | Finalidad |
| --- | --- |
| `preview` | Mostrar el cambio a quien decide. |
| `preview_in_chat` | Permitir también al modelo solicitar una estimación de solo lectura. |
| `reconcile` | Buscar el comprobante por ID de acción si se pierde la respuesta. |

Elige una opción de vista previa y proporciona `reconcile`. Consulta la [definición de la acción](approval.md#define-an-action) y la [referencia de Python](../reference/python.md#tool).
