---
title: "Contexto e historial"
sourceRevision: b5c3aa34f2149ff93bc6f7a5daf2bb801e7f3c4ab91603893847ff5e790ebd25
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

Cada turno permite cinco generaciones. Tras leer cuatro páginas queda una generación para responder si no hubo correcciones. La última solo ofrece cambios autorizados. Si el modelo insiste en leer, se detiene con `max_steps` antes de la revisión o ejecución. Un cambio propuesto aún puede pasar por la revisión y la vista previa para su aprobación humana. Los datos acumulados pueden alcanzar `limit` antes porque el comando serializado del entorno de ejecución debe caber en 16 KiB antes de adjuntar la conversación anterior.

## Límites

Los datos de pantalla y la conversación previa tienen un límite conjunto de 16 KiB. Las indicaciones serializadas, incluidas las instrucciones, se limitan a 64 KiB. La solicitud completa al modelo, incluidas las definiciones de herramientas, tampoco puede superar los 64 KiB antes de añadir adjuntos.

Ante un [`AgentError`](recovery.md#stopped-turns) con motivo `limit`, comprueba `limitReason` en TypeScript o `limit_reason` en Python. Ambos SDK también registran `limitReason` y `totalTokens` cuando están disponibles.

| Motivo | Qué comprobar |
| --- | --- |
| `request_size` | Limita la pregunta a 16 KiB. El máximo de 64 KiB se aplica por separado a las directrices serializadas y a cada solicitud al modelo. Acorta las instrucciones, el historial o las definiciones de herramientas. Pagina los resultados grandes. La revisión o la siguiente generación pueden superar el límite aunque la primera solicitud quepa. |
| `token_budget` | Comprueba el presupuesto configurado y el consumo durante la generación y la revisión. Los recuentos ausentes o no válidos también detienen la inferencia con presupuesto. |
| Ausente | Otros límites, como los de evidencias y contexto anteriores, aún registran `limit` sin motivo. |

## Observar las llamadas

Pasa tu registrador habitual para ver qué herramientas se ejecutaron, qué decidió el revisor y cuánto tardó cada paso. Omítelo para desactivar los diagnósticos del SDK.

```ts
const agent = createAgent({ model, tools, logger: console });
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript envía un objeto a `debug`, `info` (o `log` con NestJS), `warn` o `error`. También puedes pasar una instancia de Pino o Winston. Python envía un mensaje legible con campos estructurados en `record.agent_inside`. Configura los niveles y destinos en tu aplicación. Por ejemplo, usa `logging.basicConfig(level=logging.DEBUG)` en un script de Python independiente. Si usas transporte stdio, evita enviar registros a stdout.

Activa debug para ver llamadas individuales. Los turnos completados y pendientes usan info. Otras interrupciones como `outcome_unknown` usan warning. Los errores usan error. Ambos SDK usan los siguientes nombres de campo.

| Campo | Tipo | Cuándo aparece |
| --- | --- | --- |
| `message` | string | Entrada de TypeScript. Python registra el mensaje legible por separado. |
| `event` | string | Siempre. Puede ser `generate`, `tool.review`, `answer.review`, `read`, `preview`, `execute` o `turn`. |
| `durationMs` | number | Tiempo transcurrido en cada evento. |
| `operation` | string | Operación del turno. Puede ser `run`, `propose`, `approve`, `reject` o `restore`. |
| `tool` | string | Nombre de la herramienta, si está disponible. |
| `verdict` | string | Decisión de la revisión, si está disponible. |
| `tokens` | number | Consumo declarado para una llamada al modelo. |
| `totalTokens` | number | Consumo del turno, si se conoce. |
| `finishReason` | string | `completed`, `pending`, `outcome_unknown` o un [motivo de interrupción](recovery.md#stopped-turns). |
| `actionStatus` | string | Estado del comprobante guardado. Puede ser `completed`, `declined` o `not_executed`. |
| `limitReason` | string | [Límite concreto](#limits), si se conoce. |
| `failed` | Boolean | Una llamada generó una excepción. Puede faltar el motivo de finalización. |

Un evento `execute` mide la duración de la función de retorno. Consulta el comprobante para conocer el resultado de negocio. Un turno completado puede registrar una acción rechazada.

Pasa la misma opción a `createMcpServer`, `create_mcp_server` o `register_tools` para las lecturas y los turnos de acción de MCP. Las llamadas directas tienen diagnósticos propios. Pasa un registrador en las opciones de llamada de TypeScript o activa DEBUG en el registrador de Python llamado agent_inside.tools. Usa nombres de herramienta estables sin datos personales. Las entradas omiten instrucciones del modelo, argumentos, salidas, mensajes de excepción e identificadores de hilos y acciones.

Usa `onProgress` u `on_progress` para actualizar la interfaz durante la generación, la revisión y las lecturas. Si la función de progreso genera una excepción, interrumpe la operación. El SDK aísla los fallos del registrador y mantiene intacto el flujo de progreso.
