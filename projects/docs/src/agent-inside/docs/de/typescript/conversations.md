---
title: "Gespräche"
sourceRevision: ede6a13742be877dbc07755befc5666e8dd1647e22d347124bedb609bba4c19b
---

Die Rückfrage „Und für sechs?“ bezieht sich auf [die erste Verfügbarkeitsprüfung](README.md#ask-about-a-table). Halten Sie beide Gesprächsrunden zusammen, auch wenn sie in separaten HTTP-Anfragen eintreffen.

### Einen Thread fortsetzen

Verwenden Sie einen Handle in einer CLI oder behalten Sie nur die ID in einer Serversitzung. Beide Routen verwenden die gleiche Ausführungswarteschlange und Geschichte. Ein eigenständiges `agent.run(message)` erstellt einen neuen Thread und gibt seine ID zurück.

```js
const thread = agent.startThread();
const first = await thread.run('A table for four tonight?');
if (first.finishReason === 'completed') {
  const resumed = agent.resumeThread(first.threadId);
  await resumed.run('For six?');
  await agent.run('And for five?', { threadId: first.threadId });
}
```

Geben Sie beim Konfigurieren von `storage.conversations` einen authentifizierten Principal oder einen vertrauenswürdigen Scope an. Auf einem gemeinsamen Server übergeben Sie `{ scope: [tenantId, userId] }` an beide Handle Factorys oder direkt an `agent.run`. Halten Sie Griffe privat. Binden Sie die aktuellen `context`, `allowedTools`, `budget` und `signal` bei jedem Lauf. Eine unbekannte ID oder ein nicht übereinstimmender Umfang gibt `thread_not_found` vor der Inferenz zurück. [HTTP Beispiel](http.md#share-one-agent)

### Ein Gespräch speichern

Standardmäßig behält der agent die 100 zuletzt gespeicherten chats im speicher. Um die Kapazität zu ändern, importieren Sie `memoryThreadStore` aus dem Root-Paket und legen Sie `storage: { conversations: memoryThreadStore(500) }` fest. Dies begrenzt die chat-anzahl, nicht bytes oder abrechnungskonten. Ein Neustart löscht die lokale Geschichte. Eine geräumte ID gibt `thread_not_found` vor der Inferenz zurück.

Für Persistenz setzen `storage.conversations` zu einem `ThreadStore` mit `load(key)` und `save(key, snapshot)`. Behandeln Sie den Schlüssel als undurchsichtig und beharren Sie auf der undurchsichtigen Zeichenfolge, einschließlich der Kontrollpunkte. Läufe, die ein Speicherobjekt und einen Schlüssel teilen, serialisieren sich in einem Isolat. Implementieren Sie `ThreadStore.withLock` für alle Worker, die sich den gleichen Backing Store teilen. Zum Beispiel kann ein Speicher, der von einem Dienst mit einem Schlüssel-Exklusivschloss unterstützt wird, an ihn delegieren.

```ts
const conversations: ThreadStore = {
  load: (key) => db.load(key),
  save: (key, snapshot) => db.save(key, snapshot),
  withLock: (key, work) => locks.exclusive(key, work),
};
```

Überprüfen Sie ein benutzerdefiniertes `ThreadStore` oder `BudgetStore` mit den Konformitätshelfern von `@agent-inside/core/testing`:

```ts
import { testThreadStore, testBudgetStore } from '@agent-inside/core/testing';

await testThreadStore(() => createMyThreadStore(), { requireLock: true });
await testBudgetStore(() => createMyBudgetStore());
```

Verwenden Sie einen isolierten Testspeicher. Diese Schecks schreiben synthetische Aufzeichnungen und üben eine Store-Instanz aus. Testen Sie die Koordination zwischen den Workern separat. Siehe [Aufbewahrungsrezepte](store-recipes.md) für ein lauffähiges SQLite-Beispiel und PostgreSQL, Cloudflare D1 und Redis Persistenzoptionen.

Die optionale Sperre umfasst das Laden, Inferenz, Tool-Aufrufe und Speichern. Verwenden Sie den gesamten undurchsichtigen Schlüssel. Halten Sie die Exklusivität, bis sich der Callback beruhigt hat, geben Sie das Ergebnis zurück und geben Sie es auch bei Ausfall frei. Renew leases durch lange kurven. Lassen Sie eine Datenbank den Callback nach einem Konflikt niemals wiederholen. Möglicherweise hat es bereits an einen anderen Dienst geschrieben. Ohne eine gemeinsame Sperre können verschiedene Worker die Updates des anderen überschreiben. Erzwingen Sie die Aufbewahrung im Laden.

Versuchen Sie einen lokalen Neustart. Speichern Sie dies als `resume.mjs` im Paketverzeichnis und führen Sie `node resume.mjs` nach dem [Offline-Einrichtung](../../README.md#try-it-offline) aus. Es erstellt ein privates temporäres Verzeichnis und entfernt es nach der Demo.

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

Erwarten Sie `completed true`. Der [Node File Store](../../examples/typescript/file-threads.mjs) verwendet Atomdateiersatz mit einem Schreiber und einem versionierten Snapshot-String. Es speichert Klartext. Für die Produktion, Kontrolle der Aufbewahrung, Schutz gespeicherter Daten und Koordination von Autoren über Prozesse hinweg. [Nutzung](usage.md) separat bestehen.

### Aktionen und vorhandene Tools

[SDK-Handler migrieren](tool-migration.md) zum Core-Builder. Verwenden Sie ein [Dauerhaftes Gespräch](confirmation.md) für die menschliche Zustimmung. Eine Genehmigung gilt nur für die angezeigte Version des Vorgangs.

Angenommen, das Restaurant lässt auch das Personal Flaschen reservieren. Beginnen Sie mit Ihrem vorhandenen `model`, einem `stock`-Lesevorgang und dem Inventardienst für den angemeldeten Benutzer. Importieren Sie `createAgent`, `tool` und `ToolKind` aus `@agent-inside/core` und `z` aus `zod`. Füge `reserve` neben `stock` hinzu. Der Schlüssel gibt den Tool-Namen an. `ToolKind.Read`, `ToolKind.Proposal` und `ToolKind.Action` sind die gleichen Werte wie `'read'`, `'proposal'` und `'action'`. Verwenden Sie `ToolKind.Proposal` ohne Ausführungshandler, um einen Entwurf vorzubereiten. Chat gibt `Proposal prepared. No action taken.` für schreibt, überprüfen Sie eine authentifizierte Bestätigung gegen die genauen Argumente. Der Host besitzt Autorisierung, Quittungsablauf und Idempotenz.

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

Eine Aktion beendet den Turn. Nach dem Erfolg von `execute` gibt die Laufzeit `Action completed.` oder den String von `reply(result)` zurück. Wählen Sie nur öffentliche Daten für diesen Text aus. Kein Modellaufruf folgt der Aktion.

Das obige Beispiel gibt `Confirmation required. No action taken.` zurück, bis Sie [Interrupts mit einem Sperrspeicher ermöglichen](confirmation.md) haben. Bei der Genehmigung überprüft die Laufzeit die Vorschau erneut, bevor sie den Schreibvorgang ausführt. Verwenden Sie [Strukturierte Terminalwerkzeuge](structured.md) für typisierte Anwendung Antworten.

Definieren Sie Anwendungstools mit `tool` aus `@agent-inside/core`. Der Adapter lehnt lokale SDK-Handler und Provider-Tools ab, die eine SDK-Genehmigung erfordern.

Geben Sie einen separaten Wert für jedes gleichzeitige Lesen zurück. Wenn ein async-Handler einen veränderlichen Puffer wiederverwendet, kopieren Sie dessen Inhalt, bevor Sie ihn auflösen. Ein anderer Handler kann den Puffer überschreiben, bevor die Laufzeit das Ergebnis erhält. Bei parallelen Modelllesungen lehnt Core die Wiederverwendung des gleichen Top-Level-Ergebnisobjekts ab, wenn beides asynchron ist. Diese Überprüfung kann nicht gemeinsame geschachtelte Puffer erkennen. Kopieren Sie diese auch, zum Beispiel mit `return structuredClone(buffer)`, bevor Sie auflösen.

Bringen Sie JSON von Reads zurück. Daten werden zu UTC ISO-Strings in Modell-Feedback und gespeicherter Geschichte. Projizieren Sie Objekte mit benutzerdefinierten `toJSON`-Methoden selbst in öffentliche Felder. Ein öffentlich gelesener Wrapper auf dem AI SDK-Adapter kann `undefined` von `retain` zurückgeben, um den Aufruf und sein Ergebnis aus der zukünftigen Geschichte wegzulassen. Dies setzt das Ergebnis immer noch dem aktuellen Modell aus und behält alle separaten Host-Referenzen.

### Gesprächsergebnisse

`run` löst sich zu einem `RunResult` auf. Sowohl der Agent als auch der Thread zeigen auch `runStreamed` für Fortschrittsereignisse. Das letzte Ereignis und das Ergebnis versprechen die gleiche Wende. Diese Ereignisse beschreiben die Ausführung, nicht Token Deltas.

```js
const { events, result } = thread.runStreamed('Check again');
for await (const event of events) console.log(event.type);
const turn = await result;
if (turn.finishReason === 'completed') console.log(turn.text);
else console.error(turn.errorCode, turn.text);
```

`text` ist die Antwort oder eine englische Fehlermeldung. Nur eine abgeschlossene Runde bringt die Geschichte voran. Überprüfen Sie `finishReason`, bevor Sie die Antwort anzeigen. Ungültige Konfiguration kann werfen. Überprüfen Sie `usage.totalTokens`, `usage.cost` und `usage.calls` für diesen Lauf, `budget` für den Kontostand und `trace` für Modellauswahl, Bewertungen und Tool-Aufrufe. Verwenden Sie `toResponse()` für Client JSON. Siehe [Strukturierte Antworten](screen.md#structured-replies-in-the-restaurant-app) für typisierte Terminal-Tools und Bildschirm-Streaming.
