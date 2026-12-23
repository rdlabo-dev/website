---
title: "TypeScript · Schnellstart"
sourceRevision: 8766da47b79e2deb65986acfd7d67f1518c33e31e390700dd95ee0b4f965882e
---

Definieren Sie ein Tool einmal und rufen Sie es direkt, über einen Chatagenten oder über einen MCP-Server auf. Alle drei Wege nutzen dieselbe Berechtigungsprüfung und dieselben Freigaberegeln.

## 1. Ein Tool erstellen

`tool()` macht aus einem App-Vorgang eine aufrufbare Funktion. Das SDK prüft die Argumente anhand von `inputSchema`, ruft `execute` auf und prüft das Ergebnis anhand von `outputSchema`.

Hier berechnet ein Restaurant `$50` pro Gast. Das Beispiel ändert eine Buchung im Arbeitsspeicher ohne Modell oder API-Schlüssel von zwei auf vier Gäste.

```sh
npm install @agent-inside/core zod
```

<!-- quickstart ts -->

```ts
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const booking = { guests: 2 }
const total = (guests: number) => guests * 50

const updateBooking = tool({
  id: 'booking.update',
  description: 'Change the number of guests on my booking',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.string(),
  execute({ guests }) {
    booking.guests = guests
    return '$' + total(guests)
  },
})

const result = await updateBooking({ guests: 4 })
console.log(result) // $200
```

Der Aufruf von `updateBooking` ändert die Buchung sofort und liefert `$200`. Die nächsten beiden Schritte ergänzen eine Berechtigungsprüfung und die Möglichkeit zur Preiskontrolle.

## 2. Zugriff mit `enabled` steuern

Mit `enabled` legen Sie fest, wer ein Tool ausführen darf. Beim Aufruf kann Ihre App die ID oder Rechte des angemeldeten Nutzers in `context` übergeben. Das SDK ruft `enabled` mit diesem Kontext auf.

```diff
  const updateBooking = tool({
    id: 'booking.update',
+   enabled: (guest: { canChange: boolean }) => guest.canChange,
    description: 'Change the number of guests on my booking',
```

Geben Sie `true` zum Zulassen oder `false` zum Ablehnen des Aufrufs zurück. Hier hat die App die Berechtigung des Gastes bereits geprüft und in `context.canChange` gespeichert.

```diff
- const result = await updateBooking({ guests: 4 })
+ const result = await updateBooking({ guests: 4 }, { context })
```

Ist `canChange` gleich `false`, löst der direkte Aufruf vor der Buchungsänderung `Error: Access denied` aus.

## 3. Änderung in der Vorschau anzeigen

Auch ein zur Änderung berechtigter Gast möchte vielleicht den Preis prüfen. Ergänzen Sie `preview`, damit die Änderung auf seine Freigabe wartet.

```diff
    enabled: (guest: { canChange: boolean }) => guest.canChange,
+   preview: ({ guests }) => ({
+     revision: String(booking.guests),
+     summary: 'Change my booking?',
+     changes: { guests, total: total(guests) },
+   }),
    description: 'Change the number of guests on my booking',
```

Geben Sie zur Prüfung durch den Gast eine kurze `summary` und die vorgeschlagenen `changes` zurück. Das SDK erkennt Buchungsänderungen anhand der privaten `revision`. Hier kann sich nur die Gästezahl ändern. Jedes folgende Beispiel beginnt mit der ursprünglichen Buchung für zwei.

| | Aktuell | Vorgeschlagen |
| --- | ---: | ---: |
| Gäste | 2 | 4 |
| Gesamt | $100 | $200 |

Nehmen Sie bei einer echten Buchung alle angebotsrelevanten Bedingungen in die Revision auf. [Prüfen Sie diese beim Speichern erneut](approval.md#define-an-action) und schreiben Sie höchstens einmal pro Aktions-ID.

## 4. Das Tool direkt aufrufen

Ein Formular kann die Gästezahl direkt an `updateBooking` übergeben. Bei aktiviertem `preview` verwendet das SDK einen [auf diesen Gast beschränkten `storage`](approval.md#thread-storage), um das Angebot bis zur Entscheidung zu speichern.

```ts
const result = await updateBooking({ guests: 4 }, { context, storage })
```

Steht `result.status` auf `pending`, gilt die Buchung weiterhin für zwei Personen. Zeigen Sie `result.summary`, `result.changes`, etwaige Warnungen und die Ablaufzeit an. Wählt der Gast „Genehmigen“, übergeben Sie die `actionId` des angezeigten Angebots derselben Funktion.

```ts
if (result.status === 'pending') {
  const next = await updateBooking({
    actionId: result.actionId, action: 'approve', context, storage,
  })
}
```

Verwenden Sie bei Ablehnung `reject`. Steht `next.status` wieder auf `pending`, zeigen Sie das neue Angebot und warten Sie auf eine neue Entscheidung mit der neuen `actionId`. Nur `executed` bestätigt die Änderung.

## 5. Das Tool im Chat verwenden

Registrieren Sie `updateBooking` in `tools`, damit das [Chatmodell](agent.md) aus einer Nachricht eine Gästezahl vorschlagen kann. Ihre App liefert weiterhin `context` und `storage`. Verwenden Sie beim erneuten Öffnen gespeicherter Angebote dieselbe `version`.

```ts
import { createAgent } from '@agent-inside/core'

const agent = createAgent({ model, tools: { updateBooking }, version: 'booking-v1' })
const result = await agent.run('Change my booking to four.', { context, storage })
```

[Im Playground ausprobieren](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval). Wählen Sie beim Angebot über `$200` „Genehmigen“. Die Demo erhöht den Preis auf `$220`, kurz bevor das SDK das Angebot erneut prüft.

Tool und Argumente bleiben unverändert. Der neue Preis braucht eine Freigabe, da der Gast `$200` zugestimmt hat. Die Zahl der Schreibvorgänge bleibt bei 0, bis der Gast „Genehmigen $220“ wählt.

## 6. Das Tool über MCP anbieten

Registrieren Sie dasselbe Tool auf einem [MCP-Server](mcp.md#approve-a-change-in-the-host), damit ein Client eine Buchungsänderung anfordern kann. Der Client liefert die Gästezahl. Ihre App behält die Kontrolle über die Freigabe.

```ts
import { createMcpServer } from '@agent-inside/mcp'

const server = createMcpServer({
  name: 'restaurant', version: 'booking-v1',
  tools: { updateBooking },
  storage: storageFor,
  async approve({ context, ...offer }) {
    return confirmBookingChange(offer, context)
  },
})
```

Übergeben Sie den `context` des Aufrufers an `server.handle`. In Ihrer App wählt `storageFor` dessen Speicher und `confirmBookingChange` bittet den Gast um Freigabe oder Ablehnung.

[Tooloptionen](tools.md) · [Freigabe und Speicher](approval.md) · [Unterstützte Laufzeitumgebungen](../README.md#runtime-support)
