---
title: "Herramientas (Python)"
sourceRevision: 673c34ae634c1e549daeaae59c8c13d967a931d6bf1cd5834697127a8e20c09a
---

Una herramienta es una función de la aplicación con una descripción y esquemas de entrada y salida. Tomemos `tables`, que consulta la disponibilidad de mesas.

```python id=tools-define-tables
from agent_inside import memory_storage, tool
from pydantic import PositiveInt

storage = memory_storage()

@tool(enabled=True)
def tables(guests: PositiveInt) -> list[str]:
    """Check table availability tonight"""
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

Esta guía explica el decorador `@tool`, las anotaciones de función y cómo ampliar y probar una herramienta.

## Estructura de una herramienta

El SDK crea los esquemas de entrada y salida a partir de anotaciones de tipo. El parámetro `guests` usa el tipo `PositiveInt` de Pydantic para exigir un entero positivo.

| Definición | Finalidad | Ejemplo en `tables` |
| --- | --- | --- |
| Cadena de documentación | Explicar la herramienta al modelo de chat y a clientes MCP | «Consultar las mesas disponibles esta noche» |
| `enabled` | Definir la disponibilidad con un booleano o función | `True` permite consultar a cualquiera |
| Anotación del parámetro | Validar argumentos antes de ejecutar | Exigir un entero positivo para `guests` |
| Anotación del retorno | Validar el valor devuelto | Esperar una lista de horarios en texto. Una lista vacía `[]` es válida si no hay mesas |
| Cuerpo de la función | Ejecutar con argumentos validados | Devolver `19:00` y `20:00` para cuatro o solo `20:00` para seis |

## Ampliar una herramienta

### 1. Reutilizar una función existente

Supón que la pantalla de búsqueda ya usa `find_tables`. Si duplicas las reglas en la herramienta, tendrás que modificar ambos sitios cada vez que cambie el horario o el máximo de comensales.

```python id=tools-find-tables
def find_tables(guests: int) -> list[str]:
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

Sustituye la lógica de disponibilidad de `tables` por una llamada a `find_tables`.

```diff id=tools-reuse-function
-     if guests > 6:
-         return []
-     return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
+     return find_tables(guests)
```

### 2. Pasar datos de la aplicación mediante `context`

«¿Hay mesa para cuatro esta noche?» indica el tamaño del grupo. La aplicación decide si el usuario puede consultar la disponibilidad. Pasa la cantidad a `tables` y los datos del usuario autenticado aparte mediante `context`.

Define un tipo `Context` para el ID y los permisos del usuario autenticado. Anota `context` explícitamente para detectar si falta el ID o se ha escrito mal un permiso al comprobar los tipos.

```python id=tools-context
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

context: Context = Context("U1", "readonly")
```

### 3. Controlar el acceso con `enabled`

Si `enabled` vale `True`, incluso los usuarios con permiso `none` pueden consultar la disponibilidad. Proporciona una función que compruebe el acceso de lectura de cada usuario.

El SDK pasa el `context` de tu aplicación a la función que proporcionas como `enabled`.

```diff id=tools-restrict-access
- @tool(enabled=True)
+ @tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
  def tables(guests: PositiveInt) -> list[str]:
      """Check table availability tonight"""
      return find_tables(guests)
```

U1 tiene acceso `readonly`, así que la comprobación devuelve `True`. La herramienta llama a `find_tables` y devuelve los horarios disponibles para cuatro.

```python id=tools-call-with-context
times = tables(4, context=context, storage=storage)
print(times)  # ['19:00', '20:00']
```

Con permiso `none`, la comprobación devuelve `False`. Una llamada directa a `tables` genera `PermissionError: Access denied` antes de ejecutar `find_tables`. Un resultado vacío `[]` indica que se completó la consulta, pero no había mesas disponibles.

## Devolver solo los campos públicos

Supón que la aplicación necesita el ID del proveedor, pero quien consulta el precio de un vino solo necesita su nombre y su precio. Conserva el registro completo en la aplicación. Selecciona los campos permitidos durante la lectura, antes de que el resultado llegue al chat o a MCP. Un validador puede aceptar campos adicionales y dejarlos intactos.

