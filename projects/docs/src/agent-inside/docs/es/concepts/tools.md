---
title: "Herramientas"
sourceRevision: 2406747c0710e80c8197170157147b578324d2140b2eed0099a7ecb7b2b85436
---

Una consulta del precio de la cena recibe el número de comensales y devuelve el total en yenes. Define ese contrato una sola vez. Tu aplicación llama directamente a la función, un modelo de chat propone argumentos y un cliente MCP puede llamarla si habilitas el acceso explícitamente.

## Decidir qué exponer

- Las **entradas** describen lo que aporta el solicitante. Mantén identidad, permisos y clientes de servicios privados en el contexto del host.
- Las **salidas** describen el resultado público. El modelo puede elegir una herramienta según las descripciones de campos. Excluye notas privadas y valida los datos que salen del servicio.
- El **acceso** depende del solicitante autenticado y del recurso. Vuelve a verificarlo al ejecutar aunque la herramienta fuera visible antes. Reserva el acceso incondicional para datos públicos.

## Separar presupuesto y cambio

«¿Cuánto costaría para cuatro personas?» solicita una lectura. Una vista previa puede calcularlo sin modificar la reserva. «Cambia mi reserva a cuatro» solicita una propuesta. El cliente aún debe [aprobar las condiciones](approval.md) antes de que el servicio escriba.

El [bucle del agente](agent-loop.md) revisa propuestas en el chat. Las lecturas directas y las llamadas MCP no requieren un modelo de chat.

[Guía de desarrollo](../README.md)
