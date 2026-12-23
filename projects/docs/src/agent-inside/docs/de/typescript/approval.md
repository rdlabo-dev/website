---
title: "TypeScript Vorschau und Genehmigung"
sourceRevision: 41c26a61889ef64f6c2281595457984d780ec4f3888c6916db2fc5f81afeae92
---

Verwenden Sie einen Thread, damit das SDK auf die Freigabe wartet und das Angebot erneut prüft. Ein Formular kann dieselbe Aktion aufrufen, die Sie für Chat und MCP registrieren.

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen auf den zulässigen Bereich beschränkten `storage`. Setzen Sie `preview: false` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt.

Übergeben Sie für die [Diagnose](../guides/context.md#observing-calls) bei jedem direkten Aktionsaufruf `logger`, auch bei Freigabe, Ablehnung und `restore`. Das SDK speichert den Logger nicht mit dem Angebot.

## Eine Aktion definieren

Diese Buchung ist für eine bis vier Personen möglich. Hier ist `context` Ihr Buchungsdienst mit Authentifizierung (`Booking`). `quote(4)` berechnet die Änderung, ohne sie zu speichern. Behandeln Sie `revision` vertraulich und zeigen Sie dem Gast die Zusammenfassung und die Änderungen.

```json
{
  "revision": "1",
  "summary": "Change tonight's booking?",
  "changes": {
    "guests": { "before": 2, "after": 4 },
    "totalJPY": { "before": 10000, "after": 20000 }
  }
}
```

```ts
import { tool, type ToolContext } from '@agent-inside/core'
import { z } from 'zod'

const update = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  preview({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    if (!actionId) throw new Error('Approval required')
    return context.change(guests, revision, actionId)
  },
})

const bookingTools = { update }
```

Die Tool-ID `booking.update` bleibt konstant. Jedes Angebot im Thread erhält eine eigene `actionId` und enthält die freigegebene `revision`.

Dieser Handler erfordert einen freigegebenen Versionsstand. Ein Handler mit sofortiger Ausführung muss auch ohne beide Felder auskommen.

Beim Commit muss `change` Zugriff, Gästezahl und freigegebenen Versionsstand prüfen und höchstens einmal pro Aktions-ID speichern. All dies muss atomar erfolgen.

## Thread-Speicher

Verwenden Sie für Freigaben dauerhaften Speicher. Hier ist `db` der Datenbankadapter Ihrer App, bereits auf den authentifizierten Eigentümer und die Buchung beschränkt. Die Beispielmethoden speichern Snapshots als JSON-Text.

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

Das SDK übergibt eine undurchsichtige Zeichenfolge an `save`. Geben Sie bei einem neuen Thread `undefined` aus `load` zurück. Halten Sie pro Thread eine exklusive Sperre über alle Worker hinweg. Jeder Speichervorgang muss vor der Rückkehr festgeschrieben sein, auch beim Erfassen des Ausführungsrechts vor der Aktion. Eine einzige Transaktion für die gesamte Sperrdauer würde diesen Commit verzögern.

Setzen Sie `version` zur Kennzeichnung des gespeicherten Vertrags. Ändern Sie den Wert, wenn sich die Bedeutung gespeicherter Vorgänge ändert.

## Eine Aktion als Funktion aufrufen

Übergeben Sie die Entscheidung derselben Funktion mit aktuellem authentifiziertem Kontext und auf denselben Gast beschränktem Speicher.

```ts
let result = await update({ guests: 4 }, { context, storage })
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = approved
    ? await update({ approve: result.actionId, context, storage })
    : await update({ reject: result.actionId, context, storage })
}
```

Zeigen Sie bei Preisänderungen die neuen Bedingungen und holen Sie eine neue Entscheidung ein. Die Funktion nutzt standardmäßig ihre Tool-ID als Vertragsversion. Wenn Sie `version` setzen, übergeben Sie denselben Wert für Prüfung, Entscheidung und `update.restore`.

## Freigabe über ein Formular anfordern

Übergeben Sie bei der **Prüfung** nur bearbeitete Geschäftsfelder. Erstellen Sie Entscheidungsoptionen im authentifizierten Host nach ausdrücklicher Auswahl. Übernehmen Sie nie Anfragekörper oder Modellausgaben als Optionen. Die Aktions-ID bezeichnet ein Angebot und gewährt keine Befugnisse.

```ts
let offer = await update({ guests: form.values().guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

Speichern Sie Thread-ID und angezeigte Aktions-ID in der autorisierten Sitzung. Verwenden Sie für Entscheidungen die [obige Funktion](#call-an-action-as-a-function). Der integrierte Chat-Handler akzeptiert Chatanfragen. Ein Formular kann eine eigene Route ohne Modell nutzen.

### Freigabefrist festlegen

Angebote verfallen standardmäßig nach **15 Minuten**. Für fünf Minuten übergeben Sie `approvalTimeoutMs: 5 * 60 * 1000`
zusammen mit `context` in `update`, `agent.run` oder den `handle`-Optionen des Hosts. Geben Sie die Millisekunden als positive ganze Zahl an.
Legen Sie die Frist beim Vorschlag fest. Die Entscheidung kann sie nicht ändern.
Die Frist beginnt mit der Angebotserstellung. Eine Wiederherstellung behält den Ablaufzeitpunkt bei. Bei geänderten Bedingungen erhält das neue Angebot
dieselbe Frist und verlangt eine neue Entscheidung. Der nächste Lauf nutzt ohne erneute Angabe den Standardwert.

### Angebot bearbeiten

Um ein Angebot zu verwerfen und Änderungen zu prüfen, lehnen Sie zuerst die angezeigte Aktions-ID ab. Bei einer Chatnachricht allein bleibt das Angebot offen. Verwenden Sie pro Vorgang aktuellen Kontext. Das SDK erfasst die bearbeiteten Argumente zu Beginn der Verarbeitung.

```ts
if (offer.status === 'pending') {
  const discarded = await update({ reject: offer.actionId, context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await update({ guests: form.values().guests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

Scheitert die Ablehnung oder bleibt ihr Ergebnis unklar, stoppen Sie und stellen Sie den ursprünglichen Thread wieder her. Ersetzen Sie nach einem neuen Vorschlag die gespeicherte Thread-ID in der autorisierten Sitzung und [holen Sie eine neue Entscheidung ein](#confirm-or-decline).

<a id="from-a-question-to-a-confirmed-change"></a>

## Freigabe im Chat anfordern

Registrieren Sie für „Was kostet es für vier?“ neben der Aktion eine [Preisabfrage](../../test/booking.ts). Das Modell kann den Preis ohne Angebotserstellung abfragen. Nur die entscheidende Person sieht die Freigabevorschau.

Verwenden Sie das konfigurierte Modell und den autorisierten Buchungskontext.
```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, version: 'booking-v1' })
const offer = await agent.run('Change my booking to four.', { context, storage })
```

## Freigabe über MCP anfordern

[Holen Sie die Entscheidung im authentifizierten Host ein](mcp.md#approve-a-change-in-the-host). Verwenden Sie dieselben Tools, denselben Speicher und dieselbe Vertragsversion. Speichern Sie vor der Nachfrage Thread- und Aktions-ID, damit die App ein geändertes Angebot oder eine verlorene Antwort wiederherstellen kann.

## Bestätigen oder ablehnen

Ersetzen Sie für ein Formular unten `agent.run` durch `update`. Im Chat steht `confirmInApp` für Ihre Oberfläche. Zeigen Sie Ziel, Änderungen, Warnungen und Ablaufzeit. Warten Sie bei jedem Angebot auf ein ausdrückliches Ja oder Nein. Erstellen Sie für jede Anfrage den authentifizierten Kontext neu. Speichern Sie die angezeigte `actionId` zusammen mit der Thread-ID zur [Wiederherstellung](../guides/recovery.md).

```ts
let result = offer
while (result.status === 'pending') {
  const approved = await confirmInApp(result)
  result = await agent.run(approved ? { approve: result.actionId, context, storage } : { reject: result.actionId, context, storage })
}
```

Bei einer Preisänderung erhält die nächste Vorschau eine neue Aktions-ID. Verwenden Sie die frühere Entscheidung nie erneut. Nur `result.status === 'executed'` bestätigt eine gespeicherte Änderung.

## Schreibvorgang mit unklarem Ergebnis wiederherstellen

Prüfen Sie nach einem Verbindungsabbruch Gast und Buchung erneut und nutzen Sie aktuellen Kontext. Verwenden Sie `update.restore` für ein Formular oder `agent.restore` für den Chat. Stellen Sie den gespeicherten Thread vor einem möglichen neuen Versuch wieder her.

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

Steht eine Vorschau noch aus, verwenden Sie dieselbe Entscheidungsschleife mit dem wiederhergestellten Ergebnis. Bei `outcome_unknown` [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie eine weitere Änderung anbieten.

## Vorgangsmeldung vom Chat trennen

Zeigen Sie nur bei `executed` eine Erfolgsmeldung an. Schlägt das Aktualisieren des Datensatzes fehl, wiederholen Sie nur den Lesezugriff.

```ts
if (result.status === 'executed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## Änderung in einem vorhandenen Formular entwerfen

Der Nutzer kann einen vorgeschlagenen Wert vor der Vorschau bearbeiten. Ein Modell ohne Tools füllt das Formular aus. Das Formular ruft die Funktion direkt mit den bearbeiteten Werten auf.

Verwenden Sie das Eingabeschema nur dann erneut, wenn die Validierung die bearbeitbaren Werte unverändert lässt. Andernfalls verwenden Sie ein einfaches Formularschema und wenden Sie die Transformation einmalig beim Vorschlagen der Aktion an.

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## Weiterführende Informationen

[Speicher und Commit-Garantien](../guides/approval.md#what-the-host-guarantees) · [Wiederherstellung](../guides/recovery.md)

[Preisberechnung](../../test/booking.ts) · [SQLite-Speicher](../../test/worker.mjs) · [Freigabe per Formular](../../test/direct.mjs) · [App-Abläufe](../../test/app-journeys.mjs)
