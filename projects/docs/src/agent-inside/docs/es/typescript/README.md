---
title: "Herramienta · TypeScript"
sourceRevision: dfede8deb89e8df7b33c924b59ef408f2a2bdec688e10345620b8ad766a7f4a5
---

Invoca una herramienta de lectura directamente, deja que la invoque un [agente](agent.md) o exponla por [MCP](mcp.md). Este ejemplo se ejecuta en Node.js 24 con Zod.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

## Lectura

Guarda este código como `lookup.mjs` y ejecuta `node lookup.mjs`. No necesitas modelo ni credenciales.

<!-- quickstart -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

## Contexto y permisos

Define `enabled` explícitamente para MCP. Reserva `enabled: true` para datos públicos. Para una herramienta privada `booking` usa `enabled: (ctx: Context) => ctx.allowed` y pasa por separado el contexto del solicitante autenticado.

```ts
await booking({}, { context })
```

Deriva el contexto de la solicitud autenticada. Limita sus clientes de servicios a operaciones autorizadas y vuelve a verificar el acceso al ejecutar. Consulta el [ejemplo de reserva privada](../../test/tools.ts).

## Esquemas

`inputSchema` valida el objeto de argumentos. `outputSchema` define el resultado público. Excluye los campos privados antes de devolver los datos.

Las llamadas directas admiten validadores asíncronos de [Standard Schema V1](https://standardschema.dev/). Las herramientas del modelo, las respuestas estructuradas y MCP también requieren Standard JSON Schema V1. `agent.handle` y `agent.run` usan los mismos esquemas. Consulta [HTTP con ArkType](../../test/standard.mjs).

Los objetos Zod mantienen la comprobación estricta de claves. Configura otros validadores para rechazar campos no declarados cuando sea necesario. Las entradas del modelo usan draft-07. Los resultados y MCP usan draft-2020-12. Usa transformaciones deterministas con un esquema de salida representable para poder revalidar la entrada al aprobar.

## Acciones

Un cambio requiere aprobación humana. Usa `preview` solo para confirmar o `previewInChat` para compartir una estimación de solo lectura en el chat. Verifica la revisión aprobada al confirmar la transacción y proporciona `reconcile` para resolver escrituras inciertas por ID de acción.

[Aprobación y recuperación](drafts.md) · [Referencia de TypeScript](../api/@agent-inside.core.md#tool)
