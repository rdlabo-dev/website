---
title: "TypeScript Vorschau und Genehmigung"
sourceRevision: 3cb4edf86464c85287868f2c26024ea79f2178613313284af9a01e3513868a9e
---

Verwenden Sie einen Thread, damit das SDK auf die Freigabe wartet und das Angebot erneut prüft. Ein Formular kann dieselbe Aktion aufrufen, die Sie für Chat und MCP registrieren.

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen auf den zulässigen Bereich beschränkten `storage`. Setzen Sie `preview: false` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt.

Übergeben Sie für die [Diagnose](../guides/context.md#observing-calls) bei jedem direkten Aktionsaufruf `logger`, auch bei Freigabe, Ablehnung und `restore`. Das SDK speichert den Logger nicht mit dem Angebot.

[Führen Sie das vollständige Buchungsbeispiel](../../examples/typescript/booking.mts) mit `node booking.mts` nach der [Schnellstart-Einrichtung](README.md) aus. Geben Sie `Approve` oder `Reject` ein, um die Zahl der Schreibvorgänge zu sehen. Das Beispiel hält die Buchung eines Gastes für eine einzelne sequenzielle Sitzung im Arbeitsspeicher.

## Eine Aktion definieren

Geben Sie diese Felder in der Vorschau zurück. Das serialisierte Angebot darf höchstens 16 KiB umfassen.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `revision` | string | Ja | — | Nicht leere private Version aller wesentlichen Bedingungen. Beim Commit erneut prüfen. |
| `summary` | string | Ja | — | Nicht leere Beschreibung der geplanten Änderung. |
| `changes` | Objekt | Ja | — | Nicht leere öffentliche Felder mit den Auswirkungen. |
| `warnings` | Liste von Zeichenketten | Nein | Keine | Vor der Entscheidung jede Warnung anzeigen. |

Binden Sie in `booking.ts` den Dienst `Booking` Ihrer App mit der SDK-Funktion `tool` ein. Die Buchung ist für eine bis vier Personen möglich. Die App übergibt den authentifizierten Dienst als `context`. `context.quote(4)` berechnet die Änderung ohne Speicherung. Halten Sie `revision` vertraulich und zeigen Sie dem Gast Zusammenfassung und Änderungen.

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
import type { Booking } from './booking-service'

export const updateBooking = tool({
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
```

Hier definieren Sie `updateBooking`. Das SDK ergänzt `updateBooking.restore()` zum Abruf eines gespeicherten Angebots oder Belegs. Die Tool-ID `booking.update` bleibt konstant. Behalten Sie beim erneuten Öffnen gespeicherter Threads die registrierten Namen bei. Jedes Angebot im Thread erhält eine eigene `actionId` und enthält die freigegebene `revision`.

Dieser Handler erfordert einen freigegebenen Versionsstand. Ein Handler mit sofortiger Ausführung muss auch ohne beide Felder auskommen.

Beim Commit muss `context.change` Zugriff, Gästezahl und freigegebenen Versionsstand prüfen und höchstens einmal pro Aktions-ID speichern. All dies muss atomar erfolgen.

## Thread-Speicher

| Methode | Rückgabewert | Aufgabe |
| --- | --- | --- |
| `withLock(id, work)` | Promise für das Arbeitsergebnis | Arbeit für diesen Thread über Worker hinweg nacheinander ausführen. |
| `load(id)` | Promise für eine Zeichenkette oder `undefined` | Gespeicherten Snapshot lesen oder neuen Thread signalisieren. |
| `save(id, data)` | `Promise<void>` | Snapshot-Zeichenkette vor der Rückkehr festschreiben. |

Verwenden Sie für Freigaben dauerhaften Speicher. Hier ist `db` der Datenbankadapter Ihrer App, bereits auf den authentifizierten Eigentümer und die Buchung beschränkt. Die Beispielmethoden speichern Snapshots als JSON-Text.

```ts
import type { ThreadStorage } from '@agent-inside/core'
import { db } from './database'

const storage: ThreadStorage = {
  withLock: (id, work) => db.withThreadLock(id, work),
  load: async id => (await db.readSnapshot(id)) ?? undefined,
  save: async (id, data) => { await db.commitSnapshot(id, data) },
}
```

Schreiben Sie die Reservierung vor Ausführung der Aktion fest. Eine einzige Transaktion für die gesamte Sperrdauer würde diesen Commit verzögern.

Setzen Sie `version` zur Kennzeichnung des gespeicherten Vertrags. Ändern Sie den Wert, wenn sich die Bedeutung gespeicherter Vorgänge ändert.

## Eine Aktion als Funktion aufrufen

Übergeben Sie die Entscheidung derselben Funktion mit aktuellem authentifiziertem Kontext und auf denselben Gast beschränktem Speicher.

```ts
import { updateBooking } from './booking'

let result = await updateBooking({ guests: 4 }, { context, storage })
```

Den nächsten Schritt übernimmt Ihre App. Das lokale Modul `booking-ui` zeigt das Angebot und wartet auf den Gast. Geben Sie `true` für **Genehmigen**, `false` für **Ablehnen** oder `undefined` beim Schließen des Dialogs zurück. Speichern Sie [Thread- und Aktions-ID](../guides/recovery.md) in der autorisierten Sitzung. Das Beispiel bleibt in einer Sitzung. Erstellen Sie bei mehreren Anfragen `context` und `storage` für jede Entscheidung neu.

```ts
import { confirmBookingChange } from './booking-ui'

while (result.status === 'pending') {
  const approved = await confirmBookingChange(result)
  if (typeof approved !== 'boolean') break
  result = await updateBooking({
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
    context, storage,
  })
}
```

Zeigen Sie bei Preisänderungen die neuen Bedingungen und holen Sie eine neue Entscheidung ein. Die Funktion nutzt standardmäßig ihre Tool-ID als Vertragsversion. Wenn Sie `version` setzen, übergeben Sie denselben Wert für Prüfung, Entscheidung und `updateBooking.restore`.

## Freigabe über ein Formular anfordern

Verwenden Sie die [Buchungsaktion](#define-an-action) mit der Gästezahl aus Ihrem Formular (`guests`). Übergeben Sie bei der **Prüfung** nur bearbeitete Geschäftsfelder. Erstellen Sie Entscheidungsoptionen im authentifizierten Host nach ausdrücklicher Auswahl. Übernehmen Sie nie Anfragekörper oder Modellausgaben als Optionen. Die Aktions-ID bezeichnet ein Angebot und gewährt keine Befugnisse.

```ts
let offer = await updateBooking({ guests }, { context, storage })
if (!offer.threadId) throw new Error('Missing thread')
```

Speichern Sie Thread-ID und angezeigte Aktions-ID in der autorisierten Sitzung. Verwenden Sie für Entscheidungen die [obige Funktion](#call-an-action-as-a-function). Der integrierte Chat-Handler akzeptiert Chatanfragen. Ein Formular kann eine eigene Route ohne Modell nutzen.

### Freigabefrist festlegen

Angebote verfallen standardmäßig nach **15 Minuten**. Für fünf Minuten übergeben Sie `approvalTimeoutMs: 5 * 60 * 1000`
zusammen mit `context` in `updateBooking`, `agent.run` oder den `handle`-Optionen des Hosts. Geben Sie die Millisekunden als positive ganze Zahl an.
Legen Sie die Frist beim Vorschlag fest. Die Entscheidung kann sie nicht ändern.
Die Frist beginnt mit der Angebotserstellung. Eine Wiederherstellung behält den Ablaufzeitpunkt bei. Bei geänderten Bedingungen erhält das neue Angebot
dieselbe Frist und verlangt eine neue Entscheidung. Der nächste Lauf nutzt ohne erneute Angabe den Standardwert.

### Angebot bearbeiten

Ändert der Gast die Gästezahl, lesen Sie `editedGuests` aus dem Formular. Lehnen Sie die angezeigte Aktions-ID ab, bevor Sie die neue Zahl vorschlagen. Bei einer Chatnachricht allein bleibt das Angebot offen. Nutzen Sie für jeden Vorgang aktuellen Kontext. Das SDK erfasst die bearbeiteten Argumente bei Verarbeitungsbeginn.

```ts
if (offer.status === 'pending') {
  const discarded = await updateBooking({ actionId: offer.actionId, action: 'reject', context, storage })
  if (discarded.status !== 'rejected') throw new Error('Restore the original thread')
  offer = await updateBooking({ guests: editedGuests }, { context, storage })
  if (!offer.threadId) throw new Error('Missing thread')
}
```

Scheitert die Ablehnung oder bleibt ihr Ergebnis unklar, stoppen Sie und stellen Sie den ursprünglichen Thread wieder her. Ersetzen Sie nach einem neuen Vorschlag die Thread-ID in der autorisierten Sitzung und zeigen Sie das neue Angebot. [Senden Sie die neue Entscheidung an dieselbe Funktion](#call-an-action-as-a-function).

<a id="from-a-question-to-a-confirmed-change"></a>

## Freigabe im Chat anfordern

Registrieren Sie für „Was kostet es für vier?“ neben der Aktion eine [Preisabfrage](../../test/booking.ts). Das Modell kann den Preis ohne Angebotserstellung abfragen. Nur die entscheidende Person sieht die Freigabevorschau.

Verwenden Sie das konfigurierte Modell und den autorisierten Buchungskontext.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const initial = await agent.run('Change my booking to four.', { context, storage })
```

## Freigabe über MCP anfordern

[Holen Sie die Entscheidung im authentifizierten Host ein](mcp.md#approve-a-change-in-the-host). Verwenden Sie dieselben Tools, denselben Speicher und dieselbe Vertragsversion. Speichern Sie vor der Nachfrage Thread- und Aktions-ID, damit die App ein geändertes Angebot oder eine verlorene Antwort wiederherstellen kann.

## Bestätigen oder ablehnen

Setzen Sie das [Chatbeispiel](#request-approval-from-chat) mit dem ersten Ergebnis `initial` fort. Ihre Oberfläche stellt `confirmBookingChange` bereit. Sie speichert Thread-ID und angezeigte `actionId` zur [Wiederherstellung](../guides/recovery.md), zeigt Ziel, Änderungen, Warnungen und Ablaufzeit an und wartet auf ein ausdrückliches Ja oder Nein. Geben Sie `true` zur Freigabe oder `false` zur Ablehnung zurück. Bei jedem anderen Wert, auch `undefined` beim Schließen des Dialogs, bleibt das Angebot offen.

Dieses Beispiel läuft in einer authentifizierten Sitzung. Erstellen Sie bei mehreren Anfragen den Gastkontext und den eingeschränkten Speicher für jede Entscheidung neu.

```ts
import { confirmBookingChange } from './booking-ui'

let result = initial
while (result.status === 'pending') {
  const approved = await confirmBookingChange(result)
  if (typeof approved !== 'boolean') break
  result = await agent.run({
    actionId: result.actionId,
    action: approved ? 'approve' : 'reject',
    context, storage,
  })
}
```

Bei einer Preisänderung erhält die nächste Vorschau eine neue Aktions-ID. Verwenden Sie die frühere Entscheidung nie erneut. Nur `result.status === 'executed'` bestätigt eine gespeicherte Änderung.

## Schreibvorgang mit unklarem Ergebnis wiederherstellen

Prüfen Sie nach einem Verbindungsabbruch Gast und Buchung erneut und nutzen Sie aktuellen Kontext. Verwenden Sie `updateBooking.restore` für ein Formular oder `agent.restore` für den Chat. Stellen Sie den gespeicherten Thread vor einem möglichen neuen Versuch wieder her.

```ts
const pending = await agent.restore(savedThreadId, { context, storage })
```

Steht eine Vorschau noch aus, verwenden Sie dieselbe Entscheidungsschleife mit dem wiederhergestellten Ergebnis. Bei `outcome_unknown` [prüfen Sie den ursprünglichen Beleg](../guides/recovery.md#verify-the-receipt), bevor Sie eine weitere Änderung anbieten.

## Vorgangsmeldung vom Chat trennen

Steht `result.status` auf `executed`, zeigen Sie eine Bestätigung an und laden Sie die Buchung erneut aus Ihrem Dienst. Wiederholen Sie bei einem Fehler nur den Lesezugriff.

## Änderung in einem vorhandenen Formular entwerfen

Hier ist `form` das Buchungsformular Ihrer App. Der Nutzer kann einen vorgeschlagenen Wert vor der Vorschau bearbeiten. Ein Modell ohne Tools füllt das Formular aus. Das Formular ruft die Funktion direkt mit den bearbeiteten Werten auf.

Verwenden Sie das Eingabeschema nur dann erneut, wenn die Validierung die bearbeitbaren Werte unverändert lässt. Andernfalls verwenden Sie ein einfaches Formularschema und wenden Sie die Transformation einmalig beim Vorschlagen der Aktion an.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two guests', {
  ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') form.fill(draft.output)
```

## Weiterführende Informationen

[Speicher und Commit-Garantien](../guides/approval.md#what-the-host-guarantees) · [Wiederherstellung](../guides/recovery.md)

[Preisberechnung](../../test/booking.ts) · [SQLite-Speicher](../../test/worker.mjs) · [Freigabe per Formular](../../test/direct.mjs) · [App-Abläufe](../../test/app-journeys.mjs)
