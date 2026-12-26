---
title: "Una herramienta, tres formas de usarla"
sourceRevision: 01f5f567163a18010a7f12fe48b0a9d1d87a6c5d47e1c4c1cbeb55dc3cc3b780
---

Tu servicio de reservas comprueba el horario, el número de comensales y las reservas existentes para encontrar mesas libres. ¿Cómo pueden el chat y MCP seguir esas mismas reglas?

## Qué puedes compartir

Define qué consulta la herramienta `tables`, qué número de comensales admite y qué devuelve. Si son cuatro, el servicio de reservas aplica las mismas reglas para buscar cuatro plazas, independientemente de quién llame a la herramienta.

## ¿Quién aporta los argumentos?

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Booking service"]
```

| Solicitante | Cómo proporciona `guests` | Cuándo se realiza la consulta |
| --- | --- | --- |
| Aplicación | El código pasa el número de comensales del formulario | Al llamar a `tables` |
| Chat integrado | El modelo extrae `4` de «¿Hay mesa para cuatro esta noche?» | Cuando el [Agent Harness](agent-loop.md) acepta la llamada propuesta |
| MCP | El cliente envía `{"guests": 4}` | Cuando el servidor recibe una llamada autorizada a la herramienta |

## Cuando una herramienta realiza cambios

Supón que pasar de dos a cuatro personas eleva el total de 100 a 200 dólares. Todas las interfaces pueden usar la misma lógica para calcular el precio y actualizar la reserva según las condiciones aprobadas.

Un formulario puede mostrar la propuesta en una pantalla de confirmación y el chat, en la conversación. Con MCP, el anfitrión pregunta al usuario. Define una vez el requisito de aprobación en la herramienta y la reserva permanecerá intacta hasta que el usuario decida, use la interfaz que use.

## Responsabilidades de la aplicación

Para reservas personales, la aplicación identifica al solicitante y comprueba su acceso a la reserva. La herramienta controla los campos devueltos. La aplicación también aloja y [protege](../README.md#mcp) el endpoint MCP.

- [Herramientas de TypeScript](../typescript/tools.md)
- [Herramientas de Python](../python/tools.md)
