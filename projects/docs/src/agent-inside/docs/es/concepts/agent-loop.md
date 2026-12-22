---
title: "Bucle del agente"
sourceRevision: 56ef7843cb8953823e61cf89b48c79d9966f0043ea36e29d1718e445f1c3ecaf
---

Ante «¿Cuánto costaría para cuatro personas?», la aplicación proporciona el contexto del cliente actual. El modelo ve las herramientas autorizadas y los datos públicos que comparte la aplicación.

1. El modelo puede responder, pedir datos que falten o proponer una llamada a una herramienta.
2. El SDK valida los argumentos y solicita una revisión según la petición y la conversación. Una llamada rechazada puede corregirse dentro del presupuesto del turno.
3. Una lectura añade su resultado público a las pruebas del siguiente paso. Los cambios se detienen hasta la [aprobación](approval.md).
4. El SDK devuelve la respuesta final o el motivo de la interrupción. Completar un turno no demuestra por sí solo que una escritura haya tenido éxito.

Si hay acciones disponibles, las respuestas basadas en estimaciones o sin pruebas de herramientas pasan otra revisión. Las respuestas normales de solo lectura la omiten. Usa el [comprobante del servicio](recovery.md) para confirmar.

## Elegir la duración de una conversación

| Objetivo | Punto de entrada | Datos guardados |
| --- | --- | --- |
| Preguntar una vez con herramientas de lectura | `agent.run(question)` | Ningún hilo, incluso con almacenamiento configurado |
| Reutilizar el historial para una lectura | Pasa pares autorizados de pregunta y respuesta como `prior` a `agent.run()` | Tu aplicación conserva el historial |
| Seguir conversando | Reutiliza el mismo objeto de hilo y llama a `thread.run(question)` | Conversación en memoria o en el almacén configurado |
| Ofrecer chat por HTTP | `agent.handle(...)` | Una conversación si hay almacenamiento configurado |
| Proponer un [formulario editado](approval.md) | Envía el nombre de la acción y las entradas sin modelo | Un hilo nuevo para la propuesta |

Un agente con herramientas de cambio requiere almacenamiento y una versión del contrato. Incluso una pregunta enviada mediante `agent.run()` inicia un hilo nuevo para que la aprobación y la recuperación sobrevivan a un reinicio.

Si las solicitudes pueden llegar a distintas instancias, usa almacenamiento compartido limitado al propietario autenticado y al recurso. Recrea las herramientas autorizadas y el contexto en cada solicitud. El ID del hilo por sí solo no concede acceso. Con HTTP envía el `threadId` recibido con la siguiente pregunta. En TypeScript vuelve a abrir el hilo con `agent.thread({ id })`. En Python usa `agent.thread(id=id)`.

Un hilo se reanuda desde un punto guardado. El diálogo reciente y las decisiones pendientes pueden sobrevivir al reinicio. Una llamada al modelo no se reanuda a mitad de ejecución. El [ejemplo con NestJS y PostgreSQL](../../examples/typescript/serverless-nestjs/README.md#continue-on-another-instance) procesa preguntas posteriores en procesos distintos sin afinidad de sesión.

Cada turno admite hasta cinco solicitudes de generación. Generación y revisión comparten el presupuesto de tokens. Consulta [paginación y límites de conversación](../../BUILD.md#paging-and-conversation-limits). Los clientes MCP ejecutan su propio bucle.

[Guía de desarrollo](../README.md)
