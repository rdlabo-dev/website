---
title: "Agent Harness"
sourceRevision: e8d65a853e9252368cb5ca69813c4c2fc032f84d47b3c200274a0e0849535e96
---

Tanto «¿Cuánto costaría para cuatro personas?» como «Cambia mi reserva a cuatro» producen `guests: 4`. Un esquema puede validar el número, pero no distinguir qué operación ha solicitado el cliente.

## Revisión de llamadas a herramientas

En el chat, el modelo puede responder, pedir aclaraciones o proponer una llamada. El SDK valida los argumentos y solicita una revisión basada en la conversación. Una propuesta rechazada puede corregirse dentro del presupuesto del turno. Una lectura aporta pruebas para el paso siguiente. Los cambios quedan en espera de [aprobación humana](approval.md).

## Revisión de respuestas

Si hay acciones disponibles, las respuestas basadas en estimaciones o sin pruebas de herramientas pasan una revisión adicional para detectar afirmaciones sin fundamento. Las respuestas normales de solo lectura omiten esta revisión. Completar un turno no demuestra por sí solo que una escritura haya tenido éxito. Consulta el [comprobante del servicio](recovery.md#verify-the-receipt).

## Ejecución

El [entorno compartido de Rust](../../runtime/BOUNDARIES.md) decide cuándo revisar, reintentar o detenerse. Cada SDK invoca modelos y herramientas. La aplicación controla el acceso y confirma los cambios. Los clientes MCP ejecutan su propio bucle.

Cada turno admite hasta cinco solicitudes de generación. Generación y revisión comparten el [presupuesto de tokens](../guides/http.md#limits).
