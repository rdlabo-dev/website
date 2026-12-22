---
title: "Agent Harness"
sourceRevision: 2652339bea2cdaf87839b46d8fa499ceeb9cae2f397d9cad6d79f3da0466b948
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

Ante «¿Cuánto costaría cenar cuatro personas?», el revisor debería rechazar un cambio de reserva y aceptar una vista previa del precio de solo lectura. Ambas operaciones usan las mismas reglas de precios.

## Revisión de respuestas

Una estimación permite afirmar «Costaría 20.000 ¥». No permite afirmar «He cambiado tu reserva».

Si hay acciones disponibles, el Harness revisa las respuestas basadas en estimaciones o sin respaldo de herramientas para detectar afirmaciones falsas de que se realizó un cambio en ese turno. Esta comprobación omite las instrucciones de la aplicación y los datos de la pantalla actual usados en la generación y la revisión de herramientas. Las respuestas habituales de solo lectura se saltan esta revisión adicional. La revisión de respuestas no puede imponer un formato de salida. Usa un esquema para las [respuestas estructuradas](../README.md#models-and-structured-output).

## Aprobación humana

El revisor puede equivocarse. No puede conceder acceso ni aprobar una escritura. La aplicación muestra las condiciones al cliente, recoge su decisión y verifica la revisión aprobada al guardar. El [comprobante del servicio](../guides/recovery.md#verify-the-receipt) acredita lo ocurrido.

## Ventajas e inconvenientes

Una segunda opinión consume tiempo y tokens. También puede rechazar una llamada útil. Un turno admite hasta cinco solicitudes de generación. Generación y revisión comparten un [presupuesto de tokens](../guides/http.md#limits). Las [pruebas de rendimiento](benchmarks.md) comparan el resultado de la tarea completa con el coste de conseguirlo.
