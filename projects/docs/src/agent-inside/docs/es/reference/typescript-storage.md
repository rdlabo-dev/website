---
title: "Referencia de la API de almacenamiento (TypeScript)"
sourceRevision: 8441193669ab78f8d447928b12d89c27b895ab813d4d218f9496bc2e2fcb9aef
---

## Qué devuelve `restore`

Pasa el ID del hilo guardado como primer argumento de `agent.restore()`. En el segundo, proporciona almacenamiento limitado a la conversación original. Si las herramientas necesitan datos del usuario, incluye `context` con los permisos actuales. Conserva la versión del contrato y los nombres de herramientas autorizadas. Un chat sin propuesta guardada, escritura reservada ni comprobante puede [reanudarse con lecturas adicionales](../migration.md#add-reads-to-a-saved-chat). Abre otro chat para una acción nueva.

El método `agent.restore()` lee el hilo guardado sin llamar a modelos ni herramientas.

- `history` contiene los mensajes conservados en orden. Cada uno tiene un `role` (`user` o `assistant`) y un texto `content`.
- `status` y los demás [campos del resultado](typescript-agent.md#result) describen el último turno guardado. La propuesta pendiente se guarda aparte de los mensajes. La pregunta del comensal sigue siendo el último mensaje hasta que se resuelve la propuesta.
- Si la propuesta ha caducado, `status` vale `null`. Puedes seguir mostrando los mensajes conservados.
- Una respuesta completada sigue disponible en `output` aunque la pregunta y la respuesta superen el límite de 16 KiB del historial. En ese caso, `history` queda vacío.

## ThreadStorage

Los [adaptadores de almacenamiento integrados](typescript-storage-adapters.md) guardan una instantánea de todo el hilo. Las implementaciones personalizadas siguen el mismo contrato de lectura y escritura.

Los [tipos del SDK](../../sdk/typescript/core/src/types.ts) definen dos métodos asíncronos. Vincula cada instancia de almacenamiento al [ámbito autorizado](../typescript/storage.md#how-storage-works) de la solicitud. El SDK pasa el ID del hilo sin procesar a ambos métodos.

### `load` y `save`

```ts
import type { ThreadStorage, Thread, Message } from '@agent-inside/core'
```

| Método | Valor devuelto |
| --- | --- |
| `load(id: string)` | `Promise<Thread \| undefined>` |
| `save(id: string, thread: Thread, added: Message[])` | `Promise<boolean>` |

- `load` devuelve un [hilo](#thread-fields) confirmado o `undefined` si no existe.
- `save` comprueba la versión y escribe el hilo de forma atómica. Con la versión cero, créalo solo si no existe. En los demás casos, exige que la versión almacenada coincida. Guarda `version + 1` y devuelve `true` tras confirmar.
- Si hay un conflicto de versiones, no escribas nada y devuelve `false`. Si falla el almacenamiento, lanza una excepción.

## Campos del hilo

| Campo | Qué almacenar |
| --- | --- |
| `state` | Estado de ejecución opaco. Conserva la cadena intacta. |
| `messages` | Conserva los mensajes actuales intactos y en orden. Cada mensaje tiene un `messageId` numérico, un `role` de valor `user` o `assistant` y texto `content`. Los ID aumentan dentro del hilo y pueden no ser consecutivos. |
| `compression` | Objeto de notas opcional. El formato admitido v1 incluye el último `messageId` del asistente cubierto, `version` con valor 1, un `summary` y una lista de `goals`. Cada objetivo contiene una cadena `goal` y una lista de `constraints`. Las notas sin versión de SDK anteriores tienen los mismos campos salvo `version`. Devuelve el objeto JSON almacenado sin interpretar su versión. Omite los valores que no sean objetos JSON válidos. Si no hay notas, borra las anteriores. |
| `version` | Número de guardados confirmados. Al guardar, es la versión esperada antes de escribir, inicialmente cero. |

Los mensajes del asistente pueden incluir un array opcional `tools`. Cada consulta contiene `name`, el objeto JSON `input`, el valor JSON validado `output` y, si se ha configurado, `toolId`. Sustituye la instantánea cada vez que guardes los datos para eliminar las entradas caducadas. El archivo `added` y el historial de chat restaurado solo contienen texto. Los almacenes que reconstruyen los mensajes a partir de ese archivo, como el ejemplo de SQL normalizado, pierden el [contexto de las consultas](context.md#conversation-history). Si solo quieres conservar el texto, omite `tools` al guardar los mensajes.

Si distribuyes `Compression` entre varias tablas normalizadas, guarda juntos el ID del mensaje cubierto, la versión del formato y el resumen. Conserva el orden de las filas de `CompressionGoal` y de las restricciones de cada objetivo. Al cargar, reconstruye las listas en ese orden, incluidas las listas vacías. Sustituye las notas y las filas secundarias en la misma transacción en la que guardes el hilo. Si al guardar falta `compression`, elimina las notas anteriores y sus filas secundarias.

El entorno de ejecución interpreta las notas sin versión como v1. Añadir campos requiere una versión nueva del formato. Si las notas están mal formadas, contienen campos desconocidos o usan una versión no admitida, las ignora y elimina en el siguiente guardado. Los mensajes conservados, aprobaciones pendientes, reservas de escritura inciertas y comprobantes siguen siendo recuperables. Un proceso con un SDK anterior puede descartar notas de otro más reciente. Coordina las actualizaciones al cambiar de formato.

El `version` del hilo cuenta los guardados de forma independiente del `version` del agente, que identifica el contrato de las herramientas.

[Guardar un hilo y sus mensajes en SQL](../examples/typescript-storage.md)
