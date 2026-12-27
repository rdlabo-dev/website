---
title: "Referencia de la API de almacenamiento (Python)"
sourceRevision: c30c333bdc401ef190697899fbcbf1ae9e062d807cc4f75be58b878d8527a1f7
---

## Qué devuelve `restore`

Pasa el `thread_id` guardado con el mismo `storage` limitado al ámbito y un `context` actualizado y autenticado. Conserva la versión del contrato y los nombres de herramientas autorizadas. Un chat sin propuesta guardada, escritura reservada ni comprobante puede [reanudarse con lecturas adicionales](../migration.md#add-reads-to-a-saved-chat). Abre otro chat para una acción nueva. `agent.restore` lee el hilo guardado sin llamar al modelo ni ejecutar herramientas.

- `history` contiene los mensajes conservados en orden. Cada uno tiene un `role` (`user` o `assistant`) y un texto `content`.
- `status` y los demás [campos del resultado](python-agent.md#result) describen el último turno guardado. La propuesta pendiente se guarda aparte de los mensajes. La pregunta del comensal sigue siendo el último mensaje hasta que se resuelve la propuesta.
- Si la propuesta ha caducado, `status` vale `None`. Puedes seguir mostrando los mensajes conservados.
- Una respuesta completada sigue disponible en `output` aunque la pregunta y la respuesta superen el límite de 16 KiB del historial. En ese caso, `history` queda vacío.

## ThreadStorage

Los [adaptadores de almacenamiento integrados](python-storage-adapters.md) guardan una instantánea de todo el hilo. Las implementaciones personalizadas siguen el mismo contrato de lectura y escritura.

Los [tipos del SDK](../../sdk/python/agent_inside/_types.py) definen dos métodos asíncronos. Vincula cada instancia de almacenamiento al [ámbito autorizado](../python/storage.md#how-storage-works) de la solicitud. El SDK pasa el ID del hilo sin procesar a ambos métodos.

### `load` y `save`

```python
from agent_inside import ThreadStorage, Thread, Message
```

| Método asíncrono | Resultado al finalizar la espera |
| --- | --- |
| `load(thread_id: str, /)` | `Thread \| None` |
| `save(thread_id: str, thread: Thread, added: list[Message], /)` | `bool` |

- `load` devuelve un [hilo](#thread-fields) confirmado o `None` si no existe.
- `save` comprueba la versión y escribe el hilo de forma atómica. Con la versión cero, créalo solo si no existe. En los demás casos, exige que la versión almacenada coincida. Guarda `version + 1` y devuelve `True` tras confirmar.
- Si hay un conflicto de versiones, no escribas nada y devuelve `False`. Si falla el almacenamiento, lanza una excepción.

## Campos del hilo

| Campo | Qué almacenar |
| --- | --- |
| `state` | Estado de ejecución opaco. Conserva la cadena intacta. |
| `messages` | Conserva los mensajes actuales intactos y en orden. Cada mensaje tiene un `message_id` numérico, un `role` de valor `user` o `assistant` y texto `content`. Los ID aumentan dentro del hilo y pueden no ser consecutivos. |
| `compression` | Objeto de notas opcional. El formato admitido v1 incluye el último `message_id` del asistente cubierto, `version` con valor 1, un `summary` y una lista de `goals`. Cada objetivo contiene una cadena `goal` y una lista de `constraints`. Las notas sin versión de SDK anteriores tienen los mismos campos salvo `version`. Devuelve el objeto JSON almacenado sin interpretar su versión. Omite los valores que no sean objetos JSON válidos. Si no hay notas, borra las anteriores. |
| `version` | Número de guardados confirmados. Al guardar, es la versión esperada antes de escribir, inicialmente cero. |

Los mensajes del asistente pueden incluir un array opcional `tools`. Cada consulta contiene `name`, el objeto JSON `input`, el valor JSON validado `output` y, si se ha configurado, `tool_id`. Sustituye la instantánea cada vez que guardes los datos para eliminar las entradas caducadas. El archivo `added` y el historial de chat restaurado solo contienen texto. Los almacenes que reconstruyen los mensajes a partir de ese archivo, como el ejemplo de SQL normalizado, pierden el [contexto de las consultas](context.md#conversation-history). Si solo quieres conservar el texto, omite `tools` al guardar los mensajes.

Si distribuyes `Compression` entre varias tablas normalizadas, guarda juntos el ID del mensaje cubierto, la versión del formato y el resumen. Conserva el orden de las filas de `CompressionGoal` y de las restricciones de cada objetivo. Al cargar, reconstruye las listas en ese orden, incluidas las listas vacías. Sustituye las notas y las filas secundarias en la misma transacción en la que guardes el hilo. Si al guardar falta `compression`, elimina las notas anteriores y sus filas secundarias.

El entorno de ejecución interpreta las notas sin versión como v1. Añadir campos requiere una versión nueva del formato. Si las notas están mal formadas, contienen campos desconocidos o usan una versión no admitida, las ignora y elimina en el siguiente guardado. Los mensajes conservados, aprobaciones pendientes, reservas de escritura inciertas y comprobantes siguen siendo recuperables. Un proceso con un SDK anterior puede descartar notas de otro más reciente. Coordina las actualizaciones al cambiar de formato.

El `version` del hilo cuenta los guardados de forma independiente del `version` del agente, que identifica el contrato de las herramientas.

[Guardar un hilo y sus mensajes en SQL](../python/storage.md#sqlite-example)
