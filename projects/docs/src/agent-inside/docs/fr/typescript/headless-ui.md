---
title: "Afficher une carte d’approbation"
sourceRevision: d4eaceae1a7c47fefc6b60550f73bffe51bca8b2df7ebf26cbcb9d6f1be00d73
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

- `/chat` accepte `{ message }`. Gardez l’identifiant du fil dans la [session serveur](http.md) authentifiée et renvoyez `runStreamed(...).toResponse()`.
- `/resume` accepte exactement `{ threadId, interruptId, approved }`. Validez le corps, vérifiez que le fil correspond à cette session et déterminez la portée et le contexte actuels sur le serveur. Appelez `agent.resumeThread(threadId, { scope })` puis renvoyez `(await thread.resume({ interruptId, approved }, { context })).toResponse()` en JSON. N’envoyez ni texte du modèle ni arguments d’outils comme approbation.

## S’abonner dans l’interface

- Réagir : `useSyncExternalStore(chat.subscribe, chat.getSnapshot)`
- Vue: `const state = shallowRef(chat.getSnapshot()); onScopeDispose(chat.subscribe(() => { state.value = chat.getSnapshot(); }));`
- Angulaire: `const state = signal(chat.getSnapshot()); destroyRef.onDestroy(chat.subscribe(() => state.set(chat.getSnapshot())));`
