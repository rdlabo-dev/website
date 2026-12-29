---
title: "Agent Harness"
sourceRevision: 2f77832549197153307608fdee2ecdb8b93d5bfde17041cb6fc56cb3c38e7410
---

Tanto «¿Cuánto costaría para cuatro?» como «Cambia mi reserva a cuatro personas» pueden generar la entrada `{ "guests": 4 }`. Ambas pasan la validación del esquema. Solo la segunda pide un cambio.

## Elegir un modelo

Empieza con un modelo. Si las solicitudes varían en dificultad, configura tres niveles y, si quieres, elige un modelo ligero para el enrutamiento. El enrutador recibe la pregunta actual una sola vez. A continuación, el modelo elegido responde a partir de la conversación y las herramientas autorizadas. Consulta los ejemplos de [TypeScript](../typescript/agent.md#route-questions-by-difficulty) y [Python](../python/agent.md#route-questions-by-difficulty).

## Comprobar una llamada a una herramienta

Para responder a una pregunta sobre el precio, ofrece una consulta que calcule el total sin modificar la reserva. El SDK comprueba si la herramienta está disponible y valida los argumentos. Puede devolver una propuesta no válida al modelo para que la corrija. Un número de personas válido puede no ser el solicitado, y un cambio válido puede no ser la operación que pidió el usuario.

Si el usuario pide «Cambia mi reserva a cuatro personas solo si podemos conservar nuestra mesa junto a la ventana», el SDK pide al modelo que compruebe si esa misma mesa está disponible para cuatro. Si el modelo no puede confirmarlo, debe explicar el motivo y abstenerse de proponer el cambio. El servicio de reservas debe volver a comprobar esa condición antes de guardar el cambio.

## Solicitar aprobación al usuario

Si el usuario pide «Cambia mi reserva a cuatro personas», muestra la reserva, el número de personas y el nuevo precio. Cuando se requiere aprobación, Agent Harness guarda la propuesta y espera la decisión del usuario.

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

Si el total sube de 200 a 220 dólares mientras el usuario lee la propuesta, Agent Harness vuelve a preguntar aunque el número de personas siga igual. Guardar el cambio aprobado no requiere otra llamada al modelo.

## Comprobar el resultado

Un presupuesto permite responder «El total es de 200 dólares», pero no demuestra que la reserva haya cambiado. El servicio de negocio vuelve a comprobar la titularidad, los permisos y la disponibilidad al confirmar la operación. Muestra el [comprobante del servicio](../reference/errors.md#when-the-outcome-is-unknown) para confirmar la actualización.

Las [pruebas de rendimiento](benchmarks.md) miden el éxito de las tareas, el tiempo y el consumo de tokens.
