---
title: "Herramienta · TypeScript"
sourceRevision: 20c171f7e07336b5ad4a7c722a0c0b602db8c2e9158487223a8005044db430b1
---

Una herramienta de lectura es una función que puedes invocar directamente. Pasa esa misma función a un [agente](agent.md) o [servidor MCP](mcp.md) para que otros puedan usarla.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

El ejemplo se ejecuta en Node.js 24 y usa Zod, aunque puedes [reutilizar otro validador](#schemas).

## Lectura

Guarda el código como `lookup.mjs` y ejecuta `node lookup.mjs`. No necesitas modelo ni clave de API.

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

La consulta devuelve dos horarios para cuatro personas. Para seis, `await tables({ guests: 6 })` solo devuelve `["20:00"]`.

## tool()

La clave en `tools: { tables }` da nombre a la herramienta para el chat y MCP.

| Opción | Finalidad |
| --- | --- |
| `description` | Indica al modelo cuándo usar la herramienta. |
| `inputSchema` | Valida los argumentos que proporciona el solicitante. |
| `outputSchema` | Valida el resultado público. |
| `execute` | Llama a tu servicio con los argumentos validados. |
| `enabled` | [Controlar el acceso](#context-and-permissions) de cada solicitante. |

## Esquemas

Las lecturas directas admiten [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema), incluidos los validadores asíncronos. Para el chat, las salidas estructuradas y MCP, elige un esquema que también implemente Standard JSON Schema V1. `agent.handle` usa los mismos esquemas de herramientas que `agent.run`.

- Las entradas del modelo usan draft-07. Los resultados de las herramientas y MCP usan draft-2020-12.
- Los objetos de Zod mantienen la comprobación estricta de claves. Configura los demás validadores para rechazar campos adicionales cuando sea necesario.
- Usa transformaciones deterministas cuya salida pueda representarse con un esquema. Al aprobar se vuelve a validar la entrada original.

## Contexto y permisos

| `enabled` | Lectura directa | Chat | MCP |
| --- | --- | --- | --- |
| Omitido | Permitida | Disponible | Falla el registro |
| `true` | Permitida | Disponible | Disponible |
| `false` | Denegada | Oculta | Oculta |
| Predicado | Permitida si es verdadero | Visible si es verdadero | Visible si es verdadero |

Usa `true` para datos públicos. Para reservas privadas deriva [`context`](../guides/context.md) del cliente autenticado y vuelve a verificar el acceso en el servicio.

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

## Acciones

Los agentes y MCP requieren aprobación para los cambios. Al llamar a una acción como función, esta se ejecuta de inmediato por defecto.

| Opción | Finalidad |
| --- | --- |
| `id` | Asignar a cada acción un ID estable, como `booking.update`. Las lecturas pueden omitirlo. |
| `preview` | Mostrar el cambio a quien decide. |
| `previewInChat` | Permitir también al modelo solicitar una estimación de solo lectura. |
| `reconcile` | Buscar el comprobante por ID de acción si se pierde la respuesta. |

Elige una opción de vista previa. Proporciona `reconcile` para agentes y MCP. Cada agente o servidor MCP rechaza los ID duplicados, incluidos los de las lecturas. Consulta la [definición de acciones](approval.md#define-an-action) y la [referencia de TypeScript](../reference/@agent-inside.core.md#tool).

## Vista previa y guardado en un mismo endpoint

Si el formulario tiene su propio flujo de aprobación, activa el modo de vista previa en el código del servidor. Pasa la reserva autenticada como contexto. Acepta del cliente únicamente la entrada y el hash opcional.

```ts
const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

1. Omite el hash para obtener `{preview, hash}`. Muestra el resumen, los cambios y las advertencias que haya. La revisión se mantiene privada.
2. Tras la confirmación, envía la misma entrada y el hash recibido. Si el hash coincide, la acción se ejecuta una vez por llamada sin volver a generar la vista previa y devuelve la salida validada. Si no coincide, se devuelve una vista previa nueva. La respuesta de la vista previa debe tener una estructura distinta de la salida.
3. Antes de escribir, vuelve a comprobar en tu servicio el acceso, el destino y las condiciones actuales. El hash abarca el ID de la herramienta y la entrada JSON validada. Cualquiera puede calcularlo. No demuestra que haya consentimiento ni que los datos estén actualizados, y tampoco impide que se repitan las solicitudes.

Si el manejador del cambio devuelve `{"status":"version_conflict"}`, la llamada directa solo devuelve `{"status":"not_executed"}`. Vuelve a cargar el registro y solicita una nueva decisión. El esquema de éxito solo se aplica a las escrituras completadas.

El modo de vista previa usa la misma entrada JSON normalizada para calcular el hash, generar la vista previa y ejecutar la acción. Usa cadenas como claves y arrays explícitos cuando importe el orden. Usa el mismo SDK en ambas solicitudes.

Las llamadas directas comprueban `enabled` y validan la entrada y el resultado de la ejecución. No proporcionan una revisión ni un ID de acción gestionados por el SDK. Tu aplicación se encarga de la aprobación y de gestionar los envíos duplicados. Para poder recuperar la operación incluso tras un reinicio, usa la [aprobación en el hilo](approval.md).
