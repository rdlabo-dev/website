---
title: "Conversaciones"
sourceRevision: 575c8b660a941c9b3bdd66b1e56996a6e268e1dd8673978c69f3239afe46ac60
---

La pregunta «¿Y para seis?» se entiende tras [la primera consulta de disponibilidad](README.md). Crea un hilo una sola vez y llama a `await thread.run(question, context=shop)` en cada turno. `thread.stream` acepta las mismas opciones. Cada hilo procesa sus turnos en serie y solo añade pares completos de pregunta y respuesta. Si el usuario corrige la solicitud durante el turno, la pregunta guardada incluye, en orden, las correcciones confirmadas por la cola de control. Las correcciones sin procesar permanecen en la cola. Consulta las [opciones de ejecución](api.md).

## Continuar una conversación

Guarda una instantánea en un almacén de confianza. Búscala por el inquilino y el usuario autenticados. Carga por separado los servicios actuales del solicitante en cada solicitud.

```python
async def reply(agent, question, shop, owner, saved=None):
    thread = (agent.resume_thread(saved, scope=owner) if saved is not None
              else agent.start_thread(scope=owner))
    result = await thread.run(question, context=shop)
    return result, thread.snapshot()
```

Usa una cadena estable y no vacía para identificar al propietario. No se puede reanudar la instantánea desde otro ámbito. Nunca aceptes una instantánea ni un ámbito enviados por el cliente. La instantánea contiene el identificador del hilo, el ámbito y la transcripción. No contiene servicios ni autoridad para aprobar. Si varios procesos pueden atender una conversación, mantén bloqueado el almacén durante la carga, la ejecución y el guardado. Define una política de retención de las respuestas guardadas. Si ya gestionas el historial, `agent.run(question, prior=pairs)` acepta pares ordenados de pregunta y respuesta.

## Reanudar una acción

El historial proporciona contexto al modelo. Una aprobación pendiente o una escritura de resultado incierto también requiere el [identificador de operación y el diario originales](confirmation.md).

## Recuperar tras un reinicio

[Ejecuta el ejemplo de SQLite](../../examples/python/thread.py) con `python -I examples/python/thread.py`. Tras perder la conexión, vuelve a abrir la base de datos y responde a una pregunta de seguimiento a partir del turno completado.

Para conversaciones persistentes, pasa `storage=store` a `Agent`. El host proporciona un gestor de contexto asíncrono `store(scope, thread_id)` que mantiene un bloqueo exclusivo durante todo el turno. Proporciona un objeto con los métodos asíncronos `load()` y `save(snapshot)`. La carga devuelve el diccionario guardado o `None` para una conversación nueva. Cada guardado debe confirmarse por separado, incluso si se interrumpe el resto del turno. Usa un ámbito de propietario de confianza y un diario de operaciones independiente del almacén.

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

Empieza con `agent.start_thread(scope=owner)`. Conserva el identificador del hilo y pasa un `run_id` único generado por el servidor a `thread.run` antes de empezar. La recuperación reinicia una lectura con la pregunta guardada y el historial completado. Vuelve a proporcionar los permisos actuales y el presupuesto original. Un presupuesto persistente requiere un valor de `budget.scope` estable y no vacío. La recuperación y el descarte requieren el mismo ámbito de cuenta. Guarda el saldo en un almacén de confianza. Si se agota el presupuesto durante la aprobación, la decisión sigue pendiente. El hilo guarda cada corrección antes de confirmarla a la cola. Repetir la inferencia puede generar cargos.

Para las acciones, usa un agente versionado y pasa los valores originales de `operation` y `journal` en ambas llamadas. Una operación ya reclamada se reanuda mediante conciliación. Nunca crees una operación nueva para eludir un resultado incierto. Usa [discard](confirmation.md#cancel-before-dispatch) para detener una solicitud pendiente. Los turnos con puntos de control rechazan `output`. Para turnos tipados, usa un hilo gestionado mediante instantáneas.
