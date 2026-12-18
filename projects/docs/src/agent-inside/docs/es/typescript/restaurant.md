---
title: "Cómo integrar un asistente en la aplicación del restaurante"
sourceRevision: f56a9a78cc5930a9df0e4e55b25bc4f7f3f672cb0ad6dc1de46cacdc62a1a069
---

El encargado consulta las existencias de vino en el chat, en una pantalla o desde un cliente MCP. Las tres vías deben devolver la misma cantidad para el mismo restaurante. Comparte la consulta y deja que la [pantalla](screen.md) decida cómo mostrar el resultado.

## Probar la integración en local

Ejecuta `npm ci` y `npm run example:shared` en este repositorio. El [ejemplo de chat y MCP](../../examples/typescript/shared.mjs) utiliza uno de los [Herramienta de inventario con permisos](../../examples/typescript/support/staff-tools.mjs) como puntos de entrada. Ambos clientes devuelven el mismo número de unidades para el mismo SKU.

En una pantalla personalizada, [inventoryScreen](../../examples/typescript/screen.mjs) utiliza el mismo método de búsqueda. `draftReply` proporciona instrucciones de diseño, sin cambiar los datos que se devuelven a MCP. Es recomendable utilizar un proveedor estructurado, como [Workers AI](providers/cloudflare.md). El dispositivo de chat en línea utiliza AI SDK como modelo de comunicación; por lo tanto, no puede ejecutar este controlador de pantalla.

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';
import { Permission } from './examples/typescript/support/staff-tools.mjs';

// Se llama tras autenticar al usuario. Limita el inventario al inquilino autorizado.
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider, () => ({
    context: { inventory: session.inventory },
    permissions: session.canReadStock ? [Permission.Read] : [],
  }));
  return screen.handle(request);
}
```

Envíe un JSON POST junto con `{"message":"How many red bottles?"}`. El ejemplo de transcripción opcional mantiene separado el texto que se muestra y el contexto del modelo. Ejecute `node --test test/shared.test.mjs` para probar el manejo del HTTP con un enlace de tipo Workers. Verifique también el filtrado de acceso y la proyección de historiales de forma offline.

## Flujo de trabajo de un restaurante

El gerente del restaurante pregunta cuántas botellas se han pedido, y luego corrige la fecha. Una fecha válida puede, sin embargo, referirse a un día incorrecto. El recuento de los pedidos también depende de si el gerente puede acceder a los registros correspondientes y de qué registros se consideran como pedidos válidos.

1. **Autorice la solicitud.** La aplicación del restaurante se conecta a Workers AI, verifica los límites de frecuencia y vincula el presupuesto de la organización. Comprueba la pertenencia al restaurante y determina qué registros se pueden leer.
2. **Seleccione y active una herramienta.** Agent Inside pregunta a Jev sobre las dificultades y las condiciones del candidato. Luego, redirige la solicitud y revisa la llamada propuesta en comparación con la conversación real. Si las revisiones indican que la fecha de ayer debe ser corregida, el sistema puede solicitar una corrección antes de realizar el pedido.
3. **Cuente desde los registros aprobados.** La herramienta de pedidos aplica las reglas de la aplicación del restaurante sobre cantidades y resultados de pedidos anteriores. Una respuesta anterior por sí sola no permite determinar la cantidad de hoy.
4. **Entregue y haga el recuento.** Core se encarga de gestionar el contexto del modelo, verifica las respuestas redactadas, registra el uso y maneja el proceso de entrega de JSON o de forma en línea. La aplicación de restaurante cuenta con un sistema de almacenamiento encriptado de los datos, así como con información sobre el período de facturación y la interfaz

La aplicación de restaurantes utiliza [Solicitudes personalizadas](screen.md#custom-requests) porque una reserva seleccionada y una tarjeta de acción tienen un significado específico para cada aplicación. Si se trata de una conversación que solo requiere texto y el historial de conversaciones, comience con el [Servidor de inventario](../../examples/typescript/server.mjs).

Este ejemplo describe los caminos de ejecución del código. El [Demostración sin conexión a Internet](examples.md#inspect-a-correction) representa una corrección realizada mediante scripts; no se puede predecir con precisión la precisión de la revisión en la práctica.