```python id=tools-public-fields
from typing import TypedDict

class Wine(TypedDict):
    id: int
    name: str
    price: int
    supplier_id: str

def find_wine(id: int) -> Wine:
    return {"id": id, "name": "Riesling", "price": 3200, "supplier_id": "internal"}

class PublicWine(TypedDict):
    name: str
    price: int

@tool(enabled=True)
def wine(id: int) -> PublicWine:
    """Look up a wine and its public price in JPY."""
    record = find_wine(id)
    return {"name": record["name"], "price": record["price"]}

print(wine(1))  # {'name': 'Riesling', 'price': 3200}
```

Una llamada directa a la herramienta también devuelve solo esos campos. Si una parte de la aplicación necesita el registro completo y tiene permiso para acceder a él, llama allí a la función original. Excluye del esquema y de la descripción públicos los nombres, ejemplos y valores predeterminados privados. Los clientes MCP pueden leer los resultados estructurados aunque personalices el texto que se muestra.

## Probar una herramienta

### 1. Probar sin modelo

Llama a `tables` directamente para probar cada cantidad de personas sin modelo ni clave de API.

```python id=tools-test-availability
from pydantic import ValidationError

assert tables(4, context=context, storage=storage) == ["19:00", "20:00"]
assert tables(6, context=context, storage=storage) == ["20:00"]
assert tables(7, context=context, storage=storage) == []
try:
    tables(0, context=context, storage=storage)
except ValidationError:
    pass
else:
    raise AssertionError("The tool accepted a party size of zero")
```

Para siete, el resultado está vacío porque no hay mesas lo bastante grandes. Cero no es una cantidad válida, así que la prueba espera una excepción.

### 2. Probar el control de acceso

La prueba anterior usaba el permiso `readonly`. Prueba la misma consulta para cuatro con acceso completo (`readwrite`) y sin acceso (`none`).

```python id=tools-test-permissions
editor: Context = Context("U1", "readwrite")
denied: Context = Context("U1", "none")

assert tables(4, context=editor, storage=storage) == ["19:00", "20:00"]
try:
    tables(4, context=denied, storage=storage)
except PermissionError:
    pass
else:
    raise AssertionError("The tool allowed a lookup without read access")
```

## Usar varias herramientas

Permite consultar las reservas propias además de la disponibilidad. La herramienta de consulta de reservas `get_booking` usa el mismo tipo `Context` que `tables`.

Comprueba el permiso de lectura en `enabled` y la titularidad en el cuerpo de la función. El parámetro `context`, que solo se pasa por nombre, lleva los datos del usuario autenticado y no forma parte del esquema de entrada.

```python id=tools-get-booking
from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID"""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}
```

Agrupa ambas funciones en `tools`. El chat y MCP las exponen como `tables` y `get_booking`.

```python id=tools-collect-tools
tools = [tables, get_booking]
```

Pasa `tools` a `Agent` o `create_mcp_server()` para registrar ambas herramientas. El ejemplo supone que tienes un modelo de chat llamado `model` y una función `authenticated_guest` que devuelve un `Context` por solicitud autenticada.

```python id=tools-register-tools
from agent_inside import Agent
from agent_inside.mcp import create_mcp_server

agent = Agent(model, tools=tools)
app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=authenticated_guest, allowed_hosts=["booking.example.com"],
)
```

Como las herramientas comparten el tipo `Context`, basta con pasar los datos del usuario autenticado una vez por solicitud.

- Para el chat, pasa `context` y `storage` como argumentos con nombre a `agent.run()`.
- Para MCP, la función `authenticated_guest` suministrada como `context` devuelve los datos del usuario autenticado por solicitud.

Con permiso `readonly`, U1 ve `tables` y `get_booking` en la respuesta MCP de `tools/list`. Con `none` no aparece ninguna herramienta y el modelo de chat tampoco recibe ninguna.

Para comprobar todo el proceso de chat y aprobación, [prueba el agente sin conexión](../testing.md).

## Resumen

Has reutilizado `find_tables`, añadido validación de entrada y salida y comprobado el acceso de cada usuario. Has probado las tres cosas sin modelo ni clave de API.

Cada herramienta nueva puede definir su comportamiento y reglas de acceso. Una misma implementación y las mismas pruebas cubren las llamadas directas, el chat y MCP.
