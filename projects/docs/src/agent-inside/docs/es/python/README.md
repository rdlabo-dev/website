---
title: "Herramienta · Python"
sourceRevision: 1d88648045fa1ec446d5bc159e0b027691b6df47dc27105f440fe6a8b805a0cd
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

Los agentes y MCP requieren aprobación para los cambios. Al llamar a una acción como función, esta se ejecuta de inmediato por defecto.

| Opción | Finalidad |
| --- | --- |
| `id` | Asignar a cada acción un ID estable, como `booking.update`. Las lecturas pueden omitirlo. |
| `preview` | Mostrar el cambio a quien decide. |
| `preview_in_chat` | Permitir también al modelo solicitar una estimación de solo lectura. |
| `reconcile` | Buscar el comprobante por ID de acción si se pierde la respuesta. |

Elige una opción de vista previa. Proporciona `reconcile` para agentes y MCP. Cada agente o servidor MCP rechaza los ID duplicados, incluidos los de las lecturas. Consulta la [definición de la acción](approval.md#define-an-action) y la [referencia de Python](../reference/python.md#tool).

## Vista previa y guardado en un mismo endpoint

Si el formulario tiene su propio flujo de aprobación, activa el modo de vista previa en el código del servidor. Pasa la reserva autenticada como contexto. Acepta del cliente únicamente la entrada y el hash opcional.

```python
def quote(guests, *, context):
    return context.quote(guests)


@tool(id="booking.update", enabled=lambda booking: booking.can_change, preview=quote)
def update(guests: int, *, context) -> int:
    return context.save(guests)


async def submit(booking, guests, received_hash=None):
    return await update(guests, context=booking, preview=True, hash=received_hash)
```

1. Omite el hash para obtener `{preview, hash}`. Muestra el resumen, los cambios y las advertencias que haya. La revisión se mantiene privada.
2. Tras la confirmación, envía la misma entrada y el hash recibido. Si el hash coincide, la acción se ejecuta una vez por llamada sin volver a generar la vista previa y devuelve la salida validada. Si no coincide, se devuelve una vista previa nueva. La respuesta de la vista previa debe tener una estructura distinta de la salida.
3. Antes de escribir, vuelve a comprobar en tu servicio el acceso, el destino y las condiciones actuales. El hash abarca el ID de la herramienta y la entrada JSON validada. Cualquiera puede calcularlo. No demuestra que haya consentimiento ni que los datos estén actualizados, y tampoco impide que se repitan las solicitudes.

Si el manejador del cambio devuelve `{"status":"version_conflict"}`, la llamada directa solo devuelve `{"status":"not_executed"}`. Vuelve a cargar el registro y solicita una nueva decisión. El esquema de éxito solo se aplica a las escrituras completadas.

El modo de vista previa usa la misma entrada JSON normalizada para calcular el hash, generar la vista previa y ejecutar la acción. Usa cadenas como claves y arrays explícitos cuando importe el orden. Usa el mismo SDK en ambas solicitudes.

Las llamadas directas comprueban `enabled` y validan la entrada y el resultado de la ejecución. No proporcionan una revisión ni un ID de acción gestionados por el SDK. Tu aplicación se encarga de la aprobación y de gestionar los envíos duplicados. Para poder recuperar la operación incluso tras un reinicio, usa la [aprobación en el hilo](approval.md).

En las acciones, reserva `preview` y `hash` para quien llama. Para admitir ambas vías, asigna valores predeterminados a los parámetros `revision` y `action_id`, que solo se pasan por nombre, y gestiona explícitamente su ausencia.
