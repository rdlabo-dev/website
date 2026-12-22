---
title: "Agent Harness"
sourceRevision: a1e5bd76db11283ce10196e1fc01337f7a5114e2327fcb8ad68d9ee258368321
---

«¿Cuánto costaría cenar cuatro personas?» y «Cambia mi reserva a cuatro» pueden producir `{ "guests": 4 }`. El esquema de entrada acepta ambos casos. Solo la segunda solicitud pide un cambio.

El Agent Harness es la parte de Agent Inside que decide cómo proceder con la propuesta de un modelo durante un turno de chat.

## Revisión de llamadas a herramientas

Antes de ejecutar una herramienta propuesta, el SDK valida los argumentos y pide a un revisor que contraste la llamada con la solicitud y la conversación. Por defecto el mismo modelo hace la segunda revisión. Tras un rechazo puede corregir argumentos o reunir más pruebas mientras quede presupuesto en el turno. El revisor puede reconsiderar una lectura idéntica una vez. Si el modelo repite un cambio rechazado sin otra lectura, el Agent Harness le pide aclarar la solicitud o explicar qué no puede comprobar.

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

Si hay acciones disponibles, el Agent Harness comprueba si las respuestas basadas en estimaciones o sin pruebas de herramientas afirman falsamente que se realizó un cambio en este turno. La comprobación omite las instrucciones de la aplicación y los datos actuales de pantalla usados para generar y revisar llamadas. Las respuestas normales de solo lectura omiten esta revisión adicional.

## Aprobación humana

El revisor puede equivocarse. No puede conceder acceso ni aprobar una escritura. La aplicación muestra las condiciones al cliente, recoge su decisión y verifica la revisión aprobada al guardar. El [comprobante del servicio](recovery.md#verify-the-receipt) acredita lo ocurrido.

## Ejecución

El [entorno de ejecución](../../runtime/BOUNDARIES.md) toma las mismas decisiones por turno en ambos lenguajes. Cada SDK gestiona llamadas al modelo, herramientas y almacenamiento. Los clientes MCP externos ejecutan sus propios bucles.

## Ventajas e inconvenientes

Una segunda opinión consume tiempo y tokens. También puede rechazar una llamada útil. Un turno admite hasta cinco solicitudes de generación. Generación y revisión comparten un [presupuesto de tokens](../guides/http.md#limits). Las [pruebas de rendimiento](benchmarks.md) comparan el resultado de la tarea completa con el coste de conseguirlo.
