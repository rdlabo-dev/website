---
title: "TypeScript Vorschau und Genehmigung"
sourceRevision: 5f65bee2682fae542463ae7d78dbb47d7f04f03934558499dd8792d2eda818c2
---

Verwenden Sie einen Thread, wenn das SDK auf die Freigabe warten und das Angebot erneut prüfen soll. Chat, MCP und Formulare mit `agent.run(proposal)` unterstützen diesen Ablauf.

Ein direkter Aktionsaufruf führt den Handler standardmäßig sofort aus. Mit [`preview: true`](#preview-and-save-on-one-endpoint) wird er bei übereinstimmendem Hashwert ohne neuen Kostenvoranschlag ausgeführt. Ihre App übernimmt Bestätigung und Wiederherstellung.

Für [Aktions-IDs und die Vorschau bei direkten Aufrufen](migration.md#changes-since-0.3.0) [erstellen Sie das SDK aus dem Quellcode](../../CONTRIBUTING.md#build-and-check) mit `npm run setup`.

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
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute({ guests }, { context, revision, actionId }) {
    revision ??= context.approval?.revision
    actionId ??= context.approval?.actionId
    if (!revision || !actionId) throw new Error('Missing approval')
    return context.change(guests, revision, actionId)
  },
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

Die Tool-ID `booking.update` bleibt unverändert. Jedes Angebot im Thread erhält eine eigene `actionId` und enthält die freigegebene `revision`. Laden Sie beim direkten Speichern beide Werte aus dem Freigabeprotokoll Ihrer App für diesen Gast, diese Buchung und diese Eingabe.

Beim Commit muss `change` in einem atomaren Vorgang die Zugriffsrechte, die Gästezahl und die freigegebene Revision prüfen und höchstens einmal pro Aktions-ID speichern. Bei der Wiederherstellung liefert `receipt` den passenden Beleg, `not_executed`, wenn der Schreibvorgang definitiv nicht mehr abgeschlossen werden kann, oder `unknown` bei ungewissem Ergebnis.

## Thread-Speicher

Aktionen von Agenten und MCP benötigen persistenten Thread-Speicher. [Direkte Aufrufe](#preview-and-save-on-one-endpoint) kommen ohne ihn aus. Hier ist `db` der Datenbankadapter Ihrer App, bereits auf den authentifizierten Eigentümer und die Buchung beschränkt. Die Beispielmethoden speichern Snapshots als JSON-Text.

```ts
import type { ThreadStorage } from '@agent-inside/core'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

Das SDK übergibt eine undurchsichtige Zeichenfolge an `save`. Geben Sie bei einem neuen Thread `undefined` aus `load` zurück. Halten Sie pro Thread eine exklusive Sperre über alle Worker hinweg. Jeder Speichervorgang muss vor der Rückkehr festgeschrieben sein, auch beim Erfassen des Ausführungsrechts vor der Aktion. Eine einzige Transaktion für die gesamte Sperrdauer würde diesen Commit verzögern.

## Von der Frage zur bestätigten Änderung

Setzen Sie `version` zur Kennzeichnung des gespeicherten Vertrags. Ändern Sie den Wert, wenn sich die Bedeutung gespeicherter Vorgänge ändert.

Das Modell kann über `previewInChat` einen Kostenvoranschlag anfordern. Verwenden Sie `preview`, wenn nur die Person, die die Änderung bestätigt, das Angebot sehen soll.

Verwenden Sie Ihr konfiguriertes Modell und den autorisierten Buchungskontext. Zeigen Sie den Kostenvoranschlag an und warten Sie auf die nächste Nachricht. Die Reservierung bleibt bei zwei Personen.

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What would four guests cost?', { context })
```

Übergeben Sie die Nachricht des Gastes erst dann an denselben Thread, wenn der Gast eine Änderung verlangt. `confirmInApp` steht für Ihre Benutzeroberfläche. Zeigen Sie jedes Mal die vollständige Vorschau und warten Sie auf ein ausdrückliches Ja oder Nein.

```ts
let result = await thread.run('Change my booking to four.', { context })
while (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await thread.resume({ actionId: result.actionId, approved }, { context })
}
```

Ändert sich der Preis, erhält die nächste Vorschau eine neue Aktions-ID. Verwenden Sie die vorherige Entscheidung niemals erneut. Nur `result.actionStatus === 'completed'` bestätigt, dass die Änderung gespeichert wurde.

### Nach Verlust einer Antwort erneut öffnen

Speichern Sie `thread.id` in der autorisierten Sitzung, bevor Sie ein Angebot anzeigen. Prüfen Sie nach einem Verbindungsabbruch Gast und Buchung erneut und verwenden Sie aktuellen Kontext. Stellen Sie den gespeicherten Thread wieder her, bevor Sie einen neuen Versuch erwägen.

```ts
const reopened = agent.thread({ id: savedThreadId })
const pending = await reopened.restore({ context })
```

Steht eine Vorschau noch aus, verwenden Sie dieselbe Entscheidungsschleife mit `reopened` und dem wiederhergestellten Ergebnis. Bei `outcome_unknown` [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie eine weitere Änderung anbieten.

## Änderung in einem vorhandenen Formular entwerfen

Der Nutzer kann einen vorgeschlagenen Wert bearbeiten, bevor er eine Vorschau anfordert. Ein Modell ohne Tools füllt das Formular aus. Ein separater Agent ohne Modell schlägt die bearbeitete Aktion vor.

Verwenden Sie das Eingabeschema nur dann erneut, wenn die Validierung die bearbeitbaren Werte unverändert lässt. Andernfalls verwenden Sie ein einfaches Formularschema und wenden Sie die Transformation einmalig beim Vorschlagen der Aktion an.

```ts
import { createAgent } from '@agent-inside/core'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// Bei „Prüfen“ mit den bearbeiteten Formularwerten
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

Öffnen Sie den zurückgegebenen Thread erneut, um das Angebot fortzusetzen oder wiederherzustellen. Zeigen Sie die vollständige Vorschau und warten Sie auf eine ausdrückliche Entscheidung.

## Angebot bearbeiten und Ansicht aktualisieren

Um ein Angebot zu verwerfen und Änderungen zu prüfen, lehnen Sie zuerst die angezeigte Aktions-ID ab. Bei einer Chatnachricht allein bleibt das Angebot offen. Verwenden Sie pro Vorgang aktuellen Kontext. Das SDK erfasst die bearbeiteten Argumente zu Beginn der Verarbeitung.

```ts
if (offer.interrupt && offer.threadId) {
  const thread = actions.thread({ id: offer.threadId })
  const discarded = await thread.resume({ actionId: offer.actionId, approved: false }, { context })
  if (discarded.actionStatus === 'declined') {
    const next = await actions.run({ name: 'update', args: form.values() }, { context })
    // Neue Vorschau anzeigen und auf eine separate Entscheidung warten.
  }
}
```

## Vorgangsmeldung vom Chat trennen

Verwenden Sie `finishReason` für die Runde und `actionStatus` für den Schreibvorgang. Schlägt das Aktualisieren der Ansicht fehl, wiederholen Sie nur den Lesevorgang.

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await context.current()
  renderBooking(current)
}
```

## Vorschau und Speichern über denselben Endpunkt

Dieses Beispiel definiert ein separates Tool für direkte Aufrufe.

Verwenden Sie bei einer Buchung für eine bis vier Personen denselben Endpunkt, um den Preis anzuzeigen und die Änderung zu speichern. Aktivieren Sie den Vorschaumodus auf dem Server. Akzeptieren Sie vom Client nur die Gästezahl und den optionalen Hashwert. Ihre App stellt die authentifizierte Buchung bereit.

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

### Vorschau

Geben Sie aus `quote` einen Wert für `summary`, einen privaten Wert für `revision` und ein nicht leeres Objekt `changes` zurück. Die beiden Zeichenketten dürfen weder leer sein noch nur Leerraum enthalten. Die optionalen `warnings` bilden ein Array aus Zeichenketten. Die serialisierte Vorschau darf höchstens 16 KiB groß sein.

Rufen Sie `await submit(booking, 4)` auf. Zeigen Sie die Zusammenfassung, Änderungen und Warnungen aus `preview` an. Bewahren Sie den zurückgegebenen Wert `hash` für die Bestätigung auf. Die Revision bleibt vertraulich.

Geben Sie bei direkten Vorschauen sowie bei Aktionen von Agenten und MCP aus Schematransformationen einfache JSON-kompatible Werte zurück.

### Bestätigung

Nach der Eingabevalidierung berechnet das SDK `hash`, indem es SHA-256 auf das JSON-Array `[toolId, normalizedInput]` anwendet. Verwenden Sie für beide Anfragen dasselbe SDK.

| Entscheidung des Gastes | Serveraufruf | Ergebnis |
| --- | --- | --- |
| Vier Personen bestätigen | `await submit(booking, 4, hash)` | `save` ohne neuen Kostenvoranschlag ausführen und das validierte Ergebnis zurückgeben. |
| Auf drei Personen ändern | `await submit(booking, 3, hash)` | Neue Vorschau anzeigen und erneut fragen. |
| Abbrechen | Kein Aufruf | Die Buchung bleibt unverändert. |

Im Vorschaumodus erhalten beide Callbacks normalisiertes JSON. Verwenden Sie Zeichenketten als Schlüssel und bei relevanter Reihenfolge explizite Arrays. Die Ausgabe im Erfolgsfall muss sich von `{preview, hash}` unterscheiden.

### Versionskonflikte

Hat sich die Revision geändert und wurde nichts geschrieben, geben Sie `{"status":"version_conflict"}` zurück. Der Aufrufer erhält `{"status":"not_executed"}`. Fordern Sie eine neue Vorschau an und fragen Sie erneut.

Direkte Aufrufe liefern weder eine verwaltete Revision noch eine verwaltete Aktions-ID. Für eine Wiederherstellung über Neustarts hinweg verwenden Sie die [Freigabe im Thread](#define-an-action).

## Weiterführende Informationen

[Speicher und Commit-Garantien](../guides/approval.md#what-the-host-guarantees) · [Wiederherstellung](../guides/recovery.md)

[Preisberechnung](../../test/booking.ts) · [SQLite-Speicher](../../test/worker.mjs) · [Freigabe per Formular](../../test/direct.mjs) · [App-Abläufe](../../test/app-journeys.mjs)
