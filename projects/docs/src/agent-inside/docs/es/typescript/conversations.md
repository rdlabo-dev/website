---
title: "Conversaciones"
sourceRevision: ede6a13742be877dbc07755befc5666e8dd1647e22d347124bedb609bba4c19b
---

«¿Y para seis?» cobra sentido tras la [primera consulta de disponibilidad](README.md#ask-about-a-table). Mantén esos turnos juntos aunque lleguen en solicitudes HTTP distintas.

### Continuar un hilo

Se puede utilizar un manejo de datos en el CLI, o se puede conservar únicamente la identificación del proceso en una sesión del servidor. Ambas opciones utilizan la misma cola de ejecución y el mismo historial de datos. Un `agent.run(message)` independiente crea un nuevo hilo y devuelve su identificación.

```js
const thread = agent.startThread();
const first = await thread.run('A table for four tonight?');
if (first.finishReason === 'completed') {
  const resumed = agent.resumeThread(first.threadId);
  await resumed.run('For six?');
  await agent.run('And for five?', { threadId: first.threadId });
}
```

Al configurar `storage.conversations`, proporciona una identidad autenticada o un ámbito de confianza. En un servidor compartido, pasa `{ scope: [tenantId, userId] }` a ambas fábricas de identificadores de control o directamente a `agent.run`. Mantén esos identificadores privados. Vincula los valores actuales de `context`, `allowedTools`, `budget` y `signal` en cada ejecución. Si el identificador es desconocido o el ámbito no coincide, se devuelve `thread_not_found` antes de la inferencia. [ejemplo de HTTP](http.md#share-one-agent)

### Guardar una conversación

Por defecto, el agente conserva en la memoria los 100 chats que se han guardado recientemente. Para cambiar esta capacidad, es necesario importar `memoryThreadStore` desde el paquete raíz y establecer el valor de `storage: { conversations: memoryThreadStore(500) }`. Esto limita el número de chats guardados, pero no afecta los bytes o las cuentas de facturación. Una reiniciación limpia elimina toda la historia local. Una ID eliminada devuelve el valor `thread_not_found` antes de que se realice la inferencia.

Para la persistencia, establece `storage.conversations` como `ThreadStore`, utilizando `load(key)` y `save(key, snapshot)`. Trate la clave como algo “opaco” y persista con la cadena de texto “opaca”, incluyendo los puntos de control. Se trata de objetos que comparten un mismo almacén, y las claves se serializan en un único entorno de ejecución. En todos los trabajadores, implemente `ThreadStore.withLock` en cada instancia que comparta el mismo almacén de respaldo. Por ejemplo, un almacén respaldado por un servicio con bloqueo exclusivo por clave puede delegar esa tarea a ese servicio.

```ts
const conversations: ThreadStore = {
  load: (key) => db.load(key),
  save: (key, snapshot) => db.save(key, snapshot),
  withLock: (key, work) => locks.exclusive(key, work),
};
```

Verifique el valor personalizado de `ThreadStore` o `BudgetStore` con la ayuda de los herramientas de conformidad proporcionadas por `@agent-inside/core/testing`.

```ts
import { testThreadStore, testBudgetStore } from '@agent-inside/core/testing';

await testThreadStore(() => createMyThreadStore(), { requireLock: true });
await testBudgetStore(() => createMyBudgetStore());
```

Usa un almacén de pruebas aislado. Estas comprobaciones escriben registros sintéticos y prueban una única instancia del almacén. Prueba por separado la coordinación entre procesos de trabajo. Consulta [Guarde las recetas.](store-recipes.md) para ver un ejemplo ejecutable de SQLite y las opciones de persistencia con PostgreSQL, Cloudflare D1 y Redis.

La cerradura opcional cubre las operaciones de carga, inferencia, llamadas a herramientas y almacenamiento de datos. Se debe utilizar la llave opaca en todo momento. Se debe mantener la exclusividad de la llave hasta que se resuelva el llamado a la función de callback. Se debe devolver el resultado obtenido, y se debe liberar la llave incluso en caso de fallo. Se deben renovar los contratos de uso a través de múltiples intentos. Nunca se debe permitir que una base de datos intente llamar a la función de callback después de un conflicto. Es posible que ya haya datos escritos en otra

Prueba un reinicio en local. Guarda este ejemplo como `resume.mjs` en el directorio del paquete y ejecuta `node resume.mjs` después de [configuración sin conexión](../../README.md#try-it-offline). El ejemplo crea un directorio temporal privado y lo elimina al terminar.

```js
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { fileThreads } from './examples/typescript/file-threads.mjs';
import { tools } from './examples/typescript/support/inventory.mjs';
import { localProvider as provider } from './examples/typescript/support/local-provider.mjs';

const dir = await mkdtemp(join(tmpdir(), 'stock-'));
async function connect() {
  return createAgent({ model: aiSdk(provider), tools, storage: { conversations: await fileThreads(dir) } });
}
try {
  const first = await (await connect()).run('red', { scope: ['local'] });
  const restarted = await connect();
  const next = await restarted.run('blue', { scope: ['local'], threadId: first.threadId });
  console.log(next.finishReason, next.threadId === first.threadId);
} finally {
  await rm(dir, { recursive: true, force: true });
}
```

El resultado esperado es `completed true`. El ejemplo [Almacén de archivos de nodos](../../examples/typescript/file-threads.mjs) usa la sustitución atómica de archivos con un solo escritor y una cadena de instantánea versionada. Guarda los datos en texto plano. En producción, controla la retención, protege los datos almacenados y coordina las escrituras entre procesos. Guarda [uso](usage.md) por separado.

### Acciones y herramientas existentes

[Migrar los controladores de SDK](tool-migration.md) hacia el constructor Core. Utilice un [Conversaciones duraderas](confirmation.md) para obtener la aprobación humana. La aprobación aplica únicamente a la versión que se muestra en la pantalla.

Supón que el restaurante también permite al personal reservar botellas. Parte de tu `model` actual, una lectura `stock` y el servicio de inventario del usuario autenticado. Importa `createAgent`, `tool` y `ToolKind` desde `@agent-inside/core`, y `z` desde `zod`. Añade `reserve` junto a `stock`. La clave determina el nombre de la herramienta. Los valores de `ToolKind.Read`, `ToolKind.Proposal` y `ToolKind.Action` son los mismos que los de `'read'`, `'proposal'` y `'action'`, respectivamente. Usa `ToolKind.Proposal` sin un manejador de ejecución para preparar un borrador. El chat devuelve `Proposal prepared. No action taken.` Para las escrituras, verifica que la confirmación autenticada corresponda a los argumentos exactos. El host gestiona la autorización, la caducidad de los comprobantes y la idempotencia.

```js
const reserve = tool({
  kind: ToolKind.Action,
  description: 'Reserve bottles',
  inputSchema: z.strictObject({ sku: z.string(), quantity: z.number().int().positive() }),
  outputSchema: z.object({ quantity: z.int().nonnegative() }),
  approval: 'required',
  async preview({ sku, quantity }) {
    const stock = await inventory.find(user, sku);
    if (!stock || quantity > stock.available) throw new Error('Insufficient stock');
    return {
      revision: stock.version,
      summary: `Reserve ${quantity} bottles of ${sku}?`,
      changes: { available: { before: stock.available, after: stock.available - quantity } },
    };
  },
  execute: (args, { idempotencyKey, expectedVersion }) =>
    inventory.reserveOnce(user, args, { idempotencyKey, expectedVersion }),
  toModelOutput: result => ({ quantity: result.quantity }),
  reply: result => `Reserved. ${result.quantity} bottles remain.`,
});
const agent = createAgent({ model, tools: { stock, reserve } });
```

Una acción termina en el final de la turnada. Después de que `execute` tenga éxito, el tiempo de ejecución devuelve `Action completed.` o la cadena de texto proporcionada por `reply(result)`. Se deben seleccionar solo los datos públicos para este texto. No se realiza ninguna llamada al modelo después de la acción.

El ejemplo anterior devuelve `Confirmation required. No action taken.` hasta que [Habilitar las interrupciones mediante un almacenamiento de bloqueo.](confirmation.md). Tras la aprobación, el entorno de ejecución vuelve a comprobar la vista previa antes de escribir. Usa [Herramientas terminal estructuradas](structured.md) para las respuestas tipadas de la aplicación.

Defina las herramientas de aplicación con `tool`, desde `@agent-inside/core`. El adaptador rechaza los controladores locales SDK y las herramientas del proveedor que requieren la aprobación de SDK.

Devuelve un valor independiente para cada lectura simultánea. Si un manejador asíncrono reutiliza un búfer mutable, copia el contenido antes de resolver la promesa. Otro manejador podría sobrescribirlo antes de que el entorno de ejecución reciba el resultado. En las lecturas paralelas del modelo, Core rechaza la reutilización del mismo objeto de resultado de primer nivel si alguna de las dos lecturas es asíncrona. Esta comprobación no detecta búferes compartidos anidados. Cópialos también, por ejemplo, con `return structuredClone(buffer)` antes de resolver la promesa.

Se devuelve el valor simple JSON desde la lectura. Las fechas se convierten en cadenas de texto ISO UTC en la retroalimentación del modelo, y el historial se guarda de forma automática. Los objetos del proyecto que utilizan métodos personalizados `toJSON` pueden ser asignados a campos públicos. Un wrapper de lectura público en el adaptador AI SDK puede devolver el valor `undefined` desde `retain`, evitando así que el llamado y su resultado se guarden en el historial futuro. Esto, sin embargo, sigue exponiendo el resultado al modelo actual, y mantiene cualquier referencia a los hostes separados.

### Resultados de la conversación

`run` se resuelve en `RunResult`. Tanto el agente como el hilo también exponen `runStreamed` para los eventos de progreso. El evento final y el resultado comparten el mismo turno. Estos eventos describen la ejecución, no los delta de tokens.

```js
const { events, result } = thread.runStreamed('Check again');
for await (const event of events) console.log(event.type);
const turn = await result;
if (turn.finishReason === 'completed') console.log(turn.text);
else console.error(turn.errorCode, turn.text);
```

`text` contiene la respuesta o un mensaje de error en inglés. El historial solo avanza si el turno se completa. Comprueba `finishReason` antes de mostrar la respuesta. Una configuración no válida puede lanzar una excepción. Consulta `usage.totalTokens`, `usage.cost` y `usage.calls` para esta ejecución, `budget` para el saldo de la cuenta y `trace` para las decisiones sobre modelos, las revisiones y las llamadas a herramientas. Usa `toResponse()` para JSON en el cliente. Consulta [Respuestas estructuradas](screen.md#structured-replies-in-the-restaurant-app) para las herramientas terminales tipadas y la transmisión a la pantalla.
