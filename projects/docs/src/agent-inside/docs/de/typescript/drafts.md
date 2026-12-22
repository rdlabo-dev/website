---
title: "Freigabe implementieren · TypeScript"
sourceRevision: 6838647a6ba0717379bd2fb606b99f876b95dc70a67838d13748440a1cbaf9e4
---

Eine Aktion kann im Chat oder in einem Formular beginnen. In beiden Fällen entsteht ein Angebot, das der Nutzer prüfen kann, bevor die App etwas speichert.

## Eine Aktion definieren

Hier ist `context` Ihr Buchungsdienst mit Authentifizierung (`Booking`). `quote(4)` berechnet die Änderung, ohne sie zu speichern. Behandeln Sie `revision` vertraulich und zeigen Sie dem Gast die Zusammenfassung und die Änderungen.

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
  description: 'Change the number of guests on my booking',
  enabled: (booking: Booking) => booking.canChange,
  inputSchema: z.strictObject({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ status: z.literal('completed'), text: z.string() }),
  previewInChat({ guests }, { context }: ToolContext<Booking>) {
    return context.quote(guests)
  },
  execute: ({ guests }, { context, revision, actionId }) =>
    context.change(guests, revision, actionId),
  reconcile: ({ context, actionId }) => context.receipt(actionId),
})

const bookingTools = { update }
```

Beim Commit muss `change` in einem atomaren Vorgang die Zugriffsrechte und die freigegebene Revision prüfen und höchstens einmal pro Aktions-ID speichern. Bei der Wiederherstellung liefert `receipt` den passenden Beleg, `not_executed`, wenn der Schreibvorgang definitiv nicht mehr abgeschlossen werden kann, oder `unknown` bei ungewissem Ergebnis.

## Von der Frage zur bestätigten Änderung

Das Modell kann über `previewInChat` einen Kostenvoranschlag anfordern. Verwenden Sie `preview`, wenn nur die Person, die die Änderung bestätigt, das Angebot sehen soll. Nutzen Sie persistenten Speicher mit exklusiver Sperre pro Thread. Implementieren Sie `withLock`, `load` und `save`. Schließen Sie jeden Speichervorgang vor der Rückkehr per Commit ab.

Zeigen Sie das Angebot an. Übergeben Sie die nächste Nachricht des Gastes als `guestMessage` und zeigen Sie ein daraus entstehendes Angebot in Ihrer Bestätigungsansicht an. Speichern Sie die Thread-ID in der autorisierten Sitzung und holen Sie beim erneuten Öffnen aktuellen Kontext ein.

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: bookingTools, storage, version: 'booking-v1' })
const thread = agent.thread()
const quote = await thread.run('What if I changed my booking to four?', { context })
// Erst bei der nächsten Nachricht des Gastes nach Anzeige des Angebots
const offer = await thread.run(guestMessage, { context })

// Beim erneuten Öffnen, nachdem der Host die gespeicherte ID für diesen Gast autorisiert hat
const reopened = agent.thread({ id: thread.id })
let result = await reopened.restore({ context })

if (result.interrupt) {
  const approved = await confirmInApp(result.interrupt)
  result = await reopened.resume({ actionId: result.actionId, approved }, { context })
}
if (result.actionStatus === 'completed') await context.receipt(result.actionId)
```

Binden Sie die Entscheidung an die angezeigte Aktions-ID. Ändern sich die Bedingungen, zeigen Sie die neue Vorschau an und warten Sie auf eine weitere Entscheidung. Geht die Antwort verloren, stellen Sie den ursprünglichen Thread wieder her, bevor Sie einen erneuten Versuch anbieten.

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

## Weiterführende Informationen

[Speicher und Commit-Garantien](../concepts/approval.md#what-the-host-guarantees) · [Wiederherstellung](../concepts/recovery.md)

[Preisberechnung](../../test/booking.ts) · [SQLite-Speicher](../../test/worker.mjs) · [Freigabe per Formular](../../test/direct.mjs) · [App-Abläufe](../../test/app-journeys.mjs)
