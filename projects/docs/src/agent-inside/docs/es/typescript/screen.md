---
title: "Usar solicitudes personalizadas y proponer acciones en pantalla"
sourceRevision: 56f2dc8e4d92f361e044f61732885d0bf5dda2b788906ebe10caa22ea3954331
---

## Registrar el catálogo una sola vez

Reutiliza las herramientas para [chat y MCP](tools.md#restrict-a-screen-to-the-current-shop). El [ejemplo de inventario](../../examples/typescript/screen.mjs) acepta POST JSON con `{"message":"How many red bottles?"}`. Autentica al solicitante y pasa el servicio de tienda autorizado como `context` en cada llamada.

## Solicitudes personalizadas

Para cuerpos distintos limita el tamaño y analiza JSON en el controlador HTTP. Valida una vez con el esquema de entrada de la aplicación. Con Zod usa por ejemplo `const input = await schema.safeParseAsync(body)`. Devuelve HTTP 400 para entradas inválidas. Pasa `input.data.message` a `run` y reenvía la señal de solicitud. Deriva acceso y controles disponibles del estado fiable de la aplicación.

## Controles opcionales

Instala `zod@^4.5.4` para usar `screenStep`. Proporciona los controles visibles al modelo y valida su propuesta con esa misma lista.

```ts
import { createAgent } from '@agent-inside/core';
import { screenStep } from '@agent-inside/core/context/schema';

const agent = createAgent({ model, tools });
const controls = [{ id: 1, kind: 'open', label: 'Reservation' }] as const;
const turn = await agent.run(request, {
  context: session.shop,
  ephemeral: { controls: [...controls] },
  output: screenStep(controls),
});
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

La propuesta puede editar campos visibles o nombrar una acción. Sin controles solo se admiten campos vacíos y una acción nula. La aplicación muestra la propuesta y comprueba de nuevo acceso y valores al enviar.

## Respuestas estructuradas en la aplicación del restaurante

Usa [salida tipada](structured.md) para una tarjeta de reserva. Guarda la reserva solo tras los controles habituales de aprobación y validación de la aplicación.

## Usar un transporte HTTP personalizado

Consulta la [guía HTTP](http.md) para respuestas JSON y en flujo. Gestiona turnos incompletos antes de serializar una tarjeta.

## Basar la respuesta en el registro seleccionado

Carga el registro elegido tras comprobar acceso. Pasa en `ephemeral` solo los campos visibles para el modelo. Mantén los servicios privados en `context`. Si una herramienta debe limitarse al registro, vincula el servicio autorizado a él en el host.
