---
title: "Python · Inicio rápido"
sourceRevision: ecb61c360ac6310c377f5416f1cdaaab53889c655244348449a889decafd6b79
---

Define una herramienta una vez y llámala directamente, desde un agente de chat o a través de un servidor MCP. Las tres vías comparten la comprobación de permisos y las reglas de aprobación.

## 1. Crear una herramienta

`@tool()` permite que los agentes y los clientes MCP usen una función de Python. El SDK verifica los argumentos y el resultado mediante las anotaciones de parámetros y del tipo de retorno.

En este ejemplo, un restaurante cobra `$50` por comensal. Sin modelo ni clave de API, modificaremos una reserva en memoria de dos a cuatro personas.

```sh
python -m pip install agent-inside
```

<!-- quickstart python -->

```python
from agent_inside import tool

booking = {"guests": 2}

def total(guests: int) -> int:
    return guests * 50

@tool(
    id="booking.update",
)
def update_booking(guests: int) -> str:
    """Change the number of guests on my booking."""
    booking["guests"] = guests
    return f"${total(guests)}"

result = update_booking(4)
print(result)  # $200
```

Llamar a `update_booking` actualiza la reserva de inmediato y devuelve `$200`. En los dos pasos siguientes añadiremos una comprobación de permisos y la posibilidad de revisar el precio.

## 2. Controlar el acceso con `enabled`

Usa `enabled` para controlar quién puede ejecutar una herramienta. Al llamarla, la aplicación puede pasar el ID o los permisos del usuario autenticado en `context`. El SDK llama a `enabled` con ese contexto.

```diff
  @tool(
      id="booking.update",
+     enabled=lambda guest: guest.can_change,
  )
- def update_booking(guests: int) -> str:
+ def update_booking(guests: int, *, context) -> str:
```

Devuelve `True` para permitir la llamada o `False` para denegarla. Aquí la aplicación ya comprobó el permiso del cliente y lo guardó en `context.can_change`.

```diff
- result = update_booking(4)
+ result = update_booking(4, context=context)
```

Si `can_change` es `False`, la llamada directa genera `PermissionError: Access denied` antes de modificar la reserva.

## 3. Previsualizar el cambio

Aunque el cliente tenga permiso para modificar una reserva, quizá quiera comprobar el precio. Añade `preview` para esperar su aprobación antes de actualizarla.

```diff
+ def preview(guests, *, context):
+     return {
+         "revision": str(booking["guests"]),
+         "summary": "Change my booking?",
+         "changes": {"guests": guests, "total": total(guests)},
+     }

  @tool(
      id="booking.update",
      enabled=lambda guest: guest.can_change,
+     preview=preview,
  )
```

Devuelve un `summary` breve y los `changes` propuestos para que el cliente los revise. El SDK usa la `revision` privada para detectar cambios en la reserva. Aquí solo puede cambiar el número de comensales. Cada ejemplo parte de la reserva original para dos.

| | Actual | Propuesta |
| --- | ---: | ---: |
| Comensales | 2 | 4 |
| Total | $100 | $200 |

Para una reserva real, incluye en la revisión todas las condiciones que afecten a la oferta. [Vuelve a comprobarla al guardar](approval.md#define-an-action) y escribe como máximo una vez por ID de acción.

## 4. Llamar directamente a la herramienta

Un formulario puede pasar el número de comensales directamente a `update_booking`. Con `preview` activado, el SDK usa [`storage` limitado a este cliente](approval.md#thread-storage) para conservar la oferta hasta que decida.

```python
result = await update_booking(4, context=context, storage=storage)
```

Si `result.status` es `pending`, la reserva sigue siendo para dos. Muestra `result.summary`, `result.changes`, las advertencias que haya y la caducidad. Si el cliente elige Aprobar, devuelve el `action_id` de la oferta mostrada a la misma función.

```python
result = await update_booking(
    action_id=result.action_id, action="approve", context=context, storage=storage
)
```

Usa `reject` si el cliente rechaza la oferta. Si `result.status` vuelve a ser `pending`, muestra la oferta nueva y espera otra decisión con su nuevo `action_id`. Solo `executed` confirma la actualización.

## 5. Usar la herramienta en el chat

Registra `update_booking` en `tools` para que el [modelo de chat](agent.md) proponga el número de comensales a partir de un mensaje. Tu aplicación sigue proporcionando `context` y `storage`. Usa la misma `version` al volver a abrir ofertas guardadas.

```python
from agent_inside import Agent

agent = Agent(model, tools=[update_booking], version="booking-v1")
result = await agent.run("Change my booking to four.", context=context, storage=storage)
```

[Pruébalo en el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval&sdk=py). Elige Aprobar en la oferta de `$200`. La demostración sube el precio a `$220` justo antes de que el SDK vuelva a comprobar la oferta.

La herramienta y sus argumentos no cambian. El nuevo precio requiere otra aprobación porque el cliente aceptó `$200`. El contador de escrituras se mantiene en 0 hasta que el cliente elige Aprobar $220.

## 6. Exponer la herramienta mediante MCP

Registra la misma herramienta en un [servidor MCP](mcp.md#approve-a-change-in-the-host) para que un cliente pueda solicitar un cambio de reserva. El cliente MCP proporciona el número de comensales. Tu aplicación sigue controlando la aprobación.

```python
from agent_inside.mcp import create_mcp_server

server = create_mcp_server(
    "restaurant", version="booking-v1", tools=[update_booking],
    storage=storage_for, approve=confirm_booking_change,
    context=authenticated_guest, allowed_hosts=["example.org"],
)
```

Tu aplicación proporciona las funciones de retorno. `authenticated_guest` identifica al solicitante, `storage_for` selecciona su almacenamiento y `confirm_booking_change` pide al cliente que apruebe o rechace la oferta.

[Opciones de la herramienta](tools.md) · [Aprobación y almacenamiento](approval.md) · [Entornos de ejecución compatibles](../README.md#runtime-support)
