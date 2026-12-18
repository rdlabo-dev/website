---
title: "Ausführungsoptionen"
sourceRevision: 0486cc8f75bd70a0a9d2add5c9304489c26b2c23a17672568ec9539f9e1ba2c2
---

Ein Lookup von einem Buchungsbildschirm erfordert möglicherweise eine kürzere Frist als ein Hintergrundbericht. Legen Sie Standardwerte für den Agenten fest und straffen Sie sie für diesen Bildschirm. Siehe [Typgeprüftes Beispiel](invocation.mts) für die vollständige Einrichtung.

## Obergrenzen einmalig festlegen und pro Anfrage einschränken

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

`limits` gilt für einen Aufruf. Jedes Feld verwendet den enger konfigurierten Wert. `budget` besitzt ein kumulatives Konto, Reservierungen und Abrechnung. `signal` ermöglicht eine externe Stornierung. Kopieren Sie niemals nicht vertrauenswürdiges JSON in diese Optionen. Ableiten des Kontos und der Decken auf dem Server.

| Begrenzung | Was es zählt |
| --- | --- |
| `maxSteps` | Generierungsversuche einschließlich Entwürfe, Korrekturen und Transportversuche. |
| `maxTokens` | Zulassung über Klassifizierung, Erzeugung, Überprüfung und Verdichtung. Zero Disables Modell funktioniert. Die letzte Antwort während des Fluges kann den Schwellenwert überschreiten und wird vollständig in Rechnung gestellt. |
| `maxOutputTokens` | Pro-Generation Provider Cap, einschließlich summarischer Generierung. Kundenspezifische Direkttransporte müssen Unterstützung erklären und umsetzen. |
| `maxRetries` | Wiederherstellungsversuche über reproduzierbare Generationsfehler, Standard eins. Null verhindert Transportwiederherstellung. Review-Korrekturen zählen immer noch gegen Schritte. |
| `timeoutMs` | Die kooperative Frist beginnt vor dem Warten. Die erste Frist oder Aufrufer Stornierung gewinnt. |

Um Anbieter zu vergleichen, legen Sie dasselbe explizite `maxSteps` fest. Standardgenerierungszulagen variieren je nach Ausführungspfad. Ein Workflow, der zwei Quellen liest und dann eine Antwort schreibt, benötigt mindestens drei Generationsversuche, wenn jedes Lesen separat vorgeschlagen wird. Eine Korrektur kann einen weiteren Versuch verbrauchen. Parallele Lesevorgänge können gleichzeitig nach einzelnen Bewertungen ausgeführt werden. Diese Bewertungen laufen sequentiell und verbrauchen auch Token.

Steps, Output Caps und Timeouts sind positive sichere Ganzzahlen. Timeouts müssen einen signierten 32-Bit-Timer passen. Siehe [parallele Lesezugriffe](execution.md) für die positive ganze Zahl `maxParallelReads`. Andere Grenzwerte erlauben Null. Verwenden Sie `limits.maxSteps` und `limits.maxTokens` beim Start oder pro Anfrage. Falsche Grenzen werden vor der Inferenz abgelehnt. Ein Limit erhöht niemals eine kleinere Reservierung. Die Stornierung kann ein Schreiben nicht zurückdrehen. Die Laufzeit wartet auf hervorragende Arbeit und Abwicklung, auch wenn ein Handler das Signal ignoriert. Geben Sie das Signal an nachgelagerte Operationen weiter. Unabhängige Modellanforderungen innerhalb von Anwendungstools liegen außerhalb des Laufzeitmessers.

## Ein typisiertes Ergebnis abrufen

```ts
const output = z.object({
  wines: z.array(z.object({ name: z.string(), remaining: z.number() })),
});

const turn = await agent.run('Which wines are low?', { output });
if (turn.finishReason === 'completed') {
  for (const wine of turn.output.wines) console.log(wine.name, wine.remaining);
}
```

