---
title: "Agent Harness"
sourceRevision: 541dac549d510eb9ed82593611730905b8d561e56681400efd767cb0b0c5b587
---

Tanto «¿Cuánto costaría para cuatro?» como «Cambia mi reserva a cuatro personas» pueden generar la entrada `{ "guests": 4 }`. Ambas pasan la validación del esquema. Solo la segunda pide un cambio.

Agent Harness controla qué ve el modelo, cuándo se ejecuta una llamada propuesta y cuándo parar. Cambiar una reserva desde el chat de la aplicación implica dos decisiones.

| Quién decide | Pregunta |
| --- | --- |
| Revisor | ¿Coincide la operación propuesta por el modelo con la petición del usuario? |
| Usuario | ¿Hay que cambiar la reserva al número de personas propuesto y al precio indicado? |

Si no eliges un revisor, normalmente el modelo que propuso la llamada la contrasta con la petición. Las llamadas directas y por MCP omiten la revisión del chat de Agent Inside.

## Revisar una llamada a una herramienta

Supón que el modelo propone cambiar el número de comensales ante «¿Cuánto costaría para cuatro?». La cantidad es correcta, pero el usuario preguntó el precio. Incluso alguien con permiso para modificar la reserva puede querer solo un presupuesto.

Antes de llamar a la herramienta, Agent Harness pide al revisor que contraste la operación con la conversación. Si la rechaza, el modelo puede elegir una herramienta de precios o pedir aclaraciones al usuario.

## Solicitar aprobación al usuario

Considera ahora «Cambia mi reserva a cuatro personas». El revisor puede confirmar que el usuario pidió un cambio, pero el usuario aún no conoce el nuevo precio.

Si la herramienta requiere aprobación, Agent Harness guarda la propuesta y espera la decisión del usuario.

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

Si el total sube de 200 a 220 dólares mientras el usuario lee la propuesta, Agent Harness vuelve a preguntar aunque el número de personas siga igual. Guardar el cambio aprobado no requiere otra llamada al modelo.

## Qué puede determinar una revisión

El revisor puede equivocarse. La aplicación verifica a quién pertenece la reserva y la disponibilidad, y vuelve a comprobar permisos y condiciones justo antes de guardar.

Un presupuesto respalda la respuesta «El total es de 200 dólares», pero no demuestra que se haya cambiado la reserva. Los agentes que gestionan cambios también revisan las respuestas. Para verificar el cambio, consulta el [comprobante del servicio de reservas](../reference/errors.md#when-the-outcome-is-unknown).

Las revisiones consumen tiempo y tokens y pueden rechazar propuestas válidas. Las [pruebas de rendimiento](benchmarks.md) miden el éxito de las tareas y su coste.
