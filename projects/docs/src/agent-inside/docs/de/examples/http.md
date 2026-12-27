---
title: "Chat im Browser"
sourceRevision: 9a830b999a996a3c5bb130cc9363a2637b7c1c6fbd434bccfd6f6fe745fa7fad
---

Nutzen Sie eine authentifizierte POST-Route für Fragen, Folgefragen, Freigaben, Ablehnungen und die Wiederherstellung verlorener Antworten. Konfigurieren Sie den Thread-Speicher, damit das Gespräch über Anfragen hinweg erhalten bleibt.

- [TypeScript](../typescript/storage.md)
- [Python](../python/storage.md)

Authentifizieren Sie den Aufrufer, schützen Sie die Route vor CSRF und prüfen Sie vor dem Laden jedes Threads die Zugriffsrechte. Erstellen Sie `context` auf dem Server.

## TypeScript

Verwenden Sie die von der Hono-Middleware geprüfte Identität und den auf diesen Nutzer beschränkten Speicher. Richten Sie `agent` mit dem Verfügbarkeitstool ein. Konfigurieren Sie für Buchungsänderungen denselben Agenten mit [einem freigabepflichtigen Tool und einer Vertragsversion](../typescript/approval.md#request-approval-in-chat). Nehmen Sie Buchung und Nutzerrechte in den Typ `Context` auf.

```ts
app.post('/chat', c => {
  const context: Context = c.get('context')
  const storage = c.get('storage')
  return agent.handle(c.req.raw, { context, storage })
})
```

Bei Workers wählt die Paketbedingung `workerd` einen statischen Wasm-Import. Aktivieren Sie bei manuellem Bundling diese Bedingung und binden Sie die importierte Datei `.wasm` als kompiliertes Modul ein.

## Python

Übergeben Sie Anfrage und Aufruferkontext über eine authentifizierte ASGI-HTTP-Route an den Agenten.

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

Siehe [ASGI-Beispiel](../../test/app_http.py) für JSON- und Streaming-Antworten.

## Anfrage senden

Senden Sie JSON vom Browser an dieselbe Route `/chat`. Bei erfolgreicher HTTP-Anfrage liefert `send()` das Ergebnis unverändert. Der Aufrufer entscheidet, ob er eine Antwort anzeigt oder eine Entscheidung anfordert. Ergänzen Sie die CSRF-Schutzheader Ihrer App.

```js
class ChatHttpError extends Error {
  constructor(status) {
    super('Chat request failed (' + status + ')')
    this.status = status
  }
}

async function send(body, signal) {
  const response = await fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) {
    throw new ChatHttpError(response.status)
  }
  return response.json()
}
```

## Eine Frage stellen

Lassen Sie die Thread-ID bei der ersten Frage normalerweise weg. Wenn Sie [eine verlorene erste Antwort wiederherstellen](../reference/http.md#requests) möchten, erzeugen und speichern Sie vor dem Senden eine UUID und übergeben Sie sie als `newThreadId`. Speichern Sie nach Erhalt der Antwort `threadId` zusammen mit dem aktuellen Gespräch.

```js
const first = await send({ question: 'Can you seat four tonight?' })
if (first.status === 'completed') {
  console.log(first.output) // Wir haben Tische um 19:00 und 20:00 Uhr.
}
```

### Gespräch fortsetzen

Senden Sie bei jeder Folgefrage dieselbe ID. Lassen Sie sie für ein neues Gespräch wieder weg.

```js
if (first.status === 'completed' && first.threadId) {
  const next = await send({ question: 'What about six?', threadId: first.threadId })
  if (next.status === 'completed') {
    console.log(next.output) // Wir haben einen Tisch um 20:00 Uhr.
  }
}
```

## Einen Vorschlag freigeben oder ablehnen

Eine Buchungsänderung liefert zunächst einen Vorschlag mit Status `pending`. Fragen Sie auf der Buchungsseite die Entscheidung per Browserdialog ab. Schließt der Nutzer den Dialog oder gibt etwas anderes als „approve“ oder „reject“ ein, sendet der Browser nichts.

```js
function askDecision(offer) {
  const text = [
    offer.summary,
    JSON.stringify(offer.changes, null, 2),
    ...(offer.warnings ?? []),
    'Expires at ' + new Date(offer.expiresAt).toLocaleString(),
    'Type "approve" or "reject".',
  ].join('\n')
  const answer = window.prompt(text)
  if (answer === 'approve') {
    return 'approve'
  }
  if (answer === 'reject') {
    return 'reject'
  }
}
```

Senden Sie die ID des angezeigten Vorschlags. Bei geändertem Preis und erneutem Status `pending` zeigen Sie den aktualisierten Vorschlag und bitten um eine neue Entscheidung.

```js
async function review(reply) {
  while (reply.status === 'pending') {
    const action = askDecision(reply)
    if (!action) {
      return reply
    }
    const { threadId, actionId } = reply
    try {
      reply = await send({ actionId, action })
    } catch (error) {
      if (error instanceof ChatHttpError && error.status < 500) {
        throw error
      }
      return checkDecision(threadId, actionId)
    }
    if (reply.status === 'outcome_unknown') {
      return checkDecision(threadId, actionId)
    }
  }
  return reply
}
```

## Verlorene Antwort wiederherstellen

Öffnen Sie nach HTTP 409 das Gespräch erneut und prüfen Sie nach HTTP 403 die Rechte. Senden Sie die Entscheidung in keinem Fall erneut. Bleibt das Ergebnis nach Verbindungsabbruch oder Serverfehler unklar, prüft `checkDecision()` den ursprünglichen Vorgang anhand der vor dem Senden erfassten Thread-ID. Speichern Sie Thread- und Vorschlags-ID in der Nutzersitzung zur Wiederherstellung nach dem Schließen der Seite.

```js
async function checkDecision(threadId, actionId) {
  const saved = await send({ threadId, restore: true })
  if (saved?.status === 'pending') {
    return saved
  }
  const finalStates = ['executed', 'rejected', 'not_executed']
  if (saved?.actionId === actionId && finalStates.includes(saved.status)) {
    return saved
  }
  throw new Error('Check the original operation with the booking service.')
}
```

Ist der wiederhergestellte Vorschlag offen, zeigen Sie „Vorschlag öffnen“ als Schaltfläche. Übergeben Sie den Vorschlag erst nach deren Auswahl an `review()`. Bleibt das Ergebnis unbekannt oder gehört es zu einem anderen Vorschlag, suchen Sie im Buchungsdienst den Beleg anhand der ursprünglichen Vorschlags-ID. Senden Sie die Entscheidung nicht erneut.

Fordern Sie mit diesen Funktionen eine Buchungsänderung an.

```js
const offer = await send({ question: 'Change my booking to four guests.' })
const result = await review(offer)
if (result.status === 'executed') {
  console.log('Booking updated.', result.output)
} else if (result.status === 'rejected' || result.status === 'not_executed') {
  console.log('Booking unchanged.', result.output)
} else if (result.status === 'pending') {
  console.log('Waiting for approval.', result.summary)
} else if (result.status === 'completed') {
  console.log(result.output)
}
```

Nur `executed` bestätigt die Buchungsänderung. Beim Schließen des Dialogs behält der Vorschlag den Status `pending`.

## Abbruchschaltfläche hinzufügen

Ersetzen Sie das Folgefragebeispiel durch den folgenden Code. Erstellen Sie pro Frage einen `AbortController` und übergeben Sie dessen `signal` als zweites Argument an `send()`.

```html
<button type="button" id="cancel">Cancel</button>
```

```js
const controller = new AbortController()
const cancel = document.querySelector('#cancel')
const abort = () => controller.abort()
cancel.addEventListener('click', abort)

try {
  if (first.status !== 'completed' || !first.threadId) {
    throw new Error('Check the first answer and thread ID.')
  }
  const followUp = await send({ question: 'What about six?', threadId: first.threadId }, controller.signal)
  if (followUp.status === 'completed') {
    console.log(followUp.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error.name !== 'AbortError') {
    throw error
  }
  console.log('Stopped waiting for the answer.')
} finally {
  cancel.removeEventListener('click', abort)
}
```

Ein gestarteter Schreibvorgang auf dem Server läuft auch dann weiter, wenn der Browser nicht mehr zuhört. Bleibt das Ergebnis einer Buchungsänderung oder eines anderen Schreibvorgangs unklar, [prüfen Sie den ursprünglichen Vorgang](../reference/errors.md#when-the-outcome-is-unknown) vor einem weiteren Versuch.

[Anfragen, Antworten, Streaming und Grenzen](../reference/http.md)
