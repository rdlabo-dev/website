---
title: "Guía de desarrollo de Agent Inside"
sourceRevision: 7a9be0cc97c8563ee072e6a5e30cd41ea0d888641d20ba2df791c85ed2df603d
---

Esta guía cubre la API 0.3. Empieza con una consulta existente. Úsala en tu aplicación, en el chat o por MCP.

[Abre el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) y selecciona **5 personas** en **Restaurant**. Solo quedan mesas a las 20:00. Cambia a **MCP** para ver qué entradas y salidas expone la herramienta.

## Guías por lenguaje

| Tarea | TypeScript | Python |
| --- | --- | --- |
| Calcular un precio | [Primeros pasos](typescript/README.md) | [Primeros pasos](python/README.md) |
| Hacer una pregunta | [Chat](typescript/README.md#ask-in-chat) | [Chat](python/README.md#ask-in-chat) |
| Revisar y aprobar un cambio | [Ejemplo de reserva](typescript/drafts.md) | [Ejemplo de reserva](python/drafts.md) |
| Actualizar desde 0.2 | [Migración](typescript/migration.md) | [Migración](python/migration.md) |

## Modelos y salida estructurada

Elige un modelo, envía archivos o solicita una respuesta tipada en [TypeScript](typescript/models.md) o [Python](python/models.md).

## MCP y autorización

Expón herramientas seleccionadas y verifica al solicitante en [TypeScript](typescript/mcp.md) o [Python](python/mcp.md).

## Continuar una conversación

[Elige la duración de la conversación](concepts/agent-loop.md#choose-a-conversation-lifetime) para una solicitud, el historial de la aplicación o un hilo compartido entre instancias.

## Conceptos

- [Herramientas](concepts/tools.md). ¿Qué puede ver y hacer el solicitante?
- [Bucle del agente](concepts/agent-loop.md). ¿Cómo se convierte una pregunta en una llamada a una herramienta?
- [Aprobación](concepts/approval.md). ¿Qué condiciones aceptó el cliente?
- [Recuperación](concepts/recovery.md). ¿Cambió la reserva aunque se perdiera la respuesta?
