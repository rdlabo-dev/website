---
title: "Motivación"
sourceRevision: 582ec30568abed3370768bd3be801f7600f09cc287155538486d7df866098667
---

Un restaurante ya sabe qué mesas están libres. Su servicio de reservas sabe quién puede cambiar una reserva y cuánto cuesta el cambio. Al añadir un chat surge una pregunta. ¿Cuánto de ese código habría que volver a escribir?

Agent Inside nació de un repositorio que empezó en 2018 con [Serverless NestJS](../../examples/typescript/serverless-nestjs/README.md). El punto de partida sigue siendo una aplicación con sus propias reglas.

Encapsula una función como [herramienta](../README.md#api). Llámala desde la aplicación, ofrécela a un asistente integrado o exponla por MCP. Solo el asistente necesita un modelo.

Compartir una función plantea otra pregunta. Cuando alguien consulta un precio, ¿qué impide que el asistente cambie su reserva? El [Agent Harness](agent-loop.md) contrasta la llamada propuesta con la solicitud. La aplicación muestra las consecuencias y el cliente decide si continúa.
