---
title: "Agent Harness"
sourceRevision: a19b796bc872e0ad505659f0a17412e756279a8d1f13fd6e033c374488bc80f5
---

«¿Cuánto costaría cenar cuatro personas?» y «Cambia mi reserva a cuatro» pueden producir `{ "guests": 4 }`. El esquema de entrada acepta ambos casos. Solo la segunda solicitud pide un cambio.

<a id="execution"></a>

El Harness decide cómo tratar las propuestas del modelo. Ambos SDK usan el mismo [entorno de ejecución en Rust](../../runtime/BOUNDARIES.md) para las decisiones del turno y gestionan las llamadas al modelo, las herramientas y el almacenamiento en el lenguaje del host. Los clientes MCP ejecutan sus propios bucles.

## Revisión de llamadas a herramientas

Antes de ejecutar una herramienta propuesta, el SDK valida los argumentos y pide a un revisor que contraste la llamada con la solicitud y la conversación. Por defecto, el mismo modelo hace la segunda revisión. Si una consulta no incluye argumentos, el revisor comprueba el origen y el alcance. Si hay espacio, puede comparar las descripciones de otras lecturas autorizadas. Tras un rechazo, el modelo puede corregir los argumentos o reunir más pruebas mientras quede presupuesto en el turno. El revisor puede reconsiderar una lectura idéntica una vez. Si el modelo repite un cambio rechazado sin hacer otra lectura, el Harness le pide que aclare la solicitud o explique qué no puede verificar.

```mermaid
flowchart TD
    P["Proposed call"] --> R{"Does it fit the request?"}
    R -->|No| Retry["Retry or stop"]
    R -->|Yes| A{"Access allowed?"}
    A -->|No| Stop["Stop"]
    A -->|Read| Evidence["Return public data to the model"]
    A -->|Change| Offer["Show a preview and pause"]
```

Ante «¿Cuánto costaría cenar cuatro personas?», el revisor debe rechazar un cambio de reserva y aceptar una consulta de precio. Ambos usan las mismas reglas de precios.

## Revisión de respuestas

Una estimación permite afirmar «Costaría 20.000 ¥». No permite afirmar «He cambiado tu reserva».

Cuando hay acciones disponibles, Agent Harness comprueba si las respuestas sin datos de herramientas afirman erróneamente que se ha realizado un cambio en este turno. Esta comprobación omite las instrucciones de la aplicación y los datos de la pantalla actual usados al generar respuestas y revisar herramientas. Las respuestas basadas en lecturas, incluidas las estimaciones de precios, se saltan esta revisión adicional. Muestra un cambio como guardado solo si tienes el comprobante de la acción. La revisión de respuestas no puede imponer un formato de salida. Usa un esquema para las [respuestas estructuradas](../README.md#models-and-structured-output).

## Aprobación humana

El revisor puede equivocarse. No puede conceder acceso ni aprobar una escritura. Cuando se propone un cambio, el Harness guarda una vista previa y se detiene a la espera de una decisión. Tu aplicación envía la decisión del cliente con el ID de acción de la vista previa actual, aún vigente. Durante la confirmación no se ejecuta ningún modelo.

```mermaid
flowchart TD
    Offer[Show the saved preview] --> Decision{Guest decision}
    Decision -->|Decline| Decline[Record the refusal]
    Decision -->|Approve| Check[Recheck access and expiry, then compare previews]
    Check -->|Access lost or expired| Stop[Stop without writing]
    Check -->|Terms changed| New[Save a new preview and action ID]
    New --> Offer
    Check -->|Same terms| Claim[Claim the action before writing]
    Claim -->|Expired after claim| Skip[Record that no change was made]
    Claim -->|Still valid| Write[App checks access and revision at commit]
    Write -->|Version conflict| Skip
    Write -->|Success| Receipt[Save the receipt]
    Write -->|Outcome unknown| Hold[Keep the claim pending]
```

La aplicación comprueba la revisión aprobada al guardar. El [comprobante del servicio](../guides/recovery.md#verify-the-receipt) acredita lo ocurrido.

## Límite de pasos y reintentos

En el último paso, el modelo puede responder o proponer un cambio, pero no puede pedir otra consulta. Si una respuesta estructurada no supera la validación y queda un paso, el Harness lo vuelve a intentar una vez sin herramientas. Si la respuesta corregida no supera la validación o la revisión, el turno termina.

## Ventajas e inconvenientes

Una segunda opinión consume tiempo y tokens. También puede rechazar una llamada útil. Un turno admite hasta cinco solicitudes de generación. Generación y revisión comparten un [presupuesto de tokens](../guides/http.md#limits). Las [pruebas de rendimiento](benchmarks.md) comparan el resultado de la tarea completa con el coste de conseguirlo.
