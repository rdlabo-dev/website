---
title: "Herramienta · Python"
sourceRevision: a034f02fec19861fbab823b4e8e065b86f87c0b7ebcdb26ce252322d2a7e11da
---

## @tool()

El nombre de la función pasa a ser el de la herramienta en el chat y MCP.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `id` | string | Acciones | Ninguno | Identificador estable y único dentro del registro. |
| `enabled` | Booleano o predicado | MCP | [Según el solicitante](#context-and-permissions) | Comprueba el contexto del solicitante actual. |
| `preview` | Función | Acciones | Solo lectura | Calcula la [oferta](approval.md#define-an-action) sin escribir. |
| `Docstring` | str | Chat y MCP | Ninguno | Explica cuándo llamar a la herramienta. |
| `Parameter annotations` | Tipos de Python | Entradas | — | Valida los argumentos. Usa valores predeterminados para los parámetros opcionales. |
| `Return annotation` | Tipo de Python | Sí | — | Valida el resultado público. |

Pasa los tres primeros ajustes al decorador. Usa `inputs` para examinar el modelo de entrada. La vista previa recibe las entradas con nombre y `context`. El cuerpo de la función ejecuta la operación. Si usas los parámetros inyectados `context`, `revision` y `action_id`, decláralos para que solo se pasen por nombre.

## Esquemas

En registros, un [TypedDict](../../test/tools.py) puede exponer horarios disponibles y precios sin revelar notas privadas.

El SDK conserva las restricciones, los validadores y los serializadores de `Annotated` de Pydantic. Las llamadas directas de Python usan nombres de parámetros y devuelven valores de Python validados. Los agentes y MCP usan los alias de entrada del esquema y reciben resultados serializados. Al actualizar, revisa las anotaciones existentes, sobre todo los validadores o alias que antes se ignoraban. Usa validadores y funciones de creación de valores predeterminados sin efectos secundarios. La aprobación puede volver a validar al reanudar la operación.

Usa una cadena única y no vacía para cada alias de entrada. Por ejemplo, `quantity: Annotated[int, Field(validation_alias="units")]` acepta `quantity=2` en Python y `{"units": 2}` mediante MCP. Al aprobar, se guarda el JSON original y se vuelve a validar al restaurar la propuesta. No se admiten rutas de alias ni alias alternativos.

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

## Llamadas directas

Las lecturas aceptan `context` si se ha declarado. Los demás controles se aplican a las acciones.

Pasa los argumentos de la función y especifica por nombre los controles siguientes. Para una decisión, omite los argumentos originales. Para recuperar, pasa el ID del hilo al método `restore` de la acción. Las llamadas que solicitan aprobación devuelven un [Result](agent.md#result). La recuperación también puede devolver `None`.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `context` | Definido por la aplicación | Si hace falta | Ninguno | Permisos y servicios actuales. |
| `storage` | [Almacenamiento de hilos](approval.md#thread-storage) | Propuesta, decisión y recuperación | Ninguno | Limita el ámbito al solicitante y al recurso. |
| `version` | string | No | `id` de la herramienta | Versión del contrato para acciones guardadas. |
| `preview` | Boolean | No | `True` | Solicita aprobación para una propuesta nueva. |
| `approval_timeout_ms` | Entero | No | 900000 | Vigencia de cada oferta en milisegundos, siempre positiva. |
| `action_id` | string | Decisión | — | Identifica la oferta pendiente. |
| `action` | string | Decisión | — | `approve` o `reject`. |
| `thread_id` | string | Recuperación | — | Hilo que se debe volver a abrir. |

## Acciones

Por defecto, las acciones solicitan aprobación. Pasa `storage` con el ámbito adecuado a la función o al agente. Establece `preview=False` únicamente en código de confianza del anfitrión cuando la aplicación autorice la ejecución inmediata.

Para las estimaciones, registra una lectura que devuelva el precio. Cada agente o servidor MCP rechaza los ID duplicados, incluidos los de las lecturas. Consulta la [definición de la acción](approval.md#define-an-action) y la [referencia de Python](../reference/python.md#tool).

Usa siempre await con las acciones. Las lecturas directas conservan la convención de llamada síncrona o asíncrona de la función original.

Para permitir la ejecución inmediata, asigna valores predeterminados a los parámetros `revision` y `action_id`, que solo se pasan por nombre, y gestiona su ausencia.

## Solicitar aprobación

[Envía un formulario sin modelo](approval.md#request-approval-from-a-form) o [usa el chat](approval.md#request-approval-from-chat). Ambos usan el mismo [flujo de confirmación y recuperación](approval.md#confirm-or-decline).

Envía argumentos JSON. Los validadores pueden generar modelos Pydantic, fechas, fechas con hora y decimales finitos. Mantén los validadores deterministas. Al aprobar, el SDK reconstruye los valores a partir de los argumentos guardados y vuelve a comprobar la oferta.

Activa DEBUG en el registrador `agent_inside.tools` para trazar las lecturas y acciones directas. Los manejadores asíncronos usan la cancelación de tareas de Python.

### Conflictos de versión

Si la revisión cambió y no se escribió nada, devuelve `{"status":"version_conflict"}`. Quien llama recibe `{"status":"not_executed"}`. Obtén una nueva vista previa y vuelve a pedir confirmación.

Las llamadas inmediatas devuelven la salida validada o `{"status":"not_executed"}`. Omite la versión y el tiempo de espera. No proporcionan revisión aprobada ni ID de acción. Para recuperar operaciones con almacenamiento persistente, usa la [aprobación en el hilo](approval.md).
