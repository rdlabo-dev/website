---
title: "Ejemplos"
sourceRevision: 055e3d56c7e3cb0d968d6d58f768b1f4f5a52038199103c683c7742f5cbef5dd
---

Ejecuta `npm ci` en la raíz del repositorio. Los ejemplos de la tabla usan datos locales y respuestas programadas del modelo.

| Comience por… | Huya lejos del árbol raíz del repositorio. | ¿Qué debemos buscar? |
| --- | --- | --- |
| [Disponibilidad de mesas](../../examples/typescript/tables.mjs) | `node examples/typescript/tables.mjs` | Tanto Chat como MCP indican que las horas de llegada son las 7 o 8 de la tarde, para cuatro invitados. |
| [Cambio de reserva](../../examples/typescript/approval.mjs) | `node examples/typescript/approval.mjs` | Solicita el presupuesto por MCP, confirma en la aplicación y repite la misma decisión. Verifica que SQLite solo registre un cambio. |
| [Biblioteca de música](../../examples/typescript/music.mjs) | `node examples/typescript/music.mjs` | Dos oyentes hacen la misma pregunta. Tanto el chat como MCP devuelven la última canción que guardó el oyente actual. |
| [Solo chat](../../examples/typescript/example.mjs) | `npm run example` | El agente llama a `stock` e indica la cantidad disponible. |
| [MCP solo](../../examples/typescript/mcp.mjs) | `npm run example:mcp` | Las listas de clientes oficiales y las llamadas realizadas por `stock` no incluyen ningún modelo. |
| [Chat y MCP con herramientas compartidas](../../examples/typescript/support/inventory.mjs) | `npm run example && npm run example:mcp` | Ambos importan la misma mapa `tools`. Cambie el valor de “red” una vez y vuelva a ejecutar ambos procesos. |
| [Chatea con MCP con permisos compartidos.](../../examples/typescript/shared.mjs) | `npm run example:shared` | El usuario que está conectado y el token de ámbito utilizan la misma política de inventario. |
| [Historial de servidores y dispositivos](../../examples/typescript/history.mjs) | `node examples/typescript/history.mjs` | Compara una consulta de inventario nueva con una respuesta anterior recuperada tras reintentar la solicitud de la página. |
| [Estimación de los pedidos en el restaurante](../../examples/typescript/restaurant/) | `node examples/typescript/restaurant/index.mjs` | Verifique el presupuesto de la orden para los valores HTTP y MCP. Debe tenerse en cuenta los presupuestos separados para los aspectos comerciales y los tokens. |

Para una integración con un servidor, pruebe los [controlador de Workers AI con Hono](providers/cloudflare.md#use-the-handler-with-hono) o los [NestJS Demostración de inventario](../../examples/typescript/serverless-nestjs/README.md#inventory-demo). Ambos guías incluyen una verificación local, con respuestas programadas por script.

## Comprobar los permisos compartidos

Tanto el usuario autenticado como el token de MCP con ámbito limitado ven `red: 12 bottles`. Prueba una segunda lectura con `npm run example:shared -- shortage`. Ambas vías devuelven `{"sku":"red","missing":8}` para un objetivo de 20 botellas. Para probar tu propia consulta, añade una lectura junto a `shortage` en [staff-tools.mjs](../../examples/typescript/support/staff-tools.mjs) y pasa su nombre después de `--`. El modelo sin conexión envía `{ sku: 'red' }` a la lectura seleccionada. Ambas lecturas requieren `inventory.read`. El token de MCP solo concede ese permiso.

Use `npm run playground -- --shared shortage` para intentar realizar la misma lectura de forma interactiva, utilizando los SKUs literales. Para el lenguaje natural, use `npm run playground -- --shared --openrouter` o `npm run playground -- --shared --vercel`; en este caso, se envía **solicitudes de pago** con las herramientas compartidas. Utilice datos sintéticos únicamente. Los signos de ejemplo se muestran como usuario de demostración. Para un proyecto separado, instale primero el [Dependencias de proveedores](providers/README.md).

## Probar el entorno interactivo

Ejecute `npm run playground` y introduzca `red` o `blue`. Luego, haga clic en `/new` para comenzar de nuevo, o haga clic en `/exit` para salir. El [Dispositivo fuera de línea](../../examples/typescript/support/local-provider.mjs) acepta los SKU de forma literal, siempre aprueba las solicitudes y simula el conteo de tokens.

Para el lenguaje natural, establezca la clave del servidor correspondiente y ejecute explícitamente `npm run playground -- --openrouter` o `npm run playground -- --vercel`. Estos modos son **enviar solicitudes de pago**. Pruebe “¿Cuántas botellas rojas quedan?”, seguido de “Si usamos seis de esas botellas, ¿cuántas quedan entonces?”

## Llevar el ejemplo de reservas a producción

El ejemplo usa un cliente, una reserva, un cliente HTTP en el mismo proceso y un directorio privado. Cada intento de aprobación vuelve a abrir SQLite y carga el hilo en un agente nuevo.

| Límite | Reemplaza la demostración por… | Verifique antes del lanzamiento. |
| --- | --- | --- |
| Identidad | [Resuelva la sesión y las subvenciones actuales.](http.md#per-user-tool-permissions) en cada solicitud. Vincula el servicio a la reserva seleccionada. | Un usuario diferente no puede citar o resumirlo. Un token de solo vista no puede listar ni invocar esa acción. |
| Confirmación | Mostrar el objetivo, los cambios y las advertencias en su interfaz de usuario. [Resuma el comando almacenado.](confirmation.md) requiere una decisión explícita. | Cambie el precio antes de hacer clic. El invitado debe ver los nuevos términos antes de guardar la información. |
| Persistencia | Utilice el [Almacén duradero, con sistema de bloqueo entre los diferentes trabajadores.](confirmation.md#storage-and-failure-recovery). Guarde la solicitud antes de llamar al servicio. | Reinicie al trabajador y vuelva a tomar la decisión. Verifique la versión de la recepción y la reserva. |
| Escritura de negocio | Compruebe la propiedad actual y la versión del archivo, de forma atomica, junto con el registro único de los cambios realizados. | Simula la pérdida de la respuesta tras confirmar la transacción. [Reconcile la factura.](confirmation.md#reconcile-an-uncertain-write) antes de reintentar. |

Mantenga MCP como de solo lectura para este flujo de trabajo. Para permitir que las escrituras sean confirmadas a través de MCP, se utiliza el [El host debe recopilar y utilizar su propia aprobación.](../../sdk/typescript/mcp/README.md#host-approval). La decisión del chat pertenece al hilo original.

## Inspeccionar una corrección

Se ejecuta el comando `npm run demo` desde el punto de venta. El modelo programado recomienda elegir el color azul, aunque la pregunta indica que se debe elegir el color rojo. El revisor solicita una corrección antes de que el sistema de inventario se ejecute.

```text
How many red bottles are in stock?
routine (rejected arguments) → routine (accept) → called stock → routine (accept)
12 red bottles in stock. · 25 tokens
Rejected blue before execution. Inventory reads: red
```

Los 25 tokens simulados incluyen también el intento rechazado. A continuación, la demostración responde a las solicitudes pendientes, bloquea las escrituras no confirmadas y detiene las solicitudes que superan el presupuesto establecido.

Para seguir las correcciones en su aplicación, haga clic en [Observa una carrera.](api.md#observing-a-run). Para una integración completa, vea cómo [aplicación del restaurante](restaurant.md) comparte la búsqueda de acciones en el chat, en su propia pantalla y en MCP.
