---
title: "Registrar funciones tipadas"
sourceRevision: 94c5e142a2098e237d4f3883ac86a31aada759c453979b365d25ea6d78578058
---

## Consultar mesas

Usa el restaurante al que el cliente tiene acceso para esta solicitud. El modelo indica el número de comensales. Tu aplicación decide qué restaurante consultar.

```python
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)
```

Pasa `tools=[tables]` a `Agent` u [ofrece la misma consulta por MCP](mcp.md). La cadena de documentación describe la consulta, los tipos de los parámetros definen la entrada y el tipo de retorno define el resultado público. Registra solo las funciones que el solicitante puede usar. Los nombres deben ser únicos.

## Vista previa de un cambio

Usa una misma función de vista previa para obtener un presupuesto y solicitar una aprobación. La acción declara las entradas. El parámetro `context`, que solo se puede pasar por nombre, recibe servicios privados del host. Reserva este nombre para datos de confianza. Antes de actualizar, cambia el nombre de cualquier parámetro de negocio llamado `context` que solo admita el paso por nombre.

```python
from agent_inside import Agent, action

def quote(guests, *, context):
    return context.booking.preview(guests)

@action(preview=quote, preview_enabled=lambda ctx: ctx.can_view)
def update(guests: int, *, context, expected_version):
    """Change the number of guests."""
    return context.booking.commit(guests, expected_version, context.operation_id)

def build_agent(model, approve):
    return Agent(model, actions=[update], contract_version="1", approve=approve,
                 enabled=lambda name, ctx: ctx.can_edit if name == "update" else ctx.can_view)
```

Para «¿Cuánto costaría para cuatro?», llama a `await agent.run(question, context=ctx)`. La lectura disponible es `preview_update`. Devuelve un resumen, los cambios y, si procede, advertencias. No puede consumir una aprobación. La función de vista previa debe carecer de efectos secundarios y devolver únicamente campos públicos y una revisión privada. Omite `preview_enabled` para mantener en privado toda la vista previa.

Para «Cambia la reserva a tres personas», proporciona también `operation=ctx.operation_id` y `journal=ctx.journal`. Solo entonces se puede ofrecer la acción versionada. El host vuelve a comprobar la titularidad, la versión y la idempotencia en la misma transacción. Consulta [Aprobación y recuperación](confirmation.md) y [Acciones de MCP](mcp.md#offer-a-change).

## Definir entradas

Usa parámetros con nombre. El SDK acepta `str`, `bool`, enteros seguros, valores `Literal` de un solo tipo, listas y objetos `TypedDict` no recursivos. Un parámetro que admite valores nulos, como `sku: str | None`, sigue siendo obligatorio. Asígnale el valor predeterminado `None` para poder omitirlo. Valida las reglas de negocio en el controlador.

## Validar el resultado de una lectura

Los resultados admiten los tipos de entrada, además de mediciones finitas de tipo `float` y colecciones de valores públicos de tipo `dict[str, T]`. Por ejemplo, `-> list[str]` comprueba cada hora devuelta por `tables`. Declara los campos públicos con un `TypedDict` y selecciónalos en la función. Si hay campos inesperados, la validación falla antes de que el resultado llegue al modelo o a MCP. El chat lanza `ValueError` y MCP devuelve un error de herramienta.

Antes de compartir una función existente, revisa toda la anotación de retorno. Los clientes de MCP pueden ver todos los nombres de los campos declarados, incluso los opcionales, y cada opción de `Literal`, aunque no se devuelva ningún registro coincidente. Usa un tipo público específico si un registro interno contiene campos privados.

```python
from typing import TypedDict

class PublicStock(TypedDict):
    available: int
    price: float

def stock(sku: str) -> PublicStock:
    """Check availability and price."""
    row = inventory.get(sku)
    return {"available": row.available, "price": row.price}
```

Si un registro de estructura fija tenía la anotación `dict` o `dict[str, Any]`, declara los campos públicos como en el ejemplo anterior. Para una colección, como las cantidades por tienda, usa `dict[str, int]` solo si se pueden revelar todas las claves y cantidades. Una anotación incompatible puede impedir que se cargue todo el catálogo de MCP.

Una función sin parámetros solo acepta una lista de argumentos vacía. Si omites la anotación de retorno, se conserva el comportamiento actual de los resultados JSON. Una anotación incompatible provoca un `TypeError` al registrar la lectura. Los comprobantes de las acciones conservan su propio [contrato de aprobación](confirmation.md).

Con varias lecturas y al menos un resultado anotado, el revisor integrado de Chat Completions puede ver firmas como `tables(guests) -> string[]`. Solo se incluyen las lecturas ofrecidas en ese paso. Ambos SDK omiten todo el resumen si supera las 4096 unidades de código UTF-16.

## Leer de una base de datos

Pasa una conexión SQLite autorizada y un [modelo](providers/README.md) a `ask_stock`.

```python
from agent_inside import Agent

async def ask_stock(db, model, question):
    def stock(sku: str) -> int:
        """Count bottles on hand for one SKU."""
        row = db.execute(
            "SELECT coalesce(sum(quantity), 0) FROM inventory WHERE sku = ?",
            (sku,),
        ).fetchone()
        return row[0]

    result = await Agent(model=model, tools=[stock]).run(question)
    if result.finish_reason != "completed":
        raise RuntimeError(result.finish_reason)
    return result.text
```

Usa controladores asíncronos para la entrada y salida de red. Los controladores síncronos se ejecutan directamente. Devuelve valores compatibles con JSON y copia los búferes mutables antes de devolverlos.

[Ejecuta el ejemplo de inventario con SQLite](examples.md) para ver dos lecturas en un turno.

## Seleccionar campos públicos

Si la función existente devuelve campos privados, proyecta el resultado antes de validarlo, paginarlo o compartirlo con el chat y MCP. La anotación de retorno de la proyección describe el resultado público.

```python
from agent_inside import read

def public_names(rows) -> list[str]:
    return [row["name"] for row in rows]

@read(to_model_output=public_names, paginate=True)
def inventory(*, context):
    """List wines in the current shop."""
    return context.shop.inventory()
```

Al llamar a `inventory` en tu propia aplicación sigues obteniendo las filas originales. Con la paginación activada, un primer resultado pequeño se mantiene intacto. Para resultados mayores, reúne los fragmentos de texto JSON con `nextCursor` y los mismos filtros. Descarta los fragmentos anteriores cuando `restarted` sea verdadero. Una página por sí sola no permite determinar el total. Cada llamada vuelve a comprobar el acceso y lee los datos actuales. Para usar un cursor nativo, omite `paginate`. Una acción puede usar `@action(to_model_output=...)` para seleccionar una cadena pública como comprobante. Si la acción usa una proyección, al completarse la operación, `journal.reconcile` debe devolver en `text` el comprobante sin procesar con la misma estructura. Ambas vías aplican la misma proyección. Sin ella, la conciliación debe devolver texto público.

## Preparar un borrador de cambio

```python
from agent_inside import Agent

def edit(guests: int):
    """Propose a party size for the user to review."""

def draft_agent(model):
    return Agent(model, proposals=[edit])
```

Una propuesta revisada devuelve `result.proposal` con `name` y `args`. La función describe el formulario y nunca se ejecuta. Muestra el borrador en tu aplicación. La escritura sigue requiriendo autorización y aprobación propias.
