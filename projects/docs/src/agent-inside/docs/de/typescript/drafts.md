---
title: "Änderungen prüfen, freigeben und wiederherstellen"
sourceRevision: 25ca4de9876bba5c589051eb77c080aaab4efd82a7c429721e41938086615443
---

Beginnen Sie mit einem [bearbeitbaren Formular](#draft-a-change-in-an-existing-form) oder einer [Chatanfrage](#from-a-question-to-a-confirmed-change). Beide benötigen einen [abgegrenzten Speicher und einen Dienst, der Belege aufzeichnet](../concepts/approval.md#what-the-host-guarantees). Die folgenden Beispiele sind Auszüge aus asynchronen Handlern. Ihre App stellt Formular, authentifizierten Kontext und Speicher bereit.

## Änderung in einem vorhandenen Formular entwerfen

Ein Gast möchte einer Zweierbuchung zwei Plätze hinzufügen. Übergeben Sie dem Modell die sichtbare Gästezahl und verwenden Sie das Eingabeschema der Aktion für die Antwort. Der Entwurfsagent hat keine Tools. Der separate Formularhandler nutzt kein Modell, damit das Speichern einer Änderung keine weitere Generierung auslösen kann. Zeigen Sie den validierten Entwurf für vier Personen im Formular. Der Gast ändert ihn auf drei und wählt **Prüfen**.

Verwenden Sie ein Eingabeschema nur wieder, wenn die Validierung die bearbeitbaren Werte erhält. Transformiert ein Schema eine Eingabe, etwa durch Hinzufügen des Gastgebers zur Gästezahl, verwenden Sie für den Entwurf ein eigenes einfaches Formularschema. Wenden Sie die Transformation einmal beim Vorschlagen der bearbeiteten Eingabe an.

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

Eine benannte Aktion startet einen neuen Thread. Öffnen Sie ihn mit der zurückgegebenen Thread-ID erneut, um das Angebot wiederherzustellen oder fortzusetzen. Zeigen Sie die Vorschau für drei Gäste und den neuen Preis. Die Freigabe läuft ohne Modell. Setzen Sie den Vorgang erst nach ausdrücklicher Entscheidung über diese Vorschau fort.

[Führen Sie das Formularbeispiel](../../test/direct.mjs) mit `./check.sh` aus. Es stellt das Angebot wieder her und prüft, dass die Freigabe genau einmal drei Gäste speichert.

## Angebot bearbeiten und Ansicht aktualisieren

Die App kann das Formular während des Ladens des Speichers bearbeitbar lassen. Eine direkte Aktion erfasst ihre Argumente, wenn das SDK mit der Aufrufverarbeitung beginnt. Verwenden Sie für jeden Vorgang aktuellen autorisierten Kontext.

Entscheidet sich der Benutzer ausdrücklich dafür, das aktuelle Angebot zu verwerfen und zu bearbeiten, lehnen Sie es zuerst ab. Eine neue Chatnachricht allein ist mehrdeutig. Halten Sie das ursprüngliche Angebot bis zur Entscheidung offen.

Verwenden Sie bei **Verwerfen und Änderungen prüfen** die ursprüngliche Angebots-ID. Ein Thread ohne Modell unterstützt `resume` und `restore`. Übermitteln Sie die bearbeiteten Werte erst nach erfolgreicher Ablehnung über den Agenten.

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

Zeigen Sie zuerst das Angebot. Übergeben Sie die tatsächliche Antwort als `guestMessage`. Erzeugen Sie niemals stellvertretend eine Einwilligung. Speichern Sie die Thread-ID in der autorisierten Sitzung. Verwenden Sie nach einem Neustart die gespeicherte ID und ein aktuelles `context`. Ihre App stellt `model`, `storage` und die Bestätigungsoberfläche bereit.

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
