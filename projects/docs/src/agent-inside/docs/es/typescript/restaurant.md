---
title: "Cómo integrar un asistente en la aplicación del restaurante"
sourceRevision: ea0597876d37943e6f6a28ddd8d4a63777e3cd810557df26db8621c2293012b3
---

El encargado consulta las existencias de vino en el chat, en una pantalla o desde un cliente MCP. Las tres vías deben devolver la misma cantidad para el mismo restaurante. Comparte la consulta y deja que la [pantalla](screen.md) decida cómo mostrar el resultado.

## Probar la integración en local

Ejecuta `npm ci` y `npm run example:shared` en este repositorio. El [ejemplo de chat y MCP](../../examples/typescript/shared.mjs) usa una [herramienta de inventario](../../examples/typescript/support/staff-tools.mjs) para ambas entradas. Ambos clientes devuelven la cantidad de la misma SKU.

Para una pantalla propia, [inventoryScreen](../../examples/typescript/screen.mjs) usa la misma consulta. La pantalla redacta su respuesta con los mismos campos validados que devuelve MCP. El ejemplo usa [Workers AI](providers/cloudflare.md).

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';

// Called after authentication. Bind inventory to the authorized tenant.
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider);
  return screen.handle(request, {
    context: { inventory: session.inventory, canReadInventory: session.canReadStock },
  });
}
```

Envíe un JSON POST junto con `{"message":"How many red bottles?"}`. El ejemplo de transcripción opcional mantiene separado el texto que se muestra y el contexto del modelo. Ejecute `node --test test/shared.test.mjs` para probar el manejo del HTTP con un enlace de tipo Workers. Verifique también el filtrado de acceso y la proyección de historiales de forma offline.

## Flujo de trabajo de un restaurante

El gerente del restaurante pregunta cuántas botellas se han pedido, y luego corrige la fecha. Una fecha válida puede, sin embargo, referirse a un día incorrecto. El recuento de los pedidos también depende de si el gerente puede acceder a los registros correspondientes y de qué registros se consideran como pedidos válidos.

1. **Autorice la solicitud.** La aplicación del restaurante se conecta a Workers AI, verifica los límites de frecuencia y vincula el presupuesto de la organización. Comprueba la pertenencia al restaurante y determina qué registros se pueden leer.
2. **Seleccione y active una herramienta.** Agent Inside pregunta a Jev sobre las dificultades y las condiciones del candidato. Luego, redirige la solicitud y revisa la llamada propuesta en comparación con la conversación real. Si las revisiones indican que la fecha de ayer debe ser corregida, el sistema puede solicitar una corrección antes de realizar el pedido.
3. **Cuente desde los registros aprobados.** La herramienta de pedidos aplica las reglas de la aplicación del restaurante sobre cantidades y resultados de pedidos anteriores. Una respuesta anterior por sí sola no permite determinar la cantidad de hoy.
4. **Entregue y haga el recuento.** Core se encarga de gestionar el contexto del modelo, verifica las respuestas redactadas, registra el uso y maneja el proceso de entrega de JSON o de forma en línea. La aplicación de restaurante cuenta con un sistema de almacenamiento encriptado de los datos, así como con información sobre el período de facturación y la interfaz

Para una reserva seleccionada consulta [propuestas de pantalla](screen.md#custom-requests).

Este ejemplo describe las rutas de ejecución del código. El [recorrido del Playground](examples.md#inspect-a-correction) muestra una corrección programada y no permite predecir la precisión de la revisión en condiciones reales.
