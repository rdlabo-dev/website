---
title: "Ejemplos"
sourceRevision: cb4ad985cbba2a16714e2f76f92be962dbca97acae6f265c96d20a9336302df9
---

Abre el [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) y elige **TypeScript** con **Mock model**. No necesitas una clave de API.

**Restaurant** consulta automáticamente la disponibilidad para cuatro personas. Selecciona **5 personas** y compara ambas llamadas en **Inspector → Modelo**. El argumento `guests` cambia de 4 a 5. Solo queda disponible el horario de las 20:00.

En **Inventory**, compara **Rojo** (12), **Azul** (8) y **Rosado** (0).

## Comparar dos lecturas

En **Shared**, compara **Existencias de rojo** (12 botellas) y **Faltantes de rojo** (faltan 8 para llegar a 20). Ambas lecturas usan el mismo permiso simulado del personal. Cambia de **Chat** a **MCP** para comparar las mismas herramientas con sus entradas y salidas públicas. Selecciona **Configuración del servidor** para ver cómo las recibe el servidor. El JSON se obtiene de `tools/list` durante la compilación. Vuelve a **Chat** antes de continuar.

## Inspeccionar una corrección

Selecciona **Walkthrough**. La primera pregunta pide botellas rojas. **Revisor** muestra la propuesta rechazada para las azules y la corrección a rojas. **Eventos** muestra que la herramienta de inventario solo se ejecutó una vez. Selecciona **Reservar** para ver cómo se detiene la solicitud antes de guardar cualquier cambio.

Para seguir una corrección en tu aplicación, [observa una ejecución](api.md#observing-a-run). Como ejemplo de integración completa, consulta cómo la [aplicación del restaurante](restaurant.md) comparte una consulta de existencias entre el chat, su propia pantalla y MCP.

## Llevar el ejemplo de reservas a producción

Para modificar una reserva en tu aplicación, verifica cada punto de control antes de permitir escrituras.

| Punto de control | Implementación | Verificación previa al lanzamiento |
| --- | --- | --- |
| Identidad | [Determina la sesión y los permisos vigentes](http.md#per-user-tool-permissions) en cada solicitud. Vincula el servicio a la reserva seleccionada. | Otro usuario no puede obtener un presupuesto para esa reserva ni reanudar la operación. Un token de solo lectura no puede enumerar ni invocar la acción. |
| Confirmación | Muestra el destino, los cambios y las advertencias en la interfaz. [Reanuda el comando guardado](confirmation.md) cuando haya una decisión explícita. | Cambia el precio antes del clic. El cliente debe ver las nuevas condiciones antes de guardar. |
| Persistencia | Usa un [almacén persistente con bloqueo entre workers](confirmation.md#storage-and-failure-recovery). Guarda la reclamación antes de llamar al servicio. | Reinicia un worker y repite la decisión. Comprueba el comprobante y la versión de la reserva. |
| Escritura de negocio | Comprueba la titularidad y la versión actuales en la misma operación atómica que aplica el cambio y genera su comprobante único. | Simula la pérdida de la respuesta tras confirmar la transacción. [Concilia el comprobante](confirmation.md#reconcile-an-uncertain-write) antes de reintentar. |

Mantén MCP en modo de solo lectura para este flujo. Para permitir escrituras confirmadas por MCP, [el host debe obtener y consumir su propia aprobación](../../sdk/typescript/mcp/README.md#host-approval). La decisión del chat pertenece al hilo original.

## Ejecutar en local

Primero ejecuta `npm ci` en la raíz del repositorio.

- [Enumera e invoca la herramienta de inventario con un cliente MCP](../../examples/typescript/mcp.mjs) mediante `npm run example:mcp`.
- [Compara los permisos del chat y de MCP](../../examples/typescript/shared.mjs) mediante `npm run example:shared`.
- [Conecta una aplicación NestJS](../../examples/typescript/serverless-nestjs/README.md#inventory-demo) o [usa Hono en Workers](providers/cloudflare.md#use-the-handler-with-hono).
