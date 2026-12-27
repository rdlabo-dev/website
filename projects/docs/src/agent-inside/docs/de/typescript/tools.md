---
title: "Tools (TypeScript)"
sourceRevision: d1541c4dfd61cc8d988aac79928b239065b7cdd8ac29dc40ef607b7e13d381ea
---

Ein Tool ist eine App-Funktion mit Beschreibung sowie Ein- und Ausgabeschemas. Betrachten wir `tables` zur Tischabfrage.

```ts id=tools-define-tables
import { memoryStorage, tool } from '@agent-inside/core'
import { z } from 'zod'

const storage = memoryStorage()

const tables = tool({
  description: 'Check table availability tonight',
  enabled: true,
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
```

<!-- text=tools-overview -->
Dieser Leitfaden erklärt die an `tool()` übergebenen Eigenschaften und wie Sie das erstellte Tool erweitern und testen.

## Aufbau eines Tools

<!-- text=tools-schema -->
TypeScript leitet die Argument- und Rückgabetypen von `tables` aus den an `tool()` übergebenen Schemas ab. Hier hat `guests` den Typ `number` und die Funktion liefert ein `Promise<string[]>`.

<!-- text=tools-definition -->
| Eigenschaft | Zweck | Beispiel in `tables` |
| --- | --- | --- |
| `description` | Chatmodellen und MCP-Clients die Aufgabe des Tools erklären | „Tischverfügbarkeit für heute Abend prüfen“ |
| `enabled` | Verfügbarkeit per booleschem Wert oder Funktion festlegen | `true` erlaubt allen die Verfügbarkeitsabfrage |
| `inputSchema` | Argumente vor Ausführung prüfen | Für `guests` eine positive Ganzzahl verlangen |
| `outputSchema` | Rückgabewert prüfen | Array von Uhrzeiten als Zeichenketten erwarten. Ein leeres Array `[]` ist gültig, wenn kein Tisch frei ist |
| `execute` | Vorgang mit geprüften Argumenten ausführen | Für vier Gäste `19:00` und `20:00`, für sechs nur `20:00` zurückgeben |

## Tool erweitern

### 1. Vorhandene Funktion nutzen

Angenommen, Ihre Buchungssuche nutzt bereits `findTables`. Kopieren Sie die Regeln ins Tool, müssen Sie Änderungen an Öffnungszeiten oder maximaler Gästezahl an zwei Stellen vornehmen.

```ts id=tools-find-tables
function findTables(guests: number) {
  if (guests > 6) {
    return []
  }
  return guests <= 4 ? ['19:00', '20:00'] : ['20:00']
}
```

Ersetzen Sie die Verfügbarkeitslogik in `tables` durch einen Aufruf von `findTables`.

```diff id=tools-reuse-function
- execute: ({ guests }) => guests > 6 ? [] : guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
+ execute: ({ guests }) => findTables(guests),
```

### 2. App-Daten über `context` übergeben

„Haben Sie heute Abend Platz für vier?“ nennt die Gästezahl. Ihre App entscheidet, ob der Nutzer die Verfügbarkeit prüfen darf. Übergeben Sie die Zahl an `tables` und die authentifizierten Nutzerdaten separat über `context`.

Definieren Sie einen Typ `Context` für ID und Rechte des angemeldeten Nutzers. Annotieren Sie `context` ausdrücklich, damit die Typprüfung fehlende Nutzer-IDs und falsch geschriebene Berechtigungen erkennt.

```ts id=tools-context
type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = {
  userId: 'U1',
  permission: 'readonly',
}
```

### 3. Zugriff mit `enabled` steuern

Steht `enabled` auf `true`, dürfen selbst Nutzer mit der Berechtigung `none` die Verfügbarkeit prüfen. Übergeben Sie eine Funktion, die das Leserecht jedes Nutzers prüft.

Das SDK übergibt den `context` Ihrer App an die als `enabled` angegebene Funktion.

```diff id=tools-restrict-access
  const tables = tool({
    description: 'Check table availability tonight',
-   enabled: true,
+   enabled: (context: Context) =>
+     context.permission === 'readonly' || context.permission === 'readwrite',
    inputSchema: z.object({ guests: z.int().positive() }),
    outputSchema: z.array(z.string()),
    execute: ({ guests }) => findTables(guests),
  })
```

U1 hat das Recht `readonly`, daher liefert die Prüfung `true`. Das Tool ruft `findTables` auf und liefert die freien Zeiten für vier Gäste.

```ts id=tools-call-with-context
const times = await tables({ guests: 4 }, { context, storage })
console.log(times) // ['19:00', '20:00']
```

Beim Recht `none` liefert die Prüfung `false`. Ein direkter Aufruf von `tables` löst `Error: Access denied` vor Ausführung von `findTables` aus. Ein leeres Ergebnis `[]` bedeutet, dass die Abfrage erfolgreich war, aber kein Tisch frei ist.

## Nur öffentliche Felder zurückgeben

