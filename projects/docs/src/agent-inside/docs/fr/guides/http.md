---
title: "Chat via HTTP"
sourceRevision: 1d29d093f5a4c648c1846a2acbb6c91990e162ada15a698c81412e6a83a5e960
---

Une seule route POST authentifiée traite les nouvelles questions, les questions de suivi, les décisions et les demandes de récupération d’une réponse perdue. Pour poursuivre une conversation sur plusieurs requêtes, configurez le stockage des fils en [TypeScript](../typescript/approval.md#thread-storage) ou en [Python](../python/approval.md#thread-storage).

L’application authentifie l’appelant, assure la protection CSRF et autorise l’accès à chaque fil avant de le charger. Construisez `context` côté serveur.

## TypeScript

Renvoyez une réponse Fetch depuis une route authentifiée. Avec Hono, par exemple, utilisez le contexte fourni par votre middleware.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context') }))
```

Pour les réponses JSON, si la requête Fetch est annulée avant ou pendant la répartition, sa promesse peut être rejetée avec le motif du signal. Restaurez toute action en attente avant de réessayer une écriture.

Sur Workers, la condition `workerd` du paquet sélectionne un import statique de Wasm. Si vous créez le bundle manuellement, activez cette condition et incluez le fichier `.wasm` importé comme module compilé.

## Python

Dans une route HTTP ASGI authentifiée, passez la requête et le contexte de l’appelant à l’agent.

```python
await agent.handle(scope, receive, send, context=context)
```

Voir l’[exemple ASGI](../../test/app_http.py) pour les réponses JSON et en streaming.

## Requêtes

Définissez `Content-Type: application/json`. Envoyez du JSON en UTF-8 dans la limite de 64 Kio. Utilisez uniquement les champs ci-dessous et renvoyez les UUID sans les modifier. Les deux SDK retirent les espaces en début et fin de question comme `String.trim()` en JavaScript et refusent les questions vides.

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

## Codes d’état HTTP

Vérifiez `finishReason` même en cas de réponse HTTP 200. Un tour peut être suspendu en attente d’approbation ou se terminer par une erreur. Les requêtes sont contrôlées avant le début de la diffusion.

| État | Signification | Formats concernés |
| --- | --- | --- |
| 400 | JSON ou champs du message invalides, y compris une question vide | JSON et SSE |
| 405 | Méthode autre que POST | JSON et SSE |
| 406 | `Accept` n’autorise ni JSON ni SSE | JSON et SSE |
| 409 | `thread_conflict` | JSON |
| 413 | Corps de plus de 64 Kio | JSON et SSE |
| 415 | `Content-Type` non pris en charge | JSON et SSE |
| 429 | Limite du moteur (`limit`) | JSON |
| 500 | Échec non intercepté lors de la répartition de la requête | JSON |

Dans ce tableau, seuls les codes 409 et 429 incluent un corps JSON. Les autres erreurs ont un corps vide.

## Streaming

Envoyez `Accept: text/event-stream` pour recevoir la progression et la réponse finale. Le gestionnaire respecte les pondérations de `Accept` et utilise JSON par défaut. Voici un exemple d’échange simple.

```text
event: progress
data: "generate"

event: result
data: {"finishReason":"completed","text":"19:00"}
```

Une fois la diffusion commencée, le code reste 200. Lisez `finishReason` dans l’événement `result` pour détecter `thread_conflict` ou `limit`. En cas d’échec non intercepté lors de la répartition, le gestionnaire émet `error` avec `{"finishReason":"error"}` au lieu de `result`.

Une déconnexion met fin à l’attente du client. Avec Fetch et ASGI, une annulation avant l’envoi empêche l’écriture. Une fois l’exécution commencée, le serveur poursuit le traitement jusqu’à l’enregistrement du reçu. L’arrêt du processus ou une défaillance du stockage peuvent encore laisser le résultat incertain. [Restaurez l’écriture au résultat incertain](recovery.md) avant de proposer une autre modification.

## Limites

Le moteur limite les questions à 16 Kio et les requêtes sérialisées au modèle à 64 Kio avant ajout des pièces jointes. Appliquez les limites de pièces jointes dans l’hôte. Voir le [contexte de la requête](context.md#limits).

L’hôte peut définir `tokenBudget` ou `token_budget` par requête. Dans les deux langages, les réponses HTTP utilisent `totalTokens` lorsque la consommation est disponible. Chaque génération et chaque évaluation compte. Si un budget est défini, la requête suivante au modèle est bloquée dès qu’il est épuisé ou si le fournisseur ne communique pas le nombre de jetons ou indique une valeur négative, fractionnaire ou hors de la plage des entiers sûrs. Une seule réponse peut dépasser le solde disponible.
