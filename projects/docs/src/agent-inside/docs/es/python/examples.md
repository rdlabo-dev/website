---
title: "Ejemplos"
sourceRevision: fa3ca7bea217bdbcf661833407f2b09623d92d00723257b6f50c4f80e8723ebf
---

Los ejemplos de inventario y recuperación funcionan con la [instalación básica](README.md). Para combinar chat y MCP, instala el [extra de MCP](mcp.md). Para la pantalla de inventario, ejecuta `python -m pip install starlette httpx2`. Estos ejemplos usan respuestas predefinidas y no requieren clave de API.

| Comience por… | Huya lejos del árbol raíz del repositorio. | ¿Qué debemos buscar? |
| --- | --- | --- |
| [Chat y MCP](../../examples/python/shared.py) | `python -I examples/python/shared.py` | Consulta el horario público, recupera un prompt y comprueba que tanto el chat como MCP ofrecen las 19:00 o las 20:00. |
| [Hilo persistente](../../examples/python/thread.py) | `python -I examples/python/thread.py` | SQLite se vuelve a abrir tras un fallo de conexión. El turno siguiente recuerda las cuatro plazas. |
| [Inventario](../../examples/python/inventory.py) | `python -I examples/python/inventory.py` | Dos lecturas indican que hay 12 botellas rojas y 4 botellas blancas. |
| [Pantalla de inventario](../../examples/python/screen.py) | `python -I examples/python/screen.py` | JSON y SSE devuelven la misma tarjeta para una tienda autenticada. Requiere Starlette y httpx2. |
| [Recuperación](../../examples/python/recovery.py) | `python -I examples/python/recovery.py` | Una respuesta perdida se recupera después del reinicio. SQLite contiene una sola reserva. |

## Inspeccionar una consulta

Cambie el stock rojo en el inventario y vuelva a ejecutar el ejemplo. La función escrita en el código consulta la base de datos para obtener el número de unidades disponibles. El proveedor de scripts selecciona los SKUs y forma el resultado.

## Inspeccionar una recuperación

La reserva se realiza antes de que el manejar el error pueda ocurrir. Después del reinicio, el sistema rechaza una solicitud diferente con el mismo ID. En cuanto a la solicitud original, el sistema lee el registro correspondiente y imprime `Reserved red.`, sin llamar a ningún modelo.

El ejemplo aprueba siempre la solicitud programada. Para que el usuario decida, [Vincula la aprobación a una vista previa.](confirmation.md).
