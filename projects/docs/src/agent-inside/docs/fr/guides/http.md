---
title: "HTTP"
sourceRevision: bc950d3d0e9db92380f61fb0f3212a8988eb9b5d3f18b35e9f662303d09dd04c
---

Utilisez une seule route POST authentifiée. En TypeScript, renvoyez `agent.handle(request, { context })`. En Python, attendez le résultat de `agent.handle(scope, receive, send, context=context)` avec await dans une route HTTP ASGI. Avant de charger un fil, vérifiez les droits du propriétaire actuel dans le stockage à portée limitée. L’hôte gère l’authentification et la protection CSRF. Pour rouvrir un fil entre deux requêtes, un stockage est nécessaire.

## TypeScript

Dans une application Hono sur Workers, montez l’agent dans la route authentifiée avec `app.post('/chat', c => agent.handle(c.req.raw))`. La condition `workerd` du paquet sélectionne un import statique de Wasm. Si vous créez le bundle manuellement, activez cette condition et incluez le fichier `.wasm` importé comme module compilé.

## Python

Voir l’[exemple ASGI](../../test/app_http.py) pour les réponses JSON et en streaming.

## Requêtes

Envoyez du JSON en UTF-8 de 64 Kio au maximum. Un corps plus volumineux entraîne une réponse 413. Un message invalide entraîne une réponse 400 avant le début du flux. Utilisez uniquement les champs ci-dessous et renvoyez les UUID sans les modifier. Les deux SDK suppriment les espaces aux extrémités des questions comme `String.trim()` en JavaScript et refusent les questions vides.

| Requête | Corps JSON |
| --- | --- |
| Poser une question | `{ "question": "A table for four?" }` |
| Continuer | `{ "threadId": "...", "question": "How about six?" }` |
| Restaurer | `{ "threadId": "...", "restore": true }` |
| Décider | `{ "threadId": "...", "actionId": "...", "approved": true }` |

Utilisez la valeur `threadId` renvoyée. Si la première requête s’arrête avant toute sauvegarde, réessayez sans identifiant. En JSON et SSE, l’identifiant d’action figure à la racine uniquement si une interruption est en attente. Liez la décision à l’offre affichée. Les clients ne peuvent fournir ni contexte ni limites de dépenses.

## Streaming

Demandez `text/event-stream` pour recevoir la progression, puis le résultat. Le gestionnaire respecte les pondérations de `Accept`, choisit JSON par défaut et renvoie 406 avant l’exécution de l’agent si aucun format n’est accepté. Une déconnexion met fin à l’attente de la réponse. Avec Fetch, une annulation avant l’envoi empêche l’écriture. Si l’exécution a déjà commencé, le serveur enregistre tout de même son reçu. Restaurez toujours une écriture au résultat incertain avant de proposer une autre modification.

## Limites

Rust limite les questions à 16 Kio et les requêtes sérialisées au modèle à 64 Kio avant ajout des pièces jointes. Appliquez les limites de pièces jointes dans l’hôte. Voir les [modèles](../README.md#models-and-structured-output).

L’hôte peut définir `tokenBudget` ou `token_budget` par requête. Si le fournisseur indique la consommation, le SDK la rapporte dans `totalTokens` ou `total_tokens`. Chaque génération et chaque évaluation comptent. Si un budget est configuré, la requête suivante au modèle est bloquée dès que le budget est épuisé ou que le décompte fourni est absent, négatif, fractionnaire ou hors de la plage des entiers sûrs. Une seule réponse peut dépasser le solde disponible.
