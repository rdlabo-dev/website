---
title: "Conversaciones"
sourceRevision: 8ca1c07f76b758e9cec2eb9088c1c03891d1abc50421d440738f6e1c0c167f68
---

«¿Para seis?» tiene sentido tras [la primera consulta de disponibilidad](README.md). Crea un hilo una vez y llama a `await thread.run(question, context=shop)` en cada turno. `thread.run_streamed` acepta las mismas opciones. Cada hilo procesa los turnos en serie y solo añade pares completos de pregunta y respuesta. Si el usuario corrige la solicitud durante el turno, la pregunta guardada incluye en orden cada corrección confirmada por la cola de control. Las pendientes permanecen en la cola. Consulta las [opciones de ejecución](api.md).

## Continuar una conversación

Conecta un almacén una vez y usa un ámbito de propietario de confianza de tu aplicación.

```python
async def reply(agent, store, owner, question, shop, thread_id=None):
    saved = agent.threads(store)
    thread = (saved.resume_thread(thread_id, scope=owner) if thread_id is not None
              else saved.start_thread(scope=owner))
    return thread.id, await thread.run(question, context=shop)
```

Usa una cadena de propietario estable y no vacía. Nunca aceptes ámbitos del cliente. Cambia de ámbito cuando las mismas herramientas expongan registros distintos. Si cambia el conjunto de herramientas, inicia otro hilo. Define una política de retención de respuestas. Si ya gestionas el historial, `agent.run(question, prior=pairs)` acepta pares ordenados de preguntas y respuestas.

## Reanudar una acción

Para un hilo guardado, muestra la vista previa pendiente del [diario](confirmation.md) y vincula la decisión del usuario al `interrupt_id` devuelto.

```python
async def decide(thread, pending, approved, journal, shop):
    return await thread.resume(pending.interrupt_id, approved=approved,
                               journal=journal, context=shop)
```

Para aprobar, la función `approve` del host debe verificar el registro exacto y los permisos vigentes. Si cambia la vista previa, hace falta otra decisión. Usa `recover` si se pierde una respuesta. No permite aprobar un cambio pendiente.

## Recuperar tras un reinicio

[Ejecuta el ejemplo de SQLite](../../examples/python/thread.py) con `python -I examples/python/thread.py`. Tras perder la conexión, vuelve a abrir la base de datos y responde a una pregunta de seguimiento a partir del turno completado.

Para conversaciones persistentes usa `agent.threads(store)`. El host proporciona un gestor de contexto asíncrono `store(scope, thread_id)` que mantiene un bloqueo exclusivo durante el turno y entrega un objeto con métodos asíncronos `load()` y `save(snapshot)`. La carga devuelve el diccionario guardado o `None` para conversaciones nuevas. Cada guardado debe confirmarse de forma independiente aunque se interrumpa el turno. Usa un ámbito de propietario de confianza y un diario de operaciones separado del almacén.

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

Empieza con `agent.start_thread(scope=owner)`. Conserva el ID del hilo y pasa un `run_id` único generado por el servidor a `thread.run` antes de empezar. La recuperación reinicia la consulta con la pregunta guardada y el historial completado. Vuelve a proporcionar los permisos actuales y el presupuesto original. Un presupuesto persistente exige un `budget.scope` estable y no vacío. Recuperar y descartar requieren el mismo ámbito de cuenta. Guarda el saldo en almacenamiento de confianza. Si el presupuesto detiene la aprobación, la decisión pendiente sigue disponible. El hilo guarda cada corrección antes de confirmarla a la cola. Repetir la inferencia puede generar cargos. Para acciones usa un agente versionado y pasa los valores originales de `operation` y `journal` en ambas llamadas. Una operación reclamada se reanuda por conciliación. Nunca inicies otra operación para eludir un resultado incierto. Usa [discard](confirmation.md#cancel-before-dispatch) para detener una solicitud pendiente. Los turnos con puntos de control rechazan `output`. Usa un hilo local para turnos tipados.
