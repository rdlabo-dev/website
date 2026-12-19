---
title: "Ausführungsoptionen"
sourceRevision: 4e68b7ae64d684201fc4b00b5d31518e1b0f62492991e45326dc9323f43af296
---

Eine Buchungsabfrage kann eine kürzere Frist als ein Hintergrundbericht erfordern. Setzen Sie Grenzen für die aktuelle Anfrage. Wenden Sie [Benutzerlimits](usage.md#per-user-allowances) in der App an. Die vollständige Einrichtung zeigt das [typgeprüfte Beispiel](invocation.mts).

## Grenzen für einen Durchlauf setzen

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

`limits` gilt für einen Aufruf. `budget` verwaltet ein kumulatives Konto, Reservierungen und Abrechnung. `signal` erlaubt externen Abbruch. Kopieren Sie nie nicht vertrauenswürdiges JSON in diese Optionen. Ermitteln Sie Konto und Obergrenzen serverseitig.

| Begrenzung | Was es zählt |
| --- | --- |
| `maxToolOutputBytes` | Bytegrenze für Tool-Antworten vor der Seiteneinteilung. |
| `maxSteps` | Generierungsversuche einschließlich Entwürfe, Korrekturen und Transportversuche. |
| `maxTokens` | Zulassung über Klassifizierung, Erzeugung, Überprüfung und Verdichtung. Zero Disables Modell funktioniert. Die letzte Antwort während des Fluges kann den Schwellenwert überschreiten und wird vollständig in Rechnung gestellt. |
| `maxOutputTokens` | Pro-Generation Provider Cap, einschließlich summarischer Generierung. Kundenspezifische Direkttransporte müssen Unterstützung erklären und umsetzen. |
| `maxRetries` | Wiederherstellungsversuche über reproduzierbare Generationsfehler, Standard eins. Null verhindert Transportwiederherstellung. Review-Korrekturen zählen immer noch gegen Schritte. |
| `timeoutMs` | Die kooperative Frist beginnt vor dem Warten. Die erste Frist oder Aufrufer Stornierung gewinnt. |

Alle Anbieter erlauben standardmäßig fünf Generierungsversuche. Mit `maxSteps: 0` entfallen Modellaufrufe. Das Maximum beträgt 4.294.967.295. Zwei einzeln vorgeschlagene Abfragen und eine anschließende Antwort benötigen mindestens drei Generierungsversuche. Eine Korrektur kann einen weiteren verbrauchen. Parallele Abfragen dürfen nach Einzelprüfungen gleichzeitig laufen. Diese Prüfungen erfolgen nacheinander und verbrauchen ebenfalls Token.

Ausgabe- und Zeitlimits sind positive sichere Ganzzahlen. Zeitlimits müssen in einen vorzeichenbehafteten 32-Bit-Timer passen. Zur positiven Ganzzahl `maxParallelReads` siehe [parallele Lesezugriffe](execution.md). `maxToolOutputBytes` erfordert mindestens 128 Bytes. Verwenden Sie `limits.maxSteps` und `limits.maxTokens` je Anfrage. Falsch platzierte Grenzen werden vor der Inferenz abgelehnt. Ein Limit erhöht keine kleinere Reservierung. Abbruch kann Schreibzugriffe nicht rückgängig machen. Die Laufzeit wartet auf offene Arbeit und Abrechnung, auch wenn Handler das Signal ignorieren. Reichen Sie es an nachgelagerte Vorgänge weiter. Unabhängige Modellanfragen in App-Tools liegen außerhalb der Laufzeitmessung.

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
