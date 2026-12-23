---
title: "Herramienta · Python"
sourceRevision: 955b50c93ea26b0a6d84d8bd38fbeeab3176def1da75c8c1a19676cff9efab6d
---

Una herramienta de lectura es una función que puedes invocar directamente. Pasa esa misma función a un [agente](agent.md) o [servidor MCP](mcp.md) para que otros puedan usarla.

```sh
python -m pip install agent-inside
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

El SDK conserva las restricciones, los validadores y los serializadores de `Annotated` de Pydantic. Las llamadas directas de Python usan nombres de parámetros y devuelven valores de Python validados. Los agentes y MCP usan los alias de entrada del esquema y reciben resultados serializados. Al actualizar, revisa las anotaciones existentes, sobre todo los validadores o alias que antes se ignoraban. Usa validadores y funciones de creación de valores predeterminados sin efectos secundarios. La aprobación puede volver a validar al reanudar la operación.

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

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview=False` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata.

| Opción | Finalidad |
| --- | --- |
| `id` | Asignar a cada acción un ID estable, como `booking.update`. Las lecturas pueden omitirlo. |
| `preview` | Mostrar el cambio a quien decide. |

Para las estimaciones, registra una lectura que devuelva el precio. Cada agente o servidor MCP rechaza los ID duplicados, incluidos los de las lecturas. Consulta la [definición de la acción](approval.md#define-an-action) y la [referencia de Python](../reference/python.md#tool).

Usa siempre await con las acciones. Las lecturas directas conservan la convención de llamada síncrona o asíncrona de la función original.

Para permitir la ejecución inmediata, asigna valores predeterminados a los parámetros `revision` y `action_id`, que solo se pasan por nombre, y gestiona su ausencia.

## Solicitar aprobación

[Envía un formulario sin modelo](approval.md#request-approval-from-a-form) o [usa el chat](approval.md#request-approval-from-chat). Ambos usan el mismo [flujo de confirmación y recuperación](approval.md#confirm-or-decline).

Devuelve en la vista previa un `summary` y una `revision` privada que no estén en blanco, y un objeto `changes` no vacío. El campo opcional `warnings` es un array de cadenas. La vista previa serializada no puede superar los 16 KiB.

Envía argumentos JSON. Los validadores pueden generar modelos Pydantic, fechas, fechas con hora y decimales finitos. Mantén los validadores deterministas. Al aprobar, el SDK reconstruye los valores a partir de los argumentos guardados y vuelve a comprobar la oferta.

Activa DEBUG en el registrador `agent_inside.tools` para trazar las lecturas y acciones directas. Los manejadores asíncronos usan la cancelación de tareas de Python.

### Conflictos de versión

Si la revisión cambió y no se escribió nada, devuelve `{"status":"version_conflict"}`. Quien llama recibe `{"status":"not_executed"}`. Obtén una nueva vista previa y vuelve a pedir confirmación.

Las llamadas inmediatas no proporcionan revisión aprobada ni ID de acción. Para recuperar operaciones con almacenamiento persistente, usa la [aprobación en el hilo](approval.md).
