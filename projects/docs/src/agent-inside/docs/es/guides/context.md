---
title: "Contexto e historial"
sourceRevision: e9343072250d510a9fefc666e46c07acebb5e8ad34856d400ce3d2c1e6593b72
---

Un cliente pregunta «¿Cuántas plazas?» mientras consulta el restaurante West. El modelo necesita el nombre del restaurante. Tu herramienta necesita los permisos del cliente autenticado.

| Campo | Qué pasar | ¿Visible para el modelo y el revisor? |
| --- | --- | --- |
| `context` | Servicios y permisos del solicitante actual | No, salvo que los devuelva tu herramienta |
| `ephemeral` | Datos públicos de este turno, como el restaurante elegido | Sí |
| `instructions` | Reglas de confianza como «Indica precios en JPY» | Sí |
| `prior` | Pares previos de preguntas y respuestas para `agent.run` | Sí |

Usa como `context` el servicio autorizado para el solicitante. Los ejemplos de [TypeScript](../typescript/mcp.md#share-permissions-across-callers) y [Python](../python/mcp.md#share-permissions-across-callers) reutilizan una comprobación de permisos para las llamadas directas, el chat y MCP.

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

En el ejemplo de chat en Python, incluye esta llamada en `main()`, dentro del bloque `async with` después de crear `agent`.

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## Historial de conversación

Usa `prior` para el historial gestionado por tu aplicación, por ejemplo `[["Dinner?", "How many guests?"]]`. Los hilos y [HTTP](http.md) gestionan su propio historial. Define `context`, `instructions` y `ephemeral` en el servidor al llamar a `handle`.

Estos campos no se guardan como historial de conversación. Las respuestas y llamadas propuestas pueden repetir información que vio el modelo.

Solo las preguntas y las respuestas finales pasan a turnos posteriores. Los resultados de las herramientas y los cursores no se transfieren automáticamente. El entorno de ejecución elimina primero los pares más antiguos hasta que el historial serializado no supere los 32 pares ni los 16 KiB, sin resumirlo. El último comprobante de acción es una excepción. El entorno puede eliminar su pregunta y conservar el comprobante aunque el historial serializado siga superando los 16 KiB. Las aprobaciones pendientes se guardan aparte. Limita el almacenamiento al cliente y al recurso aunque estén disponibles las mismas herramientas. Vuelve a comprobar los datos importantes con el servicio. El texto generado puede afirmar erróneamente que una operación se completó tras una lectura.

## Paginación

Deja que la aplicación calcule recuentos o totales. Para explorar los datos, expón una herramienta de lectura normal que devuelva `{ items, nextCursor }` mediante su esquema público de resultados. Valida el cursor y el acceso a cada página en la aplicación. Consulta los ejemplos de [TypeScript](../../test/agent.mjs) y [Python](../../test/agent.py).

Cada turno permite cinco generaciones. Tras leer cuatro páginas queda una generación para responder si no hubo que hacer correcciones. La última generación solo ofrece cambios autorizados. Si el modelo aún solicita una lectura o una estimación, el turno termina con `max_steps` antes de la revisión o la ejecución. Un cambio propuesto aún puede revisarse y mostrarse en una vista previa para la aprobación humana. Las pruebas acumuladas pueden provocar `limit` antes, porque el comando serializado del entorno de ejecución debe caber en 16 KiB antes de adjuntar la conversación anterior.

## Límites

Los datos de pantalla y la conversación previa tienen un límite conjunto de 16 KiB. Las indicaciones serializadas, incluidas las instrucciones, se limitan a 64 KiB. La solicitud completa al modelo, incluidas las definiciones de herramientas, tampoco puede superar los 64 KiB antes de añadir adjuntos.

## Observar las llamadas

Instrumenta `run`, `resume` y `restore` con el trazador del host. Registra la operación, el motivo de finalización y el número de tokens declarado. Usa `onProgress` u `on_progress` para eventos de generación, revisión y lectura. Estos eventos no miden la duración de las escrituras ni de la recuperación. Excluye los datos de usuario de las trazas. Aísla los fallos del exportador dentro del observador. Si el callback de progreso lanza una excepción, se interrumpe la operación.
