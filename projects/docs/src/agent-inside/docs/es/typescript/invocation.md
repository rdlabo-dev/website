---
title: "Opciones de ejecución"
sourceRevision: 4e68b7ae64d684201fc4b00b5d31518e1b0f62492991e45326dc9323f43af296
---

Una consulta de reservas puede exigir un plazo menor que un informe en segundo plano. Fija límites para la solicitud actual. Aplica [límites por usuario](usage.md#per-user-allowances) en la aplicación. Consulta la configuración completa en el [ejemplo con tipos verificados](invocation.mts).

## Fijar límites para una ejecución

```ts
const agent = createAgent({ model, tools });
const defaults = { instructions: 'Report exact counts.', onEvent: observe };

const turn = await agent.run(message, {
  ...defaults,
  limits: { maxSteps: 3, maxOutputTokens: 800 },
  budget: { accountId, limitTokens, usedTokens },
  signal: request.signal,
});
```

`limits` se aplica a una llamada. `budget` gestiona una cuenta acumulativa, reservas y liquidación. `signal` permite cancelar externamente. Nunca copies JSON no fiable en estas opciones. Determina cuenta y límites en el servidor.

| Límite | Lo que realmente importa |
| --- | --- |
| `maxToolOutputBytes` | Límite de bytes por respuesta de herramienta antes de paginar. |
| `maxSteps` | Se realizan intentos de generación, incluyendo borradores, correcciones y intentos de transporte. |
| `maxTokens` | Se permite la entrada a través de las etapas de clasificación, generación, revisión y compactación. No se deshabilita el funcionamiento del modelo en ningún momento. La última respuesta en tiempo real puede superar los límites establecidos, y se factura por completo. |
| `maxOutputTokens` | Límite de proveedores por generación, incluyendo la generación de resúmenes. Los transportes directos personalizados deben declarar e implementar soporte para esto. |
| `maxRetries` | Los intentos de recuperación se realizan en caso de fallos en la generación de datos, por defecto. Cero significa que no se realiza ningún intento de recuperación. Las correcciones realizadas también contarán como parte de los pasos necesarios para la recuperación. |
| `timeoutMs` | La fecha límite para la cooperación comienza antes de que se inicie la cola de espera. El primer solicitante o llamante que cancela su solicitud gana. |

Todos los proveedores permiten cinco intentos de generación por defecto. Define `maxSteps: 0` para omitir llamadas al modelo. El máximo es 4.294.967.295. Consultar dos fuentes por separado y redactar una respuesta exige al menos tres intentos si cada lectura se propone individualmente. Una corrección puede consumir otro. Las lecturas paralelas pueden ejecutarse juntas tras revisiones individuales. Estas son secuenciales y también consumen tokens.

Los límites de salida y tiempos de espera son enteros seguros positivos. Los tiempos deben caber en un temporizador de 32 bits con signo. Consulta [lecturas paralelas](execution.md) para el entero positivo `maxParallelReads`. `maxToolOutputBytes` exige al menos 128 bytes. Usa `limits.maxSteps` y `limits.maxTokens` por solicitud. Los límites mal ubicados se rechazan antes de la inferencia. Ningún límite aumenta una reserva menor. Cancelar no revierte escrituras. El entorno espera el trabajo pendiente y la liquidación aunque el controlador ignore la señal. Transmítela a operaciones posteriores. Las llamadas independientes al modelo dentro de herramientas propias quedan fuera de la medición.

## Obtener un resultado tipado

```ts
const output = z.object({
  wines: z.array(z.object({ name: z.string(), remaining: z.number() })),
});

const turn = await agent.run('Which wines are low?', { output });
if (turn.finishReason === 'completed') {
  for (const wine of turn.output.wines) console.log(wine.name, wine.remaining);
}
```

El mismo esquema funciona con `thread.run` y con ambos métodos de `runStreamed`. Las ejecuciones con puntos de control solo admiten texto. Si se usa únicamente la aprobación, se admite una salida tipada. Usa un validador de confianza compatible con Standard Schema y un conversor de entrada Standard JSON Schema para Draft 2020-12. Zod ofrece ambos desde la versión 4.5.4 de la serie 4.x. Con Valibot, pasa `output: toStandardJsonSchema(schema)` de `@valibot/to-json-schema`. Si falta el conversor, se produce un error antes de llamar al modelo.

Las entradas de herramientas usan el mismo contrato. Proporciona un esquema de objeto y conserva la estructura de objeto de los argumentos transformados. Tanto el chat como MCP anuncian los campos antes de la transformación. El manejador recibe los valores validados. Por ejemplo, `inputSchema: toStandardJsonSchema(v.strictObject({ sku: v.string() }))` rechaza los campos adicionales. Usa transformaciones deterministas, ya que una acción confirmada vuelve a validar la entrada guardada antes de enviarla. El entorno de ejecución proporciona el esquema al modelo, valida JSON antes de la revisión y solo devuelve el valor analizado y aceptado. Los candidatos inválidos consumen intentos de generación. En caso de fallo no hay salida parcial. La validación y las transformaciones asíncronas se ejecutan antes de la revisión, por lo que deben carecer de efectos secundarios. La revisión semántica contrasta la propuesta del modelo con las evidencias. La aplicación es responsable de todas las transformaciones.

Un objeto RunResult tipo “typed” almacena en el servidor el texto sin procesar y los resultados procesados. En caso de éxito, se selecciona explícitamente el cuerpo público JSON. La misma regla se aplica al resultado final de una ejecución en flujo.

```ts
if (turn.finishReason === 'completed') {
  return turn.toResponse({ serialize: ({ wines }) => ({ count: wines.length }) });
}
return turn.toResponse();
```

Devuelve JSON de forma síncrona desde `serialize`. Espera a que finalice todo el trabajo asíncrono antes de llamar a `toResponse()`. El valor seleccionado se coloca en `data`. El entorno de ejecución añade los datos contables públicos y el identificador del hilo en `meta`. El texto normal, los errores y las interrupciones conservan sus respuestas predeterminadas. Los manejadores de solicitudes usan la proyección de respuesta configurada. Todas las proyecciones deben devolver valores JSON simples. Se omiten los campos de objeto no definidos. Los datos de respuesta y los elementos de los arrays deben estar definidos. Convierte explícitamente las fechas en cadenas. Para las operaciones terminales definidas por la aplicación, usa [Respuestas estructuradas](structured.md).

Para un [Acción de chat](conversations.md#actions-and-existing-tools) con un esquema `output`, devuelva el JSON correspondiente desde la función `reply` del tool, por ejemplo, `reply: result => JSON.stringify({ remaining: result.quantity })`. El tiempo de ejecución valida directamente este texto.

## Observar un ciclo de vida

`stage.completed` informa de cada intento del modelo. `tool.completed.status` distingue un fallo de una solicitud de confirmación. Una pausa termina con un único evento `run.completed` cuyo estado es `interrupted`. Solo el RunResult de confianza y su proyección HTTP contienen la interrupción. Consulta [Eventos](api.md#observing-a-run).

### Decisiones previas a la ejecución

En el servidor, `onEvent` recibe `tool.rejected` una vez por cada lote de propuestas rechazado, únicamente con un identificador de ejecución y un motivo. Los motivos incluyen herramientas no disponibles, argumentos inválidos, llamadas múltiples, revisión desfavorable y agotamiento del presupuesto. Los clientes no ven nombres ni entradas. Si el fallo se produce tras el envío, se usa `tool.completed`. Un intento fallido sin recuento fiable lleva `usageStatus: 'unknown'` en `turn.usage.calls`. Un recuento parcial representa un límite inferior. Si falta el recuento, se suma cero al total, lo cual no implica que la solicitud fuera gratuita. Los totales incluyen reintentos y estimaciones explícitas del adaptador. Consulta [Uso y fuentes de costos](usage.md#read-the-provenance-of-a-charge).
