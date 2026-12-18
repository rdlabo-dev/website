---
title: "Afficher une carte d’approbation"
sourceRevision: e86a715302a73808c7a7e3261c5f750a52d062c6a98d8629d2f8421aa47788b7
---

Utilisez le [contrôleur du navigateur](../../examples/typescript/approval-chat.mjs) avec [l’action de réservation](confirmation.md). Il conserve une conversation en mémoire. Créez un nouveau contrôleur lorsque l’utilisateur connecté ou la conversation change.

```js
import { createApprovalChat } from './approval-chat.mjs';

const chat = createApprovalChat({ chatEndpoint: '/chat', resumeEndpoint: '/resume' });
const unsubscribe = chat.subscribe(() => render(chat.getSnapshot()));
await chat.send('Change my booking to three guests.');
```

Affichez `messages` en tant que texte et `stage` en tant que progrès. Activez uniquement l'entrée de chat dans `idle`. Dans `awaiting_approval`, affichez le résumé, chaque modification, les avertissements et l'expiration.

```js
function showCard({ interrupt }) {
  const { interruptId } = interrupt;
  renderCard(interrupt, {
    approve: () => chat.decide(interruptId, true),
    decline: () => chat.decide(interruptId, false),
  });
}
```

Effacer la carte pendant la reprise. Un prix modifié produit une nouvelle carte et nécessite un autre clic. Dans `error`, stop et [vérifier le résultat](confirmation.md#reconcile-an-uncertain-write) avant de continuer. Appelez `unsubscribe()` lorsque la vue se ferme.

## Connecter les points de terminaison

Utilisez votre wrapper d'extraction authentifié existant, y compris la protection CSRF, pour les deux paramètres. Passez-le comme `fetch` au contrôleur.

- `/chat` accepte `{ message }`. Gardez l'ID du thread dans le [session serveur](http.md) authentifié et retournez `runStreamed(...).toResponse()`.
- `/resume` accepte exactement `{ threadId, interruptId, approved }`. Validez le corps, joignez le thread à cette session et résolvez le principal courant sur le serveur. Appelez `agent.resumeThread(threadId, { principal })`, puis retournez `(await thread.resume({ interruptId, approved })).toResponse()` en tant que JSON.

## S’abonner dans l’interface

- Réagir : `useSyncExternalStore(chat.subscribe, chat.getSnapshot)`
- Vue: `const state = shallowRef(chat.getSnapshot()); onScopeDispose(chat.subscribe(() => { state.value = chat.getSnapshot(); }));`
- Angulaire: `const state = signal(chat.getSnapshot()); destroyRef.onDestroy(chat.subscribe(() => state.set(chat.getSnapshot())));`
