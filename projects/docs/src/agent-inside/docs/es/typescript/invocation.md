---
title: "Opciones de ejecución"
sourceRevision: 0486cc8f75bd70a0a9d2add5c9304489c26b2c23a17672568ec9539f9e1ba2c2
---

Una consulta desde la pantalla de reservas puede necesitar un plazo más corto que un informe en segundo plano. Configura los valores predeterminados del agente y reduce el plazo para esa pantalla. Consulta la configuración completa en el [ejemplo con verificación de tipos](invocation.mts).

## Fijar límites globales y reducirlos por solicitud

```ts
const agent = createAgent({
  model,
  tools,
  limits: { maxSteps: 5, maxTokens: 10000, maxRetries: 1, timeoutMs: 30000 },
});

const turn = await agent.run(message, {
  limits: { maxSteps: 3, maxOutputTokens: 800 },
  budget: { accountId, limitTokens, usedTokens },
  signal: request.signal,
});
```

`limits` se aplica a una sola invocación. Cada campo utiliza el valor configurado de forma más precisa. `budget` posee una cuenta acumulada, así como reservas y liquidaciones. `signal` permite cancelaciones externas. Nunca copie los datos de JSON a estas opciones. Derive los datos relacionados con la cuenta y los límites de gastos desde el servidor.

| Límite | Lo que realmente importa |
| --- | --- |
| `maxSteps` | Se realizan intentos de generación, incluyendo borradores, correcciones y intentos de transporte. |
| `maxTokens` | Se permite la entrada a través de las etapas de clasificación, generación, revisión y compactación. No se deshabilita el funcionamiento del modelo en ningún momento. La última respuesta en tiempo real puede superar los límites establecidos, y se factura por completo. |
| `maxOutputTokens` | Límite de proveedores por generación, incluyendo la generación de resúmenes. Los transportes directos personalizados deben declarar e implementar soporte para esto. |
| `maxRetries` | Los intentos de recuperación se realizan en caso de fallos en la generación de datos, por defecto. Cero significa que no se realiza ningún intento de recuperación. Las correcciones realizadas también contarán como parte de los pasos necesarios para la recuperación. |
| `timeoutMs` | La fecha límite para la cooperación comienza antes de que se inicie la cola de espera. El primer solicitante o llamante que cancela su solicitud gana. |

Para comparar los proveedores, se debe establecer el mismo valor explícito `maxSteps`. Las cantidades mínimas de generación, por defecto, varían según la ruta de ejecución. Un flujo de trabajo que lee dos fuentes y luego escribe una respuesta necesita al menos tres intentos de generación, si cada lectura se realiza por separado. Una corrección puede requerir otro intento de generación. Las lecturas paralelas pueden ejecutarse simultáneamente después de que se hayan realizado las revisiones individuales. Estas revisiones se ejecutan

Los pasos, los límites de salida y los tiempos de espera son enteros positivos seguros. Los tiempos de espera deben caber en un temporizador de 32 bits con signo. Consulta [Lecturas paralelas](execution.md) para el entero positivo `maxParallelReads`. Los demás límites admiten cero. Usa `limits.maxSteps` y `limits.maxTokens` al inicio o en cada solicitud. Los límites mal ubicados se rechazan antes de la inferencia. Un límite nunca amplía una reserva menor. Cancelar no revierte una escritura. El entorno de ejecución espera a que finalicen el trabajo pendiente y la liquidación, aunque un manejador ignore la señal. Pasa la señal a las operaciones posteriores. El medidor del entorno de ejecución no incluye solicitudes independientes a modelos dentro de las herramientas de la aplicación.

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

## Delegar una consulta pública

`asTool` permite que un padre pueda hacer una pregunta a un agente de solo lectura. Importelo desde `@agent-inside/core`.

```ts
const inventory = createAgent({ model, tools: { stock } });
const concierge = createAgent({
  model,
  tools: { inventory: asTool(inventory, { description: 'Look up public stock by SKU' }) },
});
```

Se utilizan herramientas de lectura públicas y explícitas, que no requieren servicios privados. El niño recibe el mensaje seleccionado y la señal de cancelación del padre. No recibe ninguna conversación, archivos adjuntos, credenciales ni contexto de la aplicación. El texto revisado se utiliza como prueba. Solo se delegan las preguntas que el proveedor del niño puede ver.

El agente principal reserva y liquida el uso una sola vez. Cada intento del agente subordinado conserva sus propios identificadores de cargo y comunica al observador los identificadores de su agente principal y de la raíz. Se aplican los límites más estrictos de tokens y tiempo de espera. Los límites de llamadas incluyen las herramientas del agente subordinado. Las ejecuciones con delegaciones serializan las lecturas y permiten un máximo de tres invocaciones subordinadas en total, con un solo nivel de profundidad. El agente subordinado no puede tener presupuesto, autorización, historial de modelo ni almacenamiento propios. La ejecución duradera y la vinculación autónoma de MCP rechazan estas delegaciones.

### Delegar una acción que requiere aprobación

Deje que un niño proponga argumentos para una sola acción portátil. El padre tiene el derecho de aprobarla. Ambos catálogos deben utilizar el mismo nombre de la acción.

```ts
const stock = createAgent({ model, tools: { reserve } });
const parent = createAgent({
  model,
  tools: { reserve: asTool(stock, { action: 'reserve', description: 'Reserve stock' }) },
  storage: { conversations },
  execution: { interrupts: true, version: 'stock-v1' },
});
const thread = parent.startThread({ scope: [userId] });
const result = await thread.run('Reserve one bottle of red');
```

Usa un almacén compartido con `withLock`. Configura `approval: 'required'` y proporciona una vista `preview` que contenga una revisión, un resumen y los cambios. Solo una decisión humana sobre la operación guardada puede autorizar una escritura del agente subordinado. Si el agente principal está autenticado, incluye `permissions` en las opciones de delegación. El agente subordinado no recibe servicios del principal, ni siquiera al reanudar o conciliar. Usa únicamente acciones cuyos manejadores puedan comprobar su destino sin esos servicios.

Muestra al usuario la solicitud de confirmación y [Resumen del hilo principal](execution.md) con su decisión. Un nuevo proceso puede volver a abrir ese hilo con la misma identidad. Antes de asumir la escritura, vuelve a comprobar el acceso y la orden exacta. Al reanudar, no se ejecuta ningún modelo. Usa la clave de idempotencia e implementa `reconcile` para los resultados inciertos. Cambia la versión de ejecución del agente principal cada vez que cambie el contrato del agente subordinado. Este modo excluye los puntos de control, la delegación anidada y la vinculación de MCP.

### Delegación y herramientas compartidas

Guarde las herramientas de negociación en una mapa compartido. Añada `asTool()` únicamente a la copia del agente. Tanto `bindTools` como MCP rechazan a los delegados, ya que requieren que se ejecute una operación de tipo “parent”.

```ts
const tools = { stock };
const agent = createAgent({ model, tools: { ...tools, wine: asTool(wineAgent, { description: 'Search wines' }) } });
const mcp = createMcpServer({ name: 'inventory', version: '1', tools });
```

El niño `run.completed` indica el motivo de su finalización. La herramienta padre indica `failed`, `cancelled`, `max_steps` o `budget_exceeded` en caso de fallos en las delegaciones. Los mensajes de excepción permanecen privados.
