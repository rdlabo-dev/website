---
title: "Uso y coste"
sourceRevision: f47103daa94d9517db2e2fed8d746c80db89955115f77a71896ecfdb685593ef
---

¿Cuántos tokens consume una respuesta? Una consulta de disponibilidad puede requerir varias llamadas al modelo. Fija un presupuesto para todo el turno e incluye tanto la revisión como la generación. Para medir el coste adicional de la misma tarea, [compara las llamadas al modelo y la latencia con AI SDK](../../eval/README.md#compare-with-ai-sdk).

Pasa un presupuesto por ejecución, por ejemplo `budget: { limitTokens: 500_000, usedTokens: 120_000 }`. Cada turno reserva hasta 12.000 tokens o el saldo restante si es menor. Define `maxTurnTokens` en el presupuesto para cambiar el límite. Cada llamada nueva verifica la cuota. Una llamada en curso puede superarla. Se cobran todos los tokens declarados. Una cuota agotada devuelve HTTP 429 antes de la inferencia. Si un turno estructurado alcanza el límite antes del siguiente paso, el controlador predeterminado devuelve 429 o envía un evento de error al flujo abierto.

`limitTokens` no se reinicia por calendario. El contador predeterminado pertenece a una cuenta y cubre sus hilos. La opción `usedTokens` lo inicia con el importe ya gastado.

El almacén predeterminado de cuentas en memoria dura lo mismo que el agente. Conserva una fila por cuenta y período de facturación, incluso de meses anteriores. El vencimiento de una reserva no borra el saldo. Para servicios de larga duración usa un almacén transaccional con retención que contemple liquidaciones tardías. Consulta el [ejemplo de servidor](http.md#share-one-agent) y pasa `budget.store` en cada ejecución.

## Cuotas por usuario

Carga la cuota actual en la ruta autenticada. Usa la misma función del servidor para cada turno, aprobación y recuperación. Detente si falla la consulta. Omitir `budget` elimina el límite de cuenta.

```ts
const plan = await subscriptions.current(member.id);
const budget = {
  store: transactionalStore,
  accountId: JSON.stringify([tenant.id, member.id]),
  monthlyTokens: plan?.monthlyTokens ?? 0,
};
const turn = await agent.run(message, { scope, context, budget, limits: { maxSteps: 3 } });
```

La cuenta predeterminada sigue todo el ámbito de conversación. Un ID estable conserva el saldo entre tiendas y cambios de pertenencia. Comparte un almacén transaccional entre procesos. Conserva ID y almacén originales de las cuentas con nombre.

Solo la cuenta transaccional liquida el consumo. La función opcional `modelHistory.record` registra estadísticas del modelo. Si falla, el turno liquidado conserva respuesta, traza y consumo. Informa de fallos estadísticos en tu función. Usa una clave de facturación única y estable y muestra totales solo a usuarios autorizados. Configura `budget.store` con un almacén transaccional compartido entre procesos. Prevalece el mayor entre consumo guardado y `usedTokens`. Iniciar un chat no reinicia el gasto.

Por ejemplo, después de una ronda en la que se utilizaron 300 tokens, a partir de un valor inicial de 120,000, los campos públicos son…

```json
{
  "usage": { "totalTokens": 300 },
  "budget": { "limitTokens": 500000, "usedTokens": 120300, "remainingTokens": 379700 }
}
```

`agent.run()`, `thread.run()` y el flujo de datos completado devuelven el mismo saldo, junto con información detallada sobre el uso real. El saldo restante es la cantidad máxima menos el uso realizado; este valor se mantiene en cero. Las reservas pendientes afectan únicamente la admisión de usuarios.

Al crear un agente por solicitud proporciona en cada una un `usedTokens` actual fiable (incluido cero) o usa un `store` transaccional compartido. Una instantánea sola no coordina solicitudes simultáneas ni conserva cargos tras errores. Para varios workers usa el almacén con `scope` autenticado. Prevalece el mayor consumo entre el guardado y el proporcionado. Cambia de ámbito para iniciar otra cuota. Limita la memoria a la conversación autorizada.

Para meses naturales UTC, `{ monthlyTokens: 500_000 }` mantiene el cambio automático de mes. El saldo inicial solo se aplica al primer mes. Ambas opciones usan claves de almacenamiento distintas. Usa `monthlyBudget` para reservas completas o un límite en dólares. Para limitar la salida con presupuesto mensual define `limits.maxOutputTokens` en la ejecución.

```js
import { monthlyBudget } from '@agent-inside/core';
import { modelHistory } from '@agent-inside/core/structured';

const budget = monthlyBudget({ scope: tenantId, monthlyTokens: 500_000, maxTurnTokens: 12_000 });
const history = modelHistory();
const agent = createAgent({ model: Object.assign(model, { modelHistory: history }), tools });
const turn = await agent.run(message, { budget });
```

Al publicar una biblioteca TypeScript que reexporta la instancia de presupuesto, anota la variable exportada con `ReturnType<typeof monthlyBudget>` para que su declaración use la ruta pública de importación.

Reutiliza estos objetos entre los turnos de un mismo ámbito. El almacén predeterminado reside en memoria. Para compartir cuotas, implementa `BudgetStore.update` de forma atómica. La contabilidad usa meses en UTC. El almacén del presupuesto guarda el importe liquidado de `usd` como una cadena decimal no negativa. Inicializa las cuentas vacías con `usd: "0"`. La admisión compara la suma exacta de los cargos liquidados y las reservas abiertas con el límite configurado. Para admitir solicitudes según el coste en dólares se necesitan tanto `monthlyUSD` como un valor positivo de `reserveUSD`. Los cargos reales pueden superar la reserva. El uso sin precio impide nuevas admisiones en dólares durante ese periodo.

## Reservas abandonadas

Por defecto, se incluyen asignaciones incorporadas y una capacidad de reserva de `monthlyBudget` durante 15 minutos. Se debe establecer `holdTtlMs` como un número entero positivo, mayor que el tiempo máximo esperado para completar la reserva. Cada reserva registra `createdAt` y `expiresAt` en milisegundos, además del valor en dólares. Se utilizan relojes sincronizados. La próxima reserva o snapshot del cuenta elimina las reservas que ya han expirado de forma permanente. No es necesario realizar ningún trabajo en segundo plano.

La caducidad libera capacidad, pero no cancela el trabajo. Una liquidación tardía sigue imputando el uso real a la cuenta y al periodo originales, aunque la capacidad se haya reutilizado. Las llamadas repetidas a `settle` de una misma concesión comparten una promesa. El trabajo tardío puede elevar el uso por encima del límite. Concilia los registros del proveedor si un proceso termina antes de informar del uso o si falla la liquidación. Los adaptadores de reservas externos gestionan su propia caducidad y deduplicación.

## Uso del modelo y decisiones del revisor

Pasa `modelHistory()` como `model.modelHistory` para recopilar tokens de generación, costes y número de revisiones por dificultad y modelo. Guarda `history.snapshot()` y devuélvelo a `modelHistory(snapshot)` para restaurarlo. El revisor decide si acepta una generación. Mide el éxito de la tarea por separado. Las estadísticas nunca cambian el modelo elegido ni los precios configurados.

Usa `agent.threads({ conversations })` para historial compartido. Proporciona un `BudgetStore` atómico como `budget.store` junto con `limitTokens`. Una reserva puede devolver `outcomes` (inicialmente `{}`) a `reservedTokens`. Su almacén recibe entonces un quinto argumento de liquidación solo con estadísticas del turno. Usa `mergeOutcomes` una vez en la misma transacción que el consumo.

El router nunca selecciona modelos que no se encuentren en el nivel requerido. El catálogo OpenRouter se almacena en la memoria caché durante una hora para cada proveedor. Además, se excluyen aquellos modelos que no cuenten con soporte técnico. También se lee el precio del catálogo cuando está disponible.

Cada clasificador devuelto, cada generación, compresión y muestra de revisión contribuyen a `usage.totalTokens`. Aquí hay una pregunta ilustrativa:

| Etapa | Resultado | Tokens | Total acumulado |
| -------------------- | ------------------------------------------ | -----: | ------------: |
| Clasificación | Comience de forma habitual. | 40 | 40 |
| Generación de rutinas | Dos propuestas locales fueron rechazadas antes de su revisión. | 120 | 160 |
| Generación de razonamientos | Se propuso una búsqueda de información. | 180 | 340 |
| Revisión de acciones | Acepte y ejecute la operación una vez. | 50 | 390 |
| Generación de razonamientos | Borrador “12 botellas” | 90 | 480 |
| Revisión de respuestas | Aceptar | 40 | **520** |

`usage.calls` enumera etapa, modelo, tokens y detalles de costes disponibles. Cada llamada prioriza el coste declarado en USD, incluso cero. AI SDK lee metadatos de la puerta de enlace y del proveedor y consumo bruto. Workers AI también consulta cargos por ID de registro de la respuesta. Si falta el importe, el entorno lo estima con el catálogo OpenRouter y luego recurre a `model.rates` opcional por ID de modelo. Desactiva precios de catálogo para usar solo estimaciones propias. Define `input` y `output` en USD por millón de tokens. Incluye el ID de modelo de Jev. Define `cachedInput` para lecturas de caché con descuento. Solo los aciertos válidos dentro del recuento de entrada declarado reciben esa tarifa. Si una muestra carece de coste y datos suficientes para calcularlo, `usage.cost` de todo el turno es `null`. Los costes individuales conocidos siguen visibles.

Cuando los precios están disponibles, el router compara los modelos que tienen una dificultad igual o superior a la seleccionada por Jev. El router avanza hacia la opción más favorable si ningún precio unitario aumenta y al menos uno disminuye. Un valor opcional de `successRate` por modelo (de 0 a 1; por defecto: 1) se utiliza para dividir los dos precios en esta comparación. Los resultados de la evaluación propia se utilizan para determinar el precio. Cero significa que no se han observado resultados positivos. Si los precios no están disponibles o existe una compensación entre los costos de entrada y salida, se mantiene la opción inicial. Las repeticiones de la prueba pueden seguir ocurriendo. Los costos reportados nunca

```js
const agent = createAgent({ model, tools });
const turn = await agent.run(message, {
  budget: {
    maxTurnTokens: 8000,
    reserve: (tokens) => account.reserve(tokens),
  },
});
```

En conversaciones gestionadas `reserve` devuelve `{ reply: Response }` para denegar o `{ settle: async usage => ... }` para admitir. La denegación omite inferencia y actualización del historial. `turn.toResponse()` reenvía la respuesta del host, así que asegúrate de que su contenido sea seguro para clientes. Si también defines `limits.maxTokens` se aplica el menor límite por turno. El entorno liquida el consumo observado una vez incluso ante error o cancelación. Se rechazan valores numéricos de `budget`.

En los agentes de texto, las excepciones de herramientas y los fallos de almacenamiento devuelven un [RunResult](api.md#completion-and-recovery) fallido. El resultado conserva el consumo observado y el saldo si la liquidación lo devolvió. Si la liquidación falla, el saldo queda indeterminado. Concilia los datos con la cuenta antes de reintentar. Si el transporte falla antes de notificar el consumo, pueden quedar cargos sin determinar. El host gestiona las reservas de cuota, la persistencia y la liquidación.

Usa `reservedTokens` de `@agent-inside/core` con cualquiera de las conexiones de modelo. Pasa `store`, `scope`, `period` y `limitTokens`. Define `maxTurnTokens` para una reserva fija. De lo contrario el entorno estima una retención temporal con la entrada, herramientas, límite de pasos y `maxOutputTokens` (2400 por defecto) para controlar concurrencia. Define `limits.maxOutputTokens` para limitar la salida generada. Liquida el consumo declarado contra la misma reserva. La utilidad vincula `store.reserve(scope, period, estimate, limit)` y `store.settle(scope, period, id, tokens)` a la misma reserva. El almacén devuelve un ID reservado o un estado de ocupado o límite. Devuelve `{ usedTokens }` desde `settle` con el total acumulado de la misma transacción para incluir el informe de tokens en la respuesta. Devolver `void` mantiene privado el saldo. El host gestiona calendario, seguridad transaccional y vencimiento de reservas abandonadas.

### Guardar una reserva de tokens

Para llevar un registro transaccional de tokens, pasa `createReservationStore<Scope>({ update })` de `@agent-inside/core/structured` como almacén. En `update(scope, period, change)`, bloquea la cuenta y después espera a que se resuelva `change(account)`. Inicializa las cuentas nuevas con `{ tokens: 0, reservations: [] }`. Guarda la cuenta modificada y devuelve el resultado de la función de retorno. En caso de fallo, revierte todos los cambios a la vez. Incluye `outcomes: null` o `outcomes: {}` en las cuentas nuevas para acumular estadísticas de los modelos. Omite el campo para guardar únicamente los cargos y las reservas.

Las reservas liberan capacidad tras 120 segundos, un plazo configurable con `holdTtlMs`. De forma predeterminada, permanecen en la fila hasta su liquidación para que un cargo tardío pueda contabilizarse una sola vez. Las reservas sin resolver pueden acumularse durante un periodo de facturación. Para limitar el tamaño de la fila, pasa `change(account, { save, take })`. La siguiente reserva traslada las reservas caducadas a `save(holds)` dentro de la misma transacción. Identifica los comprobantes por ámbito, periodo e identificador de reserva. `take(id)` debe eliminar de forma atómica el comprobante correspondiente y devolver true una sola vez. Conserva los comprobantes pendientes hasta la liquidación o la conciliación explícita. Cuéntalos por separado de las reservas activas. Un turno en primer plano puede gastar el último token. Pasa `'background'` como quinto argumento de reserva para exigir un margen adicional sobre la estimación.

### Identificar el origen de un cargo

Revisen cada entrada del lado del servidor que se encuentra en `turn.usage.calls`. El número de tokens y su precio en dólares provienen de fuentes independientes.

| Campo | Informado | Estimado/a | Desconocido |
| --- | --- | --- | --- |
| `usageStatus` | Cantidad de proveedores | Estimación del adaptador explícito | Cuentas incompletas o inexistentes |
| `costStatus` | Cargo indicado | Cálculo de las tasas | Precio no utilizable |

Un cero explícito es válido. Si el informe de tokens está incompleto, el valor público de `usage.totalTokens` es nulo, también en las respuestas de HTTP y en los eventos de finalización. Los registros por llamada y el libro interno de liquidación conservan los recuentos conocidos. Comprueba si el valor es nulo antes de hacer cálculos o mostrar el saldo restante. Si un adaptador dispone de una estimación fundamentada, puede marcar su recuento de tokens como estimado. Proporciona solo cargos reales en `cost`. Un cargo proporcionado sigue figurando como notificado aunque se haya estimado el número de tokens. El entorno de ejecución nunca deduce el recuento de tokens a partir del número de caracteres. Tanto los recuentos notificados como los estimados consumen cuota. Si se desconoce algún cargo, el coste del turno es nulo. El almacén mensual conserva los cargos conocidos e incrementa `unpriced`. Una cuenta con límite en dólares bloquea entonces las nuevas reservas hasta que el host concilie el cargo pendiente. Si hay un límite de tokens, el entorno de ejecución deja de admitir llamadas al modelo cuando se desconoce el recuento. La cuenta de tokens integrada establece `incompleteTokens` y bloquea las reservas nuevas hasta que el host concilie la cuenta o empiece otro periodo. Si el almacén solo acepta una liquidación numérica y se desconoce el total, el entorno de ejecución liquida por precaución al menos la reserva original. Mantén una cuota en el proveedor para imponer un tope estricto de facturación.

Durante una actualización gradual, se deben mantener los datos sin que haya `createdAt` dentro de ellos, para los trabajadores antiguos. La expiración de estos datos sigue siendo una forma de liberar capacidad. Es necesario eliminar los datos antes de pasar a una versión que no pueda leer los recibos archivados.

### Probar una consulta registrada

Usa el [catálogo de herramientas](tools.md) para probar la lectura registrada con servicios fiables.

### Coordinar respuestas entre dispositivos

Usa una instancia de `createReplySession(onActive)` de `@agent-inside/core/context` por cada transcripción abierta. Llama a `run({ question, id }, { acquire, answer, release })` en esa sesión con el identificador de la pregunta y uno nuevo para la respuesta. El host debe reservar el par de forma atómica y guardar la respuesta asociada al mismo par. Devuelve false desde `answer` solo si consta que hubo una cancelación. Conserva las escrituras de resultado incierto en la bandeja de salida y concílialas por identificador. Llama a `close()` al cambiar de ámbito. El host sigue gestionando el cifrado, la caducidad y el bloqueo entre dispositivos.

## Registros de uso por intento

Lee `result.usage.entries` en el servidor. Cada registro inmutable tiene un `runId` lógico y un `id` único. Elimina entregas duplicadas por ID de registro. Una recuperación puede compartir el ID de ejecución y añadir trabajo nuevo. Repetir un comprobante no añade trabajo.

- Los registros del modelo usan la etapa como métrica, por ejemplo, `model.generate`. La unidad es `token`. Con `status: 'unknown'`, la cantidad representa un límite inferior conocido o es nula si no se notificó ningún recuento. Comprueba el estado antes de sumar las cantidades. El desglose detallado de tokens se conserva en `usage.calls`.
- El `tool.dispatch` representa un intento de invocar al controlador de herramientas, incluyendo las solicitudes que requieren una pausa para ser aprobadas. Reproducir una lectura almacenada en caché no genera ningún proceso de despacho. El número de despachos no es suficiente para determinar si se ha realizado una acción exitosa o no.
- Un modelo de costo, cuando está disponible, incluye una cantidad en dólares de EE. UU. y su propio estado. Si el costo no está indicado, significa que no tiene precio. Una cantidad explícita de `"0"` significa cero.

La reserva se realiza directamente desde el registro contable. La disponibilidad del observador y el consumo de datos no afectan los costos. Las respuestas del público HTTP omiten dichos registros.

## Combinar límites

Al implementar el almacenamiento, verifique qué contrato de actualización utiliza su presupuesto.

| Opción | Lo que debe persistir en la transacción es… | ¿Qué novedades se han recibido? |
| --- | --- | --- |
| `budget.store` | La cuenta modificada por `change(account)`. Inicializa una fila ausente con `{ tokens: 0, usd: '0', unpriced: 0, holds: {} }`. | El valor devuelto por `change` |
| `createBudget({ store, limits })` | El valor opaco `snapshot` devuelto por `change(previousSnapshot)`. Se debe pasar `undefined` en caso de que haya una fila faltante. | Se devolvió el valor `result`. |

Se deben serializar las actualizaciones por cada clave. Se debe realizar el commit antes de devolver el resultado, y se debe mantener el estado anterior en caso de fallo.

Se debe utilizar un solo presupuesto para cada cuenta de confianza. La política siguiente reserva ambos recursos antes de realizar la inferencia.

```ts
import { createBudget } from '@agent-inside/core';

const budget = createBudget({
  scope: 'team-42',
  limits: [
    { metric: 'tokens', period: 'month', limit: 500000, reserve: 10000 },
    { metric: 'tool.dispatch', tool: 'reserve', period: 'day', limit: 20, reserve: 1 },
  ],
});
```

Pasa `budget` por ejecución. Cada límite debe dejar margen para la reserva aunque al final no se usen herramientas. Cada invocación cuenta como intento, incluida una solicitud de confirmación. Aprobarla después cobra atómicamente otra invocación sin reservar consumo del modelo. Rechazarla no cuesta ninguna invocación.

Los períodos se miden en UTC o en `lifetime`. Los límites de costo se miden en USD. Las reservas de tamaño se basan en el tamaño máximo esperado para la operación. Los proveedores pueden informar datos superiores a los estimados después de que comience la operación. Los bloques de consumo desconocidos afectan las reservas posteriores para esa métrica y período. Por defecto, una orden de retención expira después de 15 minutos. Las liquidaciones tardías se aplican al período original. La liberación manual solo se realiza cuando no se ha in

El almacén predeterminado reside en un único proceso. Para compartir cuotas, proporciona un `BudgetPolicyStore` que serialice las actualizaciones por ámbito y guarde de forma atómica la instantánea opaca devuelta. Mantén estable el ámbito de la cuenta entre solicitudes. Las reservas personalizadas son incompatibles con los puntos de control de ejecución.

Cuando se combinan las interrupciones con un adaptador de reservas, es necesario transmitir el presupuesto completo y otorgar los permisos correspondientes. El presupuesto debe incluir `approval.scope` y un valor atómico `approval.admit(name)`. Los permisos deben incluir `admitTool(name)`, a fin de imponer límites a la ejecución de las operaciones. La política integrada proporciona los tres elementos necesarios. Una aprobación pendiente no puede pasar a otro ámbito de presupuesto
