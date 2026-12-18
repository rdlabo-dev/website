---
title: "Uso y coste"
sourceRevision: 0c211886a6bc934b3acfae84e71aeb9695133cb73bd81278181b9c861a9c6151
---

¿Cuántos tokens consume una respuesta? Una consulta de disponibilidad puede requerir varias llamadas al modelo. Fija un presupuesto para todo el turno e incluye tanto la revisión como la generación. Para medir el coste adicional de la misma tarea, [compara las llamadas al modelo y la latencia con AI SDK](../../eval/README.md#compare-with-ai-sdk).

Configura el presupuesto en `createAgent` o dentro de `replies` para un plan de respuesta personalizado. Ambos aceptan `budget: { limitTokens: 500_000, usedTokens: 120_000 }`. Cada turno reserva hasta 12 000 tokens o el saldo restante, si es menor. Para cambiar ese tope, establece `maxTurnTokens` dentro del presupuesto. Cada llamada nueva comprueba la asignación. Una llamada en curso puede superarla. Se cobran todos los tokens notificados. Si se agota la cuota, se devuelve un error HTTP 429 antes de la inferencia. Si un turno estructurado alcanza el tope antes del paso siguiente, el manejador predeterminado devuelve 429 o envía un evento de error si el flujo ya está abierto. En este caso, un manejador personalizado de `exhausted(reason)` recibe `'budget'`.

`limitTokens` no tiene ningún reajuste de calendario. El contador predeterminado se mantiene en una asistente y abarca todos sus hilos de trabajo. La opción `usedTokens` permite que el contador comience a contar desde la cantidad ya gastada.

El almacén de cuentas en memoria predeterminado se mantiene durante todo el tiempo que dure el agente. Conserva una fila por cada cuenta y período de facturación, incluyendo los meses anteriores. La cancelación de una reserva no elimina el saldo acumulado. Para servicios de larga duración, se recomienda utilizar un almacén transaccional que tenga una política de retención que permita manejar los casos de liquidación de cuentas con retraso. Consulte [Ejemplo de servidor](http.md#share-one-agent) y `storage.usage` al iniciar la aplicación.

Regístrese una vez con su implementación de `BudgetStore`. El servidor determina el ID de la cuenta a partir de la sesión autenticada para cada solicitud.

```ts
const agent = createAgent({ model, tools, storage: { usage: transactionalStore } });
const turn = await agent.run(message, {
  scope: [tenantId, userId],
  budget: { accountId: tenantId, monthlyTokens: 500_000 },
});
```

En el caso de un [servidor compartido](http.md#share-one-agent), pasa el presupuesto en `agent.run(message, { scope, context, budget })` en lugar de fijarlo de antemano. Cada ámbito de propietario tiene un único saldo para todos sus hilos. Especifica `budget.accountId` explícitamente para imputar el consumo de varios usuarios a una organización. Las cuentas con nombre usan una clave distinta de las de los ámbitos de propietario, incluso si el identificador contiene una representación JSON de un ámbito. Para compartir el saldo entre agentes, usa el mismo identificador de cuenta y almacén al inicio o al ejecutar el agente. Las claves del almacén son opacas.

Solo la cuenta transaccional liquida el uso. La función opcional `modelHistory.record` registra las estadísticas del modelo. Si falla, el turno ya liquidado conserva la respuesta, la traza y los datos de uso. Notifica los fallos estadísticos dentro de esa función. Usa una clave de facturación única y estable y muestra los totales únicamente a usuarios autorizados. Configura `storage.usage` con un almacén transaccional compartido entre procesos. Se toma el mayor valor entre el uso almacenado y `usedTokens`. Iniciar un chat no reinicia el gasto.

Por ejemplo, después de una ronda en la que se utilizaron 300 tokens, a partir de un valor inicial de 120,000, los campos públicos son…

```json
{
  "usage": { "totalTokens": 300 },
  "budget": { "limitTokens": 500000, "usedTokens": 120300, "remainingTokens": 379700 }
}
```

`agent.run()`, `thread.run()` y el flujo de datos completado devuelven el mismo saldo, junto con información detallada sobre el uso real. El saldo restante es la cantidad máxima menos el uso realizado; este valor se mantiene en cero. Las reservas pendientes afectan únicamente la admisión de usuarios.

Al crear un agente estructurado por solicitud, proporciona en cada solicitud un valor actual de confianza para `usedTokens`, incluso si es cero, o usa un `store` transaccional compartido. Una instantánea por sí sola no permite coordinar solicitudes simultáneas ni guardar los cargos tras un error. Si intervienen varios procesos, usa el almacén con un `scope` autenticado. Se aplica el mayor de los dos consumos, el almacenado y el proporcionado. Cambia de ámbito para iniciar una cuota nueva. Limita la memoria a la conversación autorizada.

Para los meses del calendario UTC, `{ monthlyTokens: 500_000 }` mantiene el rollover automático. El saldo inicial solo aplica al mes inicial. Las dos opciones utilizan claves separadas en el almacenamiento. Utilice `monthlyBudget` para reservas de tamaño completo o cuando haya un límite en el dinero.

```js
import { monthlyBudget } from '@agent-inside/core';
import { modelHistory } from '@agent-inside/core/structured';

const budget = monthlyBudget({ scope: tenantId, monthlyTokens: 500_000, maxTurnTokens: 12_000 });
const history = modelHistory();
const agent = createAgent({ model, tools, budget, modelHistory: history });
```

Reutiliza estos objetos entre los turnos de un mismo ámbito. El almacén predeterminado reside en memoria. Para compartir cuotas, implementa `BudgetStore.update` de forma atómica. La contabilidad usa meses en UTC. El almacén del presupuesto guarda el importe liquidado de `usd` como una cadena decimal no negativa. Inicializa las cuentas vacías con `usd: "0"`. La admisión compara la suma exacta de los cargos liquidados y las reservas abiertas con el límite configurado. Para admitir solicitudes según el coste en dólares se necesitan tanto `monthlyUSD` como un valor positivo de `reserveUSD`. Los cargos reales pueden superar la reserva. El uso sin precio impide nuevas admisiones en dólares durante ese periodo.

## Reservas abandonadas

Por defecto, se incluyen asignaciones incorporadas y una capacidad de reserva de `monthlyBudget` durante 15 minutos. Se debe establecer `holdTtlMs` como un número entero positivo, mayor que el tiempo máximo esperado para completar la reserva. Cada reserva registra `createdAt` y `expiresAt` en milisegundos, además del valor en dólares. Se utilizan relojes sincronizados. La próxima reserva o snapshot del cuenta elimina las reservas que ya han expirado de forma permanente. No es necesario realizar ningún trabajo en segundo plano.

La caducidad libera capacidad, pero no cancela el trabajo. Una liquidación tardía sigue imputando el uso real a la cuenta y al periodo originales, aunque la capacidad se haya reutilizado. Las llamadas repetidas a `settle` de una misma concesión comparten una promesa. El trabajo tardío puede elevar el uso por encima del límite. Concilia los registros del proveedor si un proceso termina antes de informar del uso o si falla la liquidación. Los adaptadores de reservas externos gestionan su propia caducidad y deduplicación.

## Uso del modelo y decisiones del revisor

Pasar los datos de `modelHistory()` para recopilar información sobre los tokens generados, los costos y el número de revisiones, según la dificultad y el modelo utilizado. Persistir los datos en `history.snapshot()` y devolverlos a `modelHistory(snapshot)` para poder restaurarlos. El revisor decide si acepta o no el resultado de la generación. Se mide el éxito de la tarea de forma independiente. Estas estadísticas no cambian el modelo seleccionado, ni anulan los precios configurados.

Para el almacenamiento compartido, se debe pasar `storage: { conversations, usage }`, junto con un alcance de `ThreadStore` y un método atómico `BudgetStore`. Además, se debe proporcionar un presupuesto de `limitTokens`. Una reserva puede devolver `outcomes` (inicialmente `{}`) a `reservedTokens`. Luego, el almacén recibe un quinto argumento de liquidación, que solo incluye las estadísticas de esta ronda. Se debe utilizar `mergeOutcomes` una vez, dentro de la misma transacción, como parte del uso.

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

`usage.calls` enumera la etapa, el modelo, los tokens y los detalles de coste disponibles. Cada llamada da prioridad al coste notificado en USD, incluso si es cero. La vía AI SDK lee los metadatos de la pasarela y del proveedor y los datos de uso sin procesar. Workers AI también puede consultar un cargo mediante el identificador de registro de esa respuesta. Si no se conoce el importe, el entorno de ejecución lo estima a partir del catálogo de OpenRouter y, en su defecto, recurre a `rates`, un parámetro opcional indexado por identificador de modelo. Para usar exclusivamente tus propias estimaciones, desactiva los precios del catálogo. Especifica `input` y `output` en USD por millón de tokens. Incluye el identificador de modelo de Jev. Configura `cachedInput` para las lecturas de caché con descuento. Esta tarifa solo se aplica a los aciertos de caché válidos dentro del recuento de entrada notificado. Si alguna muestra carece de coste y de datos suficientes para calcularlo, el valor de `usage.cost` para todo el turno es `null`. Los costes conocidos de las muestras siguen visibles.

Cuando los precios están disponibles, el router compara los modelos que tienen una dificultad igual o superior a la seleccionada por Jev. El router avanza hacia la opción más favorable si ningún precio unitario aumenta y al menos uno disminuye. Un valor opcional de `successRate` por modelo (de 0 a 1; por defecto: 1) se utiliza para dividir los dos precios en esta comparación. Los resultados de la evaluación propia se utilizan para determinar el precio. Cero significa que no se han observado resultados positivos. Si los precios no están disponibles o existe una compensación entre los costos de entrada y salida, se mantiene la opción inicial. Las repeticiones de la prueba pueden seguir ocurriendo. Los costos reportados nunca

```js
const agent = createAgent({
  model,
  tools,
  budget: {
    maxTurnTokens: 8000,
    reserve: (tokens) => account.reserve(tokens),
  },
});
```

En una conversación gestionada, `reserve` devuelve `{ reply: Response }` para rechazar la solicitud o `{ settle: async usage => ... }` para admitirla. Si se rechaza, se omiten la inferencia y la actualización del historial. `turn.toResponse()` reenvía la respuesta que proporciona el host, así que asegúrate de que su contenido sea apto para los clientes. Si también se configura `limits.maxTokens`, se aplica el menor de los dos límites por turno. El entorno de ejecución liquida el uso observado una sola vez, incluso en caso de fallo o cancelación. Usa `contextBytes` para limitar el tamaño en bytes del historial de la conversación. Se rechazan los valores numéricos de `budget`.

En los agentes de texto, las excepciones de herramientas y los fallos de almacenamiento devuelven un [RunResult](api.md#completion-and-recovery) fallido. El resultado conserva el consumo observado y el saldo si la liquidación lo devolvió. Si la liquidación falla, el saldo queda indeterminado. Concilia los datos con la cuenta antes de reintentar. Si el transporte falla antes de notificar el consumo, pueden quedar cargos sin determinar. El host gestiona las reservas de cuota, la persistencia y la liquidación.

En los casos de turnos estructurados, `estimateStructuredTokens(firstQuery, { memory, maxOutputTokens, maxSteps })` estima un límite temporal para las solicitudes concurrentes. Se utiliza el límite de pasos configurado, y también se tiene en cuenta un resumen planificado. Se debe utilizar el valor reportado en `usage` en `settle` para calcular los costos reales. La estimación no impone un límite fijo en cuanto al número de tokens utilizados.

Para un almacén transaccional, elige la función auxiliar de reserva correspondiente al tipo de turno. El punto de entrada raíz requiere `reservedTokens({ store, scope, period, limitTokens, maxTurnTokens })`. El asistente gestionado reserva el máximo por turno. Con `reservedResponseTokens` de `/structured`, el valor predeterminado de `maxOutputTokens` es 2400, igual que el de `workersProvider`. El entorno de ejecución estima cada turno en función del texto de entrada, las herramientas y el límite de salida. Ambas API vinculan `store.reserve(scope, period, estimate, limit)` y `store.settle(scope, period, id, tokens)` a la misma reserva. El almacén devuelve el identificador reservado o un estado que indica que está ocupado o se ha alcanzado el límite. Para incluir el informe de tokens en la respuesta, devuelve `{ usedTokens }` desde `settle` con el total acumulado de la misma transacción. Devolver `void` mantiene el saldo privado. El host gestiona el calendario, la seguridad de las transacciones y la caducidad de las reservas abandonadas.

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

Para un agente de solicitudes, usa `const plan = await agent.plan(input)` con datos de prueba de confianza. Gestiona primero cualquier `Response` inmediato. Después, `await plan.read('inventory', { sku: 'red' })` ejecuta la lectura limitada al ámbito con sus controles y su formateador, sin llamar al modelo. La lectura puede acceder a servicios reales. Usa dependencias de prueba. Esta vía de inspección omite la admisión de HTTP, los límites de frecuencia y la facturación. Nunca la expongas como punto de conexión público para ejecutar operaciones.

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
| `storage.usage` | El registro se modificó en `change(account)`. Se debe inicializar una fila que falta, utilizando los valores `{ tokens: 0, usd: '0', unpriced: 0, holds: {} }`. | El valor devuelto por `change`. |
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

Se pasa de `budget` a `createAgent`. Cada límite debe tener suficiente espacio para la reserva, incluso cuando en realidad no se utilicen herramientas para llevar a cabo la reserva. Una solicitud de despacho cuenta como un intento, incluyendo la solicitud de confirmación. Aprobar esa solicitud implica un costo adicional, sin que se reserve el uso del modelo. Rechazar la solicitud no implica ningún costo adicional.

Los períodos se miden en UTC o en `lifetime`. Los límites de costo se miden en USD. Las reservas de tamaño se basan en el tamaño máximo esperado para la operación. Los proveedores pueden informar datos superiores a los estimados después de que comience la operación. Los bloques de consumo desconocidos afectan las reservas posteriores para esa métrica y período. Por defecto, una orden de retención expira después de 15 minutos. Las liquidaciones tardías se aplican al período original. La liberación manual solo se realiza cuando no se ha in

El almacén predeterminado reside en un único proceso. Para compartir cuotas, proporciona un `BudgetPolicyStore` que serialice las actualizaciones por ámbito y guarde de forma atómica la instantánea opaca devuelta. Mantén estable el ámbito de la cuenta entre solicitudes. Las reservas personalizadas son incompatibles con los puntos de control de ejecución.

Cuando se combinan las interrupciones con un adaptador de reservas, es necesario transmitir el presupuesto completo y otorgar los permisos correspondientes. El presupuesto debe incluir `approval.scope` y un valor atómico `approval.admit(name)`. Los permisos deben incluir `admitTool(name)`, a fin de imponer límites a la ejecución de las operaciones. La política integrada proporciona los tres elementos necesarios. Una aprobación pendiente no puede pasar a otro ámbito de presupuesto
