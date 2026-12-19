---
title: "Iniciar una conversación estructurada"
sourceRevision: d98246f60d31c6ddcde51dab7358d5f5bcb86180732d363bd2786c8b35011291
---

Usa el mismo agente para texto y resultados tipados. Define `output` en la ejecución que requiera una estructura concreta. Consulta el [ejemplo de inventario](../../examples/typescript/structured.ts).

```ts
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const agent = createAgent({ model, tools });
const output = z.strictObject({ message: z.string(), options: z.array(z.string()) });
const turn = await agent.run('Which tables are available?', { output });
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

### Idioma y opciones de respuesta

Usa el idioma del usuario para el texto visible. Expresa restricciones de opciones en el esquema. Usa [screenStep](screen.md#optional-controls) para limitar propuestas a los controles actuales.

### Conectar consultas y respuestas personalizadas

Registra las [herramientas](tools.md) una vez y pasa servicios autorizados en `context` en cada ejecución. Comprueba el [resultado de ejecución](invocation.md#get-a-typed-result) antes de mostrarlo. Una tarjeta válida por sí sola no confirma una reserva.
