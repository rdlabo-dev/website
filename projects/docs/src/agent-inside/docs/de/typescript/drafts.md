---
title: "Freigabe und Wiederherstellung"
sourceRevision: 05e2392f17f7b72cf8fa829b55e33e4a36b7839ceb623603c55693b2f980dd5c
---

Ein [bearbeitbares Formular](#draft-a-change-in-an-existing-form) und eine [Chatanfrage](#from-a-question-to-a-confirmed-change) benötigen beide einen [abgegrenzten Speicher und einen Dienst, der Belege aufzeichnet](../concepts/approval.md#what-the-host-guarantees). Die folgenden Beispiele sind Auszüge aus asynchronen Handlern. Ihre App stellt Formular, authentifizierten Kontext und Speicher bereit.

## Änderung in einem vorhandenen Formular entwerfen

Ein Entwurfsagent füllt ein bearbeitbares Formular ohne Tool-Zugriff aus. Ein separater Agent ohne Modell schlägt die vom Gast bearbeiteten Werte zur Freigabe vor. Verwenden Sie das Eingabeschema der Aktion nur wieder, wenn die Validierung diese Werte erhält. Nutzen Sie andernfalls ein einfaches Formularschema und wenden Sie Transformationen einmal beim Vorschlagen der Änderung an.

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: bookingTools.update.inputSchema,
})
if (draft.output) form.fill(draft.output)

// Bei „Prüfen“ mit den bearbeiteten Formularwerten
const actions = createAgent({ tools: bookingTools, storage, version: 'booking-v1' })
const offer = await actions.run({ name: 'update', args: form.values() }, { context })
```

Öffnen Sie den zurückgegebenen Thread erneut, um das Angebot fortzusetzen oder wiederherzustellen. Zeigen Sie die vollständige Vorschau und warten Sie auf eine ausdrückliche Entscheidung.

[Führen Sie das Formularbeispiel](../../test/direct.mjs) mit `npm test` aus. Es stellt das bearbeitete Angebot wieder her und prüft, dass die Freigabe die Änderung genau einmal speichert.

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

## Von der Frage zur bestätigten Änderung

Verwenden Sie `preview` ausschließlich zur Bestätigung. Wählen Sie `previewInChat`, wenn das Modell eine schreibgeschützte Schätzung sehen darf. Beide liefern ein privates `revision`, das der Dienst beim Commit prüft.

Zeigen Sie das Angebot und übergeben Sie die tatsächliche Antwort des Gastes als `guestMessage`. Speichern Sie die Thread-ID in der autorisierten Sitzung und erstellen Sie `context` beim erneuten Öffnen neu. Die App stellt `model`, `storage` und die Bestätigungsoberfläche bereit.

Der Speicher implementiert `withLock`, `load` und `save`. Jeder Speichervorgang muss vor der Rückkehr festgeschrieben sein.

[Buchungstools](../../test/booking.ts) · [SQLite-Host](../../test/worker.mjs)

```ts
import { createAgent } from '@agent-inside/core'
import { bookingTools } from './test/booking.ts'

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

Geht die Antwort verloren, [stellen Sie vor dem erneuten Versuch den ursprünglichen Thread wieder her](../concepts/recovery.md). Bei geänderten Bedingungen zeigen Sie das neue Angebot und warten auf eine neue Entscheidung. Verwenden Sie stets die mit dem Angebot angezeigte Aktions-ID.

## Vorgangsmeldung vom Chat trennen

Verwenden Sie `finishReason` für die Runde und `actionStatus` für den Schreibzugriff. [Prüfen Sie das Ergebnis](../concepts/recovery.md) vor der Erfolgsmeldung. Schlägt das Aktualisieren des Datensatzes fehl, wiederholen Sie nur die Abfrage.

```ts
if (result.actionStatus === 'completed') {
  showNotice('Reservation updated.')
  const current = await bookingTools.booking({}, { context })
  renderBooking(current)
}
```

Vollständige Beispiele mit synthetischen Datensätzen finden Sie in den [Anwendungsabläufen](../../test/app-journeys.mjs).
