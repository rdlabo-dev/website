---
title: "Primeros pasos con TypeScript"
sourceRevision: 82e9d7eff84a7d95eed5853b49358d66f63c56bfe96dbc89b355ccdd56caa86c
---

Calcula el precio de una cena para cuatro. Después reutiliza `total` en el chat o por MCP.

## Integrar tu propia función

Con Node.js 24 instala el paquete principal y Zod para este ejemplo. Guarda el código como `lookup.mjs` y ejecuta `node lookup.mjs`.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const price = guests => guests * 5000
const total = tool({
  description: 'Dinner price in yen',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.int(),
  execute: ({ guests }) => price(guests),
})
console.log(await total({ guests: 4 }))
```

Imprime **20000**. Tu aplicación puede invocar esta [herramienta de lectura](../concepts/tools.md) sin modelo.

## Preguntar en el chat

[Prueba el chat en el Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) con el modelo simulado. No necesitas clave de API.

Para usar un modelo de pago con tu consulta, define `OPENAI_API_KEY` en el servidor y añade este ejemplo al final del archivo de consulta.

`npm install @ai-sdk/openai@4`

```js
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({ model: openai('gpt-4.1'), tools: { total } })
const reply = await agent.run('What would dinner for four cost in yen?')
if (reply.finishReason !== 'completed') throw new Error(reply.finishReason)
console.log(reply.text)
```

Vuelve a ejecutar el archivo. La respuesta debería indicar 20.000 ¥. El modelo elige la redacción. Para preguntas posteriores empieza con `const thread = agent.thread()` y usa `await thread.run(question)` en cada turno. Consulta [cómo funciona el bucle del agente](../concepts/agent-loop.md). [Usa almacenamiento compartido](../concepts/agent-loop.md#choose-a-conversation-lifetime) para volver a abrir un hilo entre solicitudes.

## Exponer la misma consulta por MCP

Empieza con la [consulta original](#wrap-your-own-function) y omite el bloque de chat para que cargar el servidor nunca inicie llamadas de pago al modelo. Para este precio público añade `enabled: true` dentro de `tool({ ... })`. Las herramientas privadas requieren verificar permisos del solicitante autenticado. Añade la configuración del servidor al final del archivo de consulta.

`npm install @agent-inside/mcp@0.3.0`

```js
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({ name: 'dinner', version: '1', tools: { total } })
```

Monta `server.handle` como controlador Fetch. [Autentica las solicitudes](mcp.md) antes de ofrecer el endpoint. Un cliente MCP puede llamar a `total` con `{"guests": 4}` para obtener 20.000 ¥.

## Aprobar y recuperar un cambio

Empieza con las [herramientas de reservas](../../test/booking.ts). [Muestra la vista previa del cambio, solicita aprobación y recupera una respuesta perdida](drafts.md#from-a-question-to-a-confirmed-change). Confirma las escrituras con el comprobante del servicio.

## Usar tu servidor actual

En una aplicación Hono en Workers monta el agente dentro de la ruta autenticada. Con el agente de chat anterior usa `app.post('/chat', c => agent.handle(c.req.raw))`. La condición de paquete `workerd` selecciona una importación Wasm estática. Si empaquetas manualmente activa esa condición e incluye el `.wasm` importado como módulo compilado.

Envía JSON por POST. Solicita `text/event-stream` para eventos de progreso. El controlador usa las ponderaciones de `Accept`, elige JSON por defecto y devuelve 406 antes de ejecutar el agente si ningún formato es aceptable.

## Reutilizar un esquema de TypeScript

Las herramientas directas admiten validadores [Standard Schema V1](https://standardschema.dev/), incluso asíncronos. Para herramientas del modelo, respuestas estructuradas y MCP usa un esquema que también implemente Standard JSON Schema V1. Consulta el [ejemplo de ArkType](../../test/standard.mjs). El controlador HTTP requiere Zod 4.5.4 o posterior de la serie 4.x.

Define los argumentos como objetos. Los objetos Zod mantienen la comprobación estricta de claves. Con otros validadores configura el esquema para rechazar campos no declarados cuando proceda. Las llamadas al modelo usan draft-07 para entradas. Los resultados de herramientas y MCP usan draft-2020-12. Usa transformaciones deterministas con un esquema de salida representable para poder revalidar la entrada original al aprobar.

## Próximos pasos

- [Preparar, editar y aprobar un cambio en un formulario existente](drafts.md)
- [Conexiones de modelos, archivos y respuestas tipadas](models.md)
- [Proteger MCP y aprobar cambios](mcp.md)
- [Paginar resultados y entender los límites de conversación](../../BUILD.md#paging-and-conversation-limits)
- [Ofrecer chat por HTTP](../../BUILD.md#app-http-endpoint)
- [Diferencias con el SDK anterior](migration.md)