Angenommen, Ihre App benötigt eine Lieferanten-ID. Wer den Preis eines Weins abfragt, braucht dagegen nur dessen Namen und Preis. Behalten Sie den vollständigen Datensatz in der App. Wählen Sie die erlaubten Felder bereits beim Lesen aus, bevor das Ergebnis den Chat oder MCP erreicht. Ein Validator kann zusätzliche Felder akzeptieren und unverändert belassen.

```ts id=tools-public-fields
function findWine(id: number) {
  return { id, name: 'Riesling', price: 3200, supplierId: 'internal' }
}

const wine = tool({
  description: 'Look up a wine and its public price in JPY',
  enabled: true,
  inputSchema: z.object({ id: z.int() }),
  outputSchema: z.object({ name: z.string(), price: z.int() }),
  execute: ({ id }) => {
    const { name, price } = findWine(id)
    return { name, price }
  },
})

console.log(await wine({ id: 1 })) // { name: 'Riesling', price: 3200 }
```

Auch ein direkter Aufruf des Tools gibt nur diese Felder zurück. Rufen Sie die ursprüngliche Funktion in dem Teil der App auf, der den vollständigen Datensatz benötigt und darauf zugreifen darf. Lassen Sie vertrauliche Namen, Beispiele und Standardwerte im öffentlichen Schema und in der Beschreibung weg. MCP-Clients können strukturierte Ergebnisse auch dann lesen, wenn Sie den angezeigten Text anpassen.

## Tool testen

### 1. Ohne Modell testen

Testen Sie per Direktaufruf von `tables` jede Gästezahl ohne Modell oder API-Schlüssel.

```ts id=tools-test-availability
import assert from 'node:assert/strict'

assert.deepEqual(await tables({ guests: 4 }, { context, storage }), ['19:00', '20:00'])
assert.deepEqual(await tables({ guests: 6 }, { context, storage }), ['20:00'])
assert.deepEqual(await tables({ guests: 7 }, { context, storage }), [])
await assert.rejects(tables({ guests: 0 }, { context, storage }))
```

Für sieben Gäste ist das Ergebnis leer, weil kein Tisch groß genug ist. Null ist ungültig, daher erwartet der Test eine Ausnahme.

### 2. Zugriffssteuerung testen

Der vorige Test nutzte das Recht `readonly`. Testen Sie dieselbe Anfrage für vier mit vollem Zugriff (`readwrite`) und ohne Zugriff (`none`).

```ts id=tools-test-permissions
const editor: Context = { ...context, permission: 'readwrite' }
const denied: Context = { ...context, permission: 'none' }

assert.deepEqual(await tables({ guests: 4 }, { context: editor, storage }), ['19:00', '20:00'])
await assert.rejects(tables({ guests: 4 }, { context: denied, storage }), {
  name: 'Error',
  message: 'Access denied',
})
```

## Mehrere Tools verwenden

Lassen Sie Nutzer neben der Verfügbarkeit auch eigene Buchungen abfragen. Das Buchungstool `getBooking` nutzt denselben Typ `Context` wie `tables`.

<!-- text=tools-ownership -->
Prüfen Sie das Leserecht in `enabled` und den Buchungsinhaber in `execute`. Geben Sie dem zweiten Parameter den Typ `ToolContext<Context>`, um auf die von der App über `context.userId` gelieferte Nutzer-ID zuzugreifen.

```ts id=tools-get-booking
import type { ToolContext } from '@agent-inside/core'

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

Fassen Sie beide Funktionen in `tools` zusammen. Chat und MCP bieten sie unter den Namen `tables` und `getBooking` an.

```ts id=tools-collect-tools
const tools = { tables, getBooking }
```

<!-- text=tools-register -->
Übergeben Sie `tools` an `createAgent()` oder `createMcpServer()`, um beide Tools zu registrieren.

```ts id=tools-register-tools
const agent = createAgent({ model: openai('gpt-4.1'), tools })
const server = createMcpServer({ name: 'restaurant', version: '1', tools })
```

Da beide Tools denselben Typ `Context` nutzen, genügen die authentifizierten Nutzerdaten einmal pro Anfrage.

<!-- text=tools-context -->
- Übergeben Sie im Chat `{ context, storage }` als zweites Argument an `agent.run()`.
- Übergeben Sie bei MCP `{ context }` als zweites Argument an `server.handle()`.

Mit dem Recht `readonly` sieht U1 sowohl `tables` als auch `getBooking` in der MCP-Antwort `tools/list`. Bei `none` erscheint keines der Tools in der Liste und das Chatmodell erhält keines von beiden.

Um den gesamten Chat- und Freigabeprozess zu prüfen, [testen Sie Ihren Agenten offline](../testing.md).

## Zusammenfassung

Sie haben `findTables` wiederverwendet, Ein- und Ausgaben validiert und Nutzerrechte geprüft. Alle drei Verhaltensweisen haben Sie ohne Modell oder API-Schlüssel getestet.

Jedes weitere Tool kann eigenes Verhalten und Zugriffsregeln festlegen. Dieselbe Implementierung und dieselben Tests decken direkte Aufrufe, Chat und MCP ab.
