---
title: "HTTP"
sourceRevision: bc950d3d0e9db92380f61fb0f3212a8988eb9b5d3f18b35e9f662303d09dd04c
---

Usa una única ruta POST autenticada. En TypeScript devuelve `agent.handle(request, { context })`. En Python espera con await a `agent.handle(scope, receive, send, context=context)` desde una ruta HTTP de ASGI. Antes de cargar un hilo, autoriza su acceso en el almacén de ámbito limitado según el propietario actual. El host gestiona autenticación y protección CSRF. Para volver a abrir el hilo entre solicitudes se necesita almacenamiento.

## TypeScript

En una aplicación Hono en Workers monta el agente dentro de la ruta autenticada. Usa `app.post('/chat', c => agent.handle(c.req.raw))`. La condición de paquete `workerd` selecciona una importación Wasm estática. Si empaquetas manualmente activa esa condición e incluye el `.wasm` importado como módulo compilado.

## Python

Consulta el [ejemplo ASGI](../../test/app_http.py) de respuestas JSON y en flujo.

## Solicitudes

Envía hasta 64 KiB de JSON en UTF-8. Los cuerpos mayores devuelven 413. Los mensajes no válidos devuelven 400 antes de iniciar la transmisión. Usa solo los campos indicados y devuelve los UUID sin cambios. Ambos SDK eliminan los espacios en blanco de los extremos como `String.trim()` de JavaScript y rechazan las preguntas vacías.

| Solicitud | Cuerpo JSON |
| --- | --- |
| Preguntar | `{ "question": "A table for four?" }` |
| Continuar | `{ "threadId": "...", "question": "How about six?" }` |
| Restaurar | `{ "threadId": "...", "restore": true }` |
| Decidir | `{ "threadId": "...", "actionId": "...", "approved": true }` |

Usa el valor `threadId` devuelto. Si la primera solicitud se detiene antes de guardar nada, reintenta sin ID. JSON y SSE exponen el ID de acción en el nivel superior solo cuando hay una interrupción pendiente. Vincula la decisión a la oferta mostrada. Los clientes no pueden proporcionar contexto ni límites de gasto.

## Transmisión en flujo

Solicita `text/event-stream` para recibir el progreso y después el resultado. El controlador respeta las ponderaciones de `Accept`, usa JSON por defecto y devuelve 406 antes de ejecutar el agente si ningún formato es aceptable. Al desconectarte dejas de esperar la respuesta. En Fetch, cancelar antes del envío impide la escritura. Una vez iniciada la ejecución, el servidor registra el comprobante de todos modos. Recupera siempre una escritura incierta antes de ofrecer otro cambio.

## Límites

Rust limita las preguntas a 16 KiB y las solicitudes serializadas al modelo a 64 KiB antes de añadir adjuntos. Aplica límites de adjuntos en el host. Consulta [modelos](../README.md#models-and-structured-output).

El host puede definir `tokenBudget` o `token_budget` por solicitud. Si el proveedor aporta datos de uso, el SDK informa de `totalTokens` o `total_tokens`. Cada generación y revisión cuenta. Un presupuesto configurado detiene la siguiente solicitud al modelo si se agota o si el proveedor omite el recuento de tokens o indica valores negativos, fraccionarios o fuera del rango de enteros seguros. Una sola respuesta puede superar la cuota restante.
