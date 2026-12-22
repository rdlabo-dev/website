---
title: "HTTP"
sourceRevision: 26a7412ef317111534f65ed6901fccd50298d5f267e124f4a7e18c38f4bbbf5f
---

Une seule route POST authentifiée traite une nouvelle question, une question de suivi, une décision ou une demande de récupération d’une réponse perdue. Utilisez un stockage pour rouvrir un fil entre deux requêtes.

L’application authentifie l’appelant, assure la protection CSRF et autorise l’accès à chaque fil avant de le charger. Construisez `context` côté serveur.

## TypeScript

Renvoyez une réponse Fetch depuis une route authentifiée. Avec Hono, par exemple, utilisez le contexte fourni par votre middleware.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

Sur Workers, la condition `workerd` du paquet sélectionne un import statique de Wasm. Si vous créez le bundle manuellement, activez cette condition et incluez le fichier `.wasm` importé comme module compilé.

## Python

Dans une route HTTP ASGI authentifiée, passez la requête et le contexte de l’appelant à l’agent.

```python
await agent.handle(scope, receive, send, context=context)
```

Voir l’[exemple ASGI](../../test/app_http.py) pour les réponses JSON et en streaming.

## Requêtes

Définissez `Content-Type: application/json`. Envoyez du JSON en UTF-8 de 64 Kio au maximum. Un corps plus volumineux entraîne une réponse 413. Un message invalide entraîne une réponse 400 avant le début du flux. Utilisez uniquement les champs ci-dessous et renvoyez les UUID sans les modifier. Les deux SDK suppriment les espaces aux extrémités des questions comme `String.trim()` en JavaScript et refusent les questions vides.

| Requête | Corps JSON |
| --- | --- |
| Poser une question | `{ "question": "A table for four?" }` |
| Continuer | `{ "threadId": "...", "question": "How about six?" }` |
| Restaurer | `{ "threadId": "...", "restore": true }` |
| Décider | `{ "threadId": "...", "actionId": "...", "approved": true }` |

Liez chaque décision à l’offre affichée. Les clients ne peuvent fournir ni contexte ni limites de dépenses.

## Réponses

Sans stockage, une lecture peut renvoyer uniquement la réponse et le motif de fin.

```json
{"finishReason":"completed","text":"19:00"}
```

Avec un stockage, `handle` renvoie `threadId` dès que le fil est enregistré, même pour une lecture. Envoyez cet identifiant avec la question suivante. Si le premier tour s’arrête avant la sauvegarde, omettez l’identifiant lors de la nouvelle tentative.

### En attente d’approbation

Affichez `interrupt` en entier et conservez le champ `actionId` de premier niveau pour la décision. L’[exemple ASGI](../../test/app_http.py) suivant utilise des identifiants abrégés.

```json
{
  "finishReason": "interrupted",
  "text": null,
  "threadId": "...",
  "totalTokens": 8,
  "actionId": "...",
  "interrupt": {
    "summary": "Seats?",
    "changes": { "guests": 4 },
    "expiresAt": 1797927492855
  }
}
```

### Après l’approbation

`actionStatus` indique si l’écriture a réussi. Les réponses JSON et SSE n’incluent `actionId` que si une décision est en attente.

```json
{
  "finishReason": "completed",
  "text": "Reserved 4",
  "threadId": "...",
  "totalTokens": 0,
  "actionStatus": "completed"
}
```

## Streaming

Demandez `text/event-stream` pour recevoir les événements de progression, puis un résultat. Le gestionnaire respecte les pondérations de `Accept` et choisit JSON par défaut. Si aucun format n’est accepté, il renvoie 406 avant d’exécuter l’agent.

Une déconnexion met fin à l’attente du client. Avec Fetch, une annulation avant l’envoi empêche l’écriture. Si l’exécution a déjà commencé, le serveur enregistre tout de même son reçu. [Restaurez toute écriture au résultat incertain](../concepts/recovery.md) avant de proposer une autre modification.

## Limites

Le moteur limite les questions à 16 Kio et les requêtes sérialisées au modèle à 64 Kio avant ajout des pièces jointes. Appliquez les limites de pièces jointes dans l’hôte. Voir le [contexte de la requête](context.md#limits).

L’hôte peut définir `tokenBudget` ou `token_budget` par requête. Si le fournisseur indique la consommation, le SDK la rapporte dans `totalTokens` ou `total_tokens`. Chaque génération et chaque évaluation comptent. Si un budget est configuré, la requête suivante au modèle est bloquée dès que le budget est épuisé ou que le décompte fourni est absent, négatif, fractionnaire ou hors de la plage des entiers sûrs. Une seule réponse peut dépasser le solde disponible.
