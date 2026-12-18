---
title: "Eine Freigabekarte anzeigen"
sourceRevision: e86a715302a73808c7a7e3261c5f750a52d062c6a98d8629d2f8421aa47788b7
---

Verwenden Sie den [Browser-Controller](../../examples/typescript/approval-chat.mjs) mit der [Buchungsaktion](confirmation.md). Er hält ein Gespräch im Arbeitsspeicher. Erstellen Sie einen neuen Controller, wenn der angemeldete Benutzer oder das Gespräch wechselt.

```js
import { createApprovalChat } from './approval-chat.mjs';

const chat = createApprovalChat({ chatEndpoint: '/chat', resumeEndpoint: '/resume' });
const unsubscribe = chat.subscribe(() => render(chat.getSnapshot()));
await chat.send('Change my booking to three guests.');
```

Zeigen Sie `messages` als Text und `stage` als Fortschritt. Aktivieren Sie nur Chat-Eingaben in `idle`. Zeigen Sie in `awaiting_approval` die Zusammenfassung, alle Änderungen, Warnungen und den Ablauf an. Binden Sie jeden Button an die ID der Karte, die der Benutzer tatsächlich gesehen hat.

```js
function showCard({ interrupt }) {
  const { interruptId } = interrupt;
  renderCard(interrupt, {
    approve: () => chat.decide(interruptId, true),
    decline: () => chat.decide(interruptId, false),
  });
}
```

Löschen Sie die Karte während der Wiederaufnahme. Ein geänderter Preis erzeugt eine neue Karte und erfordert einen weiteren Klick. In `error`, Stop und [Überprüfen Sie das Ergebnis](confirmation.md#reconcile-an-uncertain-write), bevor Sie fortfahren. Rufen Sie `unsubscribe()` auf, wenn die Ansicht geschlossen wird.

## Endpunkte verbinden

Verwenden Sie Ihren vorhandenen authentifizierten Fetch-Wrapper, einschließlich CSRF-Schutz, für beide Endpunkte. Geben Sie es als `fetch` an den Controller weiter.

- `/chat` akzeptiert `{ message }`. Bewahren Sie die Thread-ID im authentifizierten [Serversitzung](http.md) auf und geben Sie `runStreamed(...).toResponse()` zurück.
- `/resume` akzeptiert genau `{ threadId, interruptId, approved }`. Validieren Sie den Körper, passen Sie den Thread mit dieser Sitzung an und lösen Sie den aktuellen Prinzipal auf dem Server auf. Rufen Sie `agent.resumeThread(threadId, { principal })` an und geben Sie `(await thread.resume({ interruptId, approved })).toResponse()` als JSON zurück. Senden Sie keinen Modelltext oder Tool-Argumente als Genehmigung.

## Änderungen in der Benutzeroberfläche abonnieren

- React: `useSyncExternalStore(chat.subscribe, chat.getSnapshot)`
- Vue: `const state = shallowRef(chat.getSnapshot()); onScopeDispose(chat.subscribe(() => { state.value = chat.getSnapshot(); }));`
- Angular: `const state = signal(chat.getSnapshot()); destroyRef.onDestroy(chat.subscribe(() => state.set(chat.getSnapshot())));`
