---
title: "Registro de eventos"
sourceRevision: 593673f9e2c68c6d61b5a889af300b74e1aff2611dfc087e6a3f1eb3399f4d94
---

Pasa un registrador existente para saber qué herramientas se ejecutaron, qué decidió el revisor y cuánto tardó cada paso. El SDK desactiva el registro de diagnóstico de forma predeterminada.

```ts
const agent = createAgent({ model, tools, logger: console })
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript envía un objeto a `debug`, `info` (o `log` en NestJS), `warn` o `error`. También puedes pasar una instancia de Pino o Winston. Python envía un mensaje legible con campos estructurados en `record.agent_inside`. Configura los niveles y destinos en tu aplicación. Por ejemplo, usa `logging.basicConfig(level=logging.DEBUG)` en un script de Python independiente. Si usas un transporte stdio, evita escribir los registros en stdout.

Activa debug para ver las llamadas individuales. Los turnos completados y pendientes usan el nivel info. Otras interrupciones, como `outcome_unknown`, usan warning. Los errores usan error. Ambos SDK utilizan los nombres de campo siguientes.

| Campo | Tipo | Qué registra el SDK y cuándo |
| --- | --- | --- |
| `message` | string | Entrada de TypeScript. Python registra el mensaje legible por separado. |
| `event` | string | Siempre. Puede ser `generate`, `tool.review`, `answer.review`, `read`, `preview`, `execute`, `routing`, `compression` o `turn`. |
| `durationMs` | number | Tiempo transcurrido en cada evento. |
| `operation` | string | Operación del turno: `run`, `propose`, `approve`, `reject` o `restore`. |
| `tool` | string | Nombre de la herramienta, si está disponible. |
| `verdict` | string | Decisión del revisor, si está disponible. |
| `purpose` | string | Propósito de la llamada interna al modelo, `classify` o `compress`. Se omite en la generación ordinaria. |
| `tier` | string | Nivel de enrutamiento efectivo en los eventos `routing` y en los eventos `generate` con selección de nivel: `routine`, `reasoning` o `advanced`. |
| `classification` | string | Resultado del enrutamiento: `selected`, `below_threshold` o `invalid`. |
| `confidence` | number | Valor de confianza sin procesar que indica el clasificador, si es válido. No es una probabilidad calibrada. |
| `compressionOutcome` | string | Resultado de la compresión: `accepted`, `invalid`, `unavailable`, `skipped_budget`, `skipped_request_size` o `skipped_oversized_pair`. |
| `tokens` | number | Consumo indicado para una llamada al modelo. |
| `totalTokens` | number | Consumo del turno, si se conoce. Si alguna llamada al modelo falla o no informa del consumo, se desconoce el total, aunque las anteriores sí hayan indicado su consumo. |
| `finishReason` | string | `completed`, `pending`, `outcome_unknown` o un [motivo de interrupción](errors.md#when-a-turn-stops). |
| `actionStatus` | string | Estado del comprobante guardado: `completed`, `declined` o `not_executed`. |
| `limitReason` | string | [Límite concreto](context.md#limits), si se conoce. |
| `failed` | Boolean | Una llamada lanzó una excepción. Puede faltar el motivo de finalización. |

El evento `execute` mide la duración de la función de retorno. Consulta el comprobante para conocer el resultado de la operación de negocio. Un turno completado puede registrar una acción rechazada. Los eventos `routing` y `compression` registran decisiones del núcleo de ejecución del turno. Usa el evento `generate` con `purpose` para conocer la duración y el consumo de la llamada de clasificación o compresión.

Pasa la misma opción a `createMcpServer`, `create_mcp_server` o `register_tools` para las lecturas y los turnos de acción de MCP. Las llamadas directas tienen sus propios diagnósticos. Pasa un registrador en las opciones de la llamada de TypeScript o activa DEBUG en el registrador de Python llamado agent_inside.tools. Usa nombres de herramientas estables y sin datos personales. Los registros omiten los prompts, los argumentos, las salidas, los mensajes de excepción y los identificadores de hilos y acciones. Evita guardar los ID de hilos y propuestas en los registros de tu propia aplicación.

Usa `agent.stream()` para actualizar la interfaz durante la compresión (`compress`), la generación (`generate`), la selección de herramientas (`tool`), la revisión (`review`), las consultas (`read`) y las vistas previas (`preview`). El SDK aísla los fallos del registrador para que no afecten a las actualizaciones del flujo.
