---
title: "Recuperación"
sourceRevision: b9d27d99ae53a67f24cc318bcfbb899e6f9a931d5d95fbef7bd68ec74fbff01b
---

Se perdió la conexión tras pulsar **Confirmar**. Comprueba el resultado antes de ofrecer un nuevo intento.

- **Agente o MCP.** Restaura el hilo original. Esto incluye las propuestas de formularios enviadas a través de un agente sin modelo.
- **Llamada directa.** Busca el envío en tu servicio con el ID de solicitud de tu aplicación.

## Recuperar la operación

Vuelve a autorizar al propietario original y el recurso. Usa el ID de hilo guardado y contexto actualizado.

```ts
const result = await agent.thread({ id }).restore({ context })
```

```python
result = await agent.thread(id=id).restore(context=context)
```

Actualiza la pantalla con el resultado de la operación, independientemente del texto generado.

| Resultado | Qué hacer |
| --- | --- |
| Oferta pendiente | Muestra toda la vista previa y espera una decisión explícita. |
| Acción completada | Muestra la confirmación y vuelve a cargar el registro. Si falla, repite solo la lectura. |
| Rechazada o sin ejecutar con certeza | Informa al cliente de que no se realizó el cambio. |
| `outcome_unknown` | Mantén la operación bloqueada y resuélvela con el servicio original. |
| `thread_conflict` | Verifica propietario, herramientas autorizadas y versión del contrato antes de volver a abrir. |

## Verificar el comprobante

Cada acción proporciona `reconcile` para consultar el comprobante por ID de acción.

- Devuelve `completed` si el comprobante coincide.
- Devuelve `not_executed` solo si la operación original nunca podrá confirmarse.
- Devuelve `unknown` si ninguna conclusión es segura. La ausencia del comprobante no basta para decidir. Un fallo entre el registro del derecho a ejecutar la operación y el envío de la escritura puede requerir una resolución en el servicio.

Para confirmaciones públicas devuelve los mismos campos `status` y `text` en ejecución y conciliación. Incluye ambos en el esquema de salida. Otros resultados satisfactorios reciben confirmación genérica. Excluye datos privados del mensaje porque se añade a la conversación.

Repetir una decisión idéntica puede devolver el último comprobante. Una decisión obsoleta o contraria no puede escribir. El siguiente turno guardado sustituye la última decisión. Consulta las [pruebas de reinicio](../../test/journey.py).

## Estado almacenado

Rust registra los pares completos de preguntas y respuestas y el catálogo autorizado. La aprobación añade la pregunta actual, el ID de acción, el ID de herramienta, la llamada, las condiciones y el vencimiento. Antes del envío, la operación conserva solo el estado, el ID de acción, el ID de herramienta, el nombre registrado y la pregunta. Al resolverse, la pregunta se incorpora al diálogo. Para una nueva entrega solo hacen falta el último ID de acción y su estado.

## Redirigir el tráfico de forma segura

Una oferta pendiente o una escritura cuyo derecho de ejecución ya se registró requiere el nombre registrado y el ID de herramienta originales. Si el ID cambia o falta, se devuelve `thread_conflict` antes de la vista previa, la ejecución o la consulta del comprobante. Los comprobantes de operaciones completadas y el historial siguen disponibles si coinciden el titular, el catálogo y la versión del contrato.

Al migrar desde instantáneas sin ID de herramienta, completa las aprobaciones pendientes en el despliegue anterior o pide una nueva confirmación en un hilo nuevo. Si ya se registró el derecho a ejecutar una escritura, **consulta el servicio original por ID de acción antes de reintentarla**. Un conflicto no demuestra que la escritura haya fallado. No rellenes los ID ausentes con los del catálogo actual.

En una actualización gradual, mantén versiones de contrato y espacios de nombres de almacenamiento separados para los despliegues incompatibles. No hay migración automática desde formatos anteriores de instantáneas.

1. Pausa las escrituras nuevas en el despliegue anterior. Resuelve allí las aprobaciones pendientes o deja que caduquen. Concilia las escrituras inciertas con el servicio original antes de reintentar.
2. Separa las instantáneas antiguas. Inicia hilos 0.3 en un espacio de almacenamiento nuevo limitado al usuario autenticado y al recurso. Nunca reutilices una aprobación antigua con una herramienta nueva.
3. Antes de redirigir el tráfico prueba acceso, aprobación, rechazo y recuperación con una reserva de prueba. Para revertir, pausa las escrituras y concilia primero el despliegue nuevo. Abre solo el espacio anterior con el código anterior. Vuelve a revisar los registros de negocio antes de aceptar cambios.

[Aprobación](approval.md) · [TypeScript](../typescript/agent.md#approval-and-recovery) · [Python](../python/agent.md#approval-and-recovery)