Das gleiche Schema funktioniert mit `thread.run` und beiden `runStreamed`-Methoden. Checkpointed Runs akzeptieren nur Text. Die Genehmigung allein unterstützt die typisierte Ausgabe. Verwenden Sie einen vertrauenswürdigen Standardschema-Validator mit einem Standard-JSON-Schema-Eingangswandler für Draft 2020-12. Zod 4.5.4 und später in der 4.x-Linie bieten beides. Mit Valibot übergeben Sie `output: toStandardJsonSchema(schema)` von `@valibot/to-json-schema`. Ein fehlender Konverter schlägt vor jedem Modellaufruf fehl.

Tool-Eingaben verwenden den gleichen Vertrag. Geben Sie ein Objektschema an und halten Sie die transformierten Argumente objektförmig. Sowohl Chat als auch MCP bewerben die Felder vor der Transformation. Der Handler erhält validierte Werte. `inputSchema: toStandardJsonSchema(v.strictObject({ sku: v.string() }))` lehnt beispielsweise zusätzliche Felder ab. Verwenden Sie deterministische Transformationen, da eine bestätigte Aktion die gespeicherte Eingabe vor dem Aufruf erneut validiert. Die Laufzeit liefert das Schema an das Modell, validiert den JSON vor der Überprüfung und gibt nur den akzeptierten Parsed-Wert zurück. Ungültige Kandidaten konsumieren Generationsversuche. Es gibt keinen Teiloutput beim Ausfall. Async-Validierung und Transformationen laufen vor der Überprüfung, also halten Sie sie frei von Nebenwirkungen. Die semantische Überprüfung überprüft den kandidaten des modells mit den beweisen. Ihre Anwendung besitzt jede Transformation.

Ein typisiertes RunResult speichert Rohtext und analysierte Ausgabe auf dem Server. Bei Erfolg wählen Sie die öffentliche JSON-Körperschaft explizit aus. Die gleiche Regel gilt für das Endergebnis eines Streaming-Laufs.

```ts
if (turn.finishReason === 'completed') {
  return turn.toResponse({ serialize: ({ wines }) => ({ count: wines.length }) });
}
return turn.toResponse();
```

Geben Sie JSON synchron von `serialize` zurück. Warten Sie auf eine async-Arbeit, bevor Sie `toResponse()` aufrufen. Der ausgewählte Wert geht in `data`. Die Laufzeit fügt öffentliche Buchhaltung und die Thread-ID in `meta` hinzu. Gewöhnlicher Text, Fehler und Interrupts behalten ihre Standardantworten bei. Request-Handler verwenden die konfigurierte Antwortprojektion. Alle Projektionen müssen einfache JSON-Werte zurückgeben. Undefinierte Objektfelder werden weggelassen. Die Antwortdaten selbst und die Array-Einträge müssen definiert werden. Konvertieren Sie Daten explizit in Strings. Für anwendungsdefinierte Terminaloperationen verwenden Sie [Strukturierte Antworten](structured.md).

