---
title: "Una herramienta, tres usos"
sourceRevision: c4617fafd12e340d3b9f38dd9ab49fbf8dbe23cff692c5d3e555787c2a19e3c7
---

Tu servicio de reservas ya tiene en cuenta el horario de apertura, el número de comensales y las reservas existentes. ¿Cómo pueden el chat y MCP usar esas mismas reglas?

## Dar nombre a la operación

La herramienta `tables` describe la consulta, valida el número de comensales y devuelve los horarios disponibles. Para un grupo de cuatro, su manejador llama a `venue.findTables(4)` en TypeScript o a `venue.find_tables(4)` en Python. Tu servicio sigue decidiendo qué mesas están libres.

## ¿Quién aporta los argumentos?

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Reservation service"]
```

| Solicitante | ¿Quién proporciona `guests`? | ¿Cuándo se ejecuta la consulta? |
| --- | --- | --- |
| Aplicación | Tu código pasa el número de comensales de un formulario. | Cuando tu código llama a `tables`. |
| Chat integrado | El modelo deduce `4` de «¿Una mesa para cuatro?». | Cuando el [Agent Harness](agent-loop.md) acepta la llamada propuesta. |
| MCP | El cliente envía `{"guests": 4}`. | Cuando el servidor recibe una llamada autorizada a la herramienta. |

## ¿Cómo se hacen los cambios?

La misma acción `update` permite modificar una reserva desde un formulario, el chat o MCP.
Una acción con vista previa solicita aprobación por defecto, incluso si se llama como función.

Para la [aprobación en el hilo](../guides/approval.md), llama a la misma función con los valores editados y después con la decisión del cliente. El formulario no necesita un modelo.

## ¿Qué permanece en tu aplicación?

Modifica una sola vez en el servicio las reglas para asignar mesas. Los tres solicitantes reciben la disponibilidad actualizada.

Para una reserva privada, tu aplicación identifica al solicitante y proporciona un servicio limitado a esa reserva. La herramienta controla qué campos devuelve. Tu aplicación sigue montando y [protegiendo el endpoint MCP](../guides/authorization.md).

[API de herramientas para TypeScript](../typescript/README.md) · [API de herramientas para Python](../python/README.md)