Für ein [Chat-Aktion](conversations.md#actions-and-existing-tools) mit einem `output`-Schema geben Sie JSON-Matching aus der `reply`-Funktion des Tools zurück, z. B. `reply: result => JSON.stringify({ remaining: result.quantity })`. Die Laufzeit validiert diesen Text direkt.

## Einen Lebenszyklus beobachten

`stage.completed` meldet jeden Modellversuch. `tool.completed.status` unterscheidet Fehler und Bestätigung. Eine Pause endet mit einem `run.completed`-Ereignis, dessen Status `interrupted` ist. Nur das vertrauenswürdige RunResult und seine HTTP-Projektion enthalten den Interrupt. Siehe [Ereignisse](api.md#observing-a-run).

### Entscheidungen vor der Weiterleitung

Serverseitiges `onEvent` erhält `tool.rejected` einmal pro abgelehntem Vorschlagsbatch, mit einer Run-ID und nur einem Grund. Gründe dafür sind nicht verfügbare Tools, ungültige Argumente, mehrere Aufrufe, eine abgelehnte Überprüfung und erschöpftes Budget. Keine Namen oder Eingaben sind den Kunden ausgesetzt. Ein Fehler nach dem Aufruf verwendet stattdessen `tool.completed`. Ein fehlgeschlagener Versuch ohne zuverlässige Zählung hat `usageStatus: 'unknown'` in `turn.usage.calls`. Eine partielle Zählung ist eine untere Grenze. Eine fehlende Zählung trägt null zur Gesamtsumme bei, ohne dass eine kostenlose Anforderung impliziert wird. Die Gesamtsumme umfasst Retries und explizite Adapterschätzungen. Siehe [Nutzung und Kostenquellen](usage.md#read-the-provenance-of-a-charge).

## Eine öffentliche Abfrage delegieren

Mit `asTool` kann ein Elternteil einem Read-Only-Agenten eine separate Frage stellen. Importieren Sie es aus `@agent-inside/core`.

```ts
const inventory = createAgent({ model, tools: { stock } });
const concierge = createAgent({
  model,
  tools: { inventory: asTool(inventory, { description: 'Look up public stock by SKU' }) },
});
```

Verwenden Sie explizite öffentliche read-tools, die keine privaten dienste erfordern. Das Kind erhält die ausgewählte Nachricht und das Stornierungssignal des Elternteils. Es erhält keine Konversation, Anhänge, Anmeldeinformationen oder Anwendungskontext. Sein überprüfter Text kehrt als Beweis zurück. Delegieren Sie nur Fragen, die der Kinderanbieter möglicherweise sieht.

Der elternteil reserviert und erledigt die nutzung einmal. Jeder Kindversuch behält seine eigenen Ladungs-IDs und meldet seine Eltern- und Stamm-IDs an den Beobachter. Es gelten die engeren Token- und Timeout-Limits. Zu den Versandkosten zählen auch Kinderwerkzeuge. Läufe, die eine Delegation enthalten, serialisieren Lesevorgänge und erlauben insgesamt höchstens drei Kinderaufrufe, eine Ebene tief. Das Kind kann kein eigenes Budget, eine eigene Autorisierung, eine eigene Modellhistorie oder eine eigene Lagerung haben. Dauerhafte Ausführung und eigenständige MCP-Bindung lehnen diese Delegationen ab.

### Eine Aktion zur Freigabe delegieren

Lassen Sie ein Kind Argumente für eine einzige tragbare Aktion vorschlagen. Der Elternteil besitzt die dauerhafte Genehmigung. Beide Kataloge müssen den gleichen Aktionsnamen verwenden.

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

Verwenden Sie einen Shared Store mit `withLock`. Setzen Sie `approval: 'required'` und liefern Sie ein `preview` mit einer Überarbeitung, Zusammenfassung und Änderungen. Nur eine menschliche Entscheidung über die gespeicherte Operation kann ein Kind zum Schreiben ermächtigen. Für einen authentifizierten Elternteil, fügen Sie `permissions` in die Delegationsoptionen ein. Das kind erhält keine elterndienste, einschließlich lebenslauf und abgleich. Verwenden Sie nur Aktionen, deren Handler ihr Ziel ohne diese Dienste überprüfen können.

Zeigen Sie die Bestätigung dem Benutzer und [den übergeordneten Thread fortsetzen](execution.md) mit ihrer Entscheidung. Ein neuer Worker kann diesen Thread mit der gleichen Identität wieder öffnen. Es überprüft den Zugriff und den genauen Befehl erneut, bevor es den Schreibvorgang anfordert. Kein Modell läuft auf Lebenslauf. Verwenden Sie den idempotency-Schlüssel und implementieren Sie `reconcile` für unsichere Ergebnisse. Ändern Sie die Ausführungsversion der Eltern, wenn sich der Kindervertrag ändert. Dieser Modus schließt Checkpoints, verschachtelte Delegation und MCP-Bindung aus.

### Delegation und gemeinsam genutzte Tools

Bewahren Sie Business-Tools in einer freigegebenen Karte auf. Füge `asTool()` nur zur Kopie des Agenten hinzu. Sowohl `bindTools` als auch MCP lehnen Delegierte ab, weil sie einen Elternlauf erfordern.

```ts
const tools = { stock };
const agent = createAgent({ model, tools: { ...tools, wine: asTool(wineAgent, { description: 'Search wines' }) } });
const mcp = createMcpServer({ name: 'inventory', version: '1', tools });
```

Das `run.completed` des Kindes meldet seinen Endgrund. Das übergeordnete Tool meldet `failed`, `cancelled`, `max_steps` oder `budget_exceeded` für fehlgeschlagene Delegationen. Ausnahmemeldungen bleiben privat.
