---
title: "Chat via HTTP"
sourceRevision: 82b41ecaf226aa7b51235e87c88ae7a98c484900bbe1091498ab70a561702a74
---

Une seule route POST authentifiée traite les nouvelles questions, les questions de suivi, les décisions et les demandes de récupération d’une réponse perdue. Pour poursuivre une conversation sur plusieurs requêtes, configurez le stockage des fils en [TypeScript](../typescript/approval.md#thread-storage) ou en [Python](../python/approval.md#thread-storage).

L’application authentifie l’appelant, assure la protection CSRF et autorise l’accès à chaque fil avant de le charger. Construisez `context` côté serveur.

## TypeScript

Renvoyez une réponse Fetch depuis une route authentifiée. Avec Hono, par exemple, utilisez le contexte fourni par votre middleware.

```ts
app.post('/chat', c => agent.handle(c.req.raw, { context: c.get('context'), storage: c.get('storage') }))
```

Pour les réponses JSON, si la requête Fetch est annulée avant ou pendant la répartition, sa promesse peut être rejetée avec le motif du signal. Restaurez toute action en attente avant de réessayer une écriture.

Sur Workers, la condition `workerd` du paquet sélectionne un import statique de Wasm. Si vous créez le bundle manuellement, activez cette condition et incluez le fichier `.wasm` importé comme module compilé.

## Python

Dans une route HTTP ASGI authentifiée, passez la requête et le contexte de l’appelant à l’agent.

```python
await agent.handle(scope, receive, send, context=context, storage=storage)
```

Voir l’[exemple ASGI](../../test/app_http.py) pour les réponses JSON et en streaming.

## Requêtes

Définissez `Content-Type: application/json`. Envoyez au plus 64 Kio de JSON en UTF-8. Utilisez uniquement les champs ci-dessous et renvoyez les identifiants tels quels. Les deux SDK suppriment les espaces en début et fin de question comme `String.trim()` en JavaScript et refusent les questions vides.

| Requête | Corps JSON |
| --- | --- |
| Poser une question | `{ "question": "A table for four?" }` |
| Continuer | `{ "threadId": "...", "question": "How about six?" }` |
| Restaurer | `{ "threadId": "...", "restore": true }` |
| Approuver | `{ "actionId": "...", "action": "approve" }` |
| Refuser | `{ "actionId": "...", "action": "reject" }` |

Utilisez l’identifiant de l’offre affichée comme `actionId`. Après un choix explicite, définissez `action` sur `"approve"` ou `"reject"`. Les clients ne peuvent fournir ni contexte ni plafond de dépenses.

## Réponses

Sans stockage, une lecture réussie renvoie `status` et la réponse dans `output`.

```json
{"status":"completed","output":"19:00"}
```

Avec stockage, `handle` renvoie `threadId` dès l’enregistrement du fil, même en lecture. Envoyez cet UUID avec les questions suivantes. Si le premier tour s’arrête avant l’enregistrement, réessayez sans identifiant.

Utilisez `restore` avec le même UUID pour récupérer une offre ou un reçu avec un agent doté d’actions. Un agent en lecture seule refuse la restauration avec `thread_conflict`. Si `threadId` n’est pas un UUID, le serveur renvoie HTTP 400 avant le début du flux.

### En attente d’approbation

Si `status` vaut `pending`, affichez le résumé, les modifications, les avertissements éventuels et l’échéance. Conservez l’`actionId` affiché pour la décision. Cet [exemple ASGI](../../test/app_http.py) abrège les identifiants.

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Seats?",
  "changes": { "guests": 4 },
  "warnings": ["Non-refundable"],
  "expiresAt": 1797927492855
}
```

### Après l’approbation

Seul `executed` confirme l’écriture. Un refus renvoie `rejected`, une absence d’écriture confirmée renvoie `not_executed`. La restauration d’un fil valide sans action en cours renvoie la valeur JSON `null`. Pour `outcome_unknown`, vérifiez le reçu d’origine avant de réessayer. JSON et SSE incluent `actionId` dans les offres en attente et les reçus restaurés. Comparez-le à l’identifiant envoyé si une réponse s’est perdue.

```json
{
  "status": "executed",
  "output": "Reserved 4",
  "threadId": "..."
}
```

## Codes d’état HTTP

Avec HTTP 200, consultez `status` pour distinguer réponses, offres et reçus. La vérification de la requête précède le début du flux.

| État | Signification | Formats concernés |
| --- | --- | --- |
| 400 | JSON ou champs du message invalides, y compris une question vide | JSON et SSE |
| 405 | Méthode autre que POST | JSON et SSE |
| 406 | `Accept` n’autorise ni JSON ni SSE | JSON et SSE |
| 409 | `thread_conflict` | JSON |
| 413 | Corps de plus de 64 Kio | JSON et SSE |
| 415 | `Content-Type` non pris en charge | JSON et SSE |
| 422 | `limit` ou `max_steps` | JSON |
| 500 | Échec du tour ou de l’envoi | JSON |

Pour le code 422, ajustez la requête ou le budget avant de réessayer. Le tour a atteint une limite de traitement. Attendre la réinitialisation d’un quota de requêtes ne résoudra rien. Un corps de requête de plus de 64 Kio renvoie toujours 413 avant le début du tour.

Un [tour interrompu](recovery.md#stopped-turns) renvoie un objet JSON, par exemple `{"error":"thread_conflict"}`, `{"error":"limit","limitReason":"token_budget"}`, `{"error":"max_steps"}` ou `{"error":"error"}`. Pour `limit`, `limitReason` peut valoir `request_size` ou `token_budget` ou être absent. Une réponse 500 omet les détails internes. Les erreurs de requête comme 400 et 413 ont un corps vide.

## Streaming

Envoyez `Accept: text/event-stream` pour recevoir la progression et la réponse finale. Le gestionnaire respecte les pondérations de `Accept` et utilise JSON par défaut. Voici un exemple d’échange simple.

```text
event: progress
data: "generate"

event: result
data: {"status":"completed","output":"19:00"}
```

Une fois le flux lancé, le statut HTTP reste à 200. Gérez les deux événements de fin. En cas de succès, `result` contient le même JSON que ci-dessus. Un événement `error` contient le même objet d’erreur que la réponse JSON, y compris le motif de limitation si disponible.

Une déconnexion met fin à l’attente du client. Avec Fetch et ASGI, une annulation avant l’envoi empêche l’écriture. Une fois l’exécution commencée, le serveur poursuit le traitement jusqu’à l’enregistrement du reçu. L’arrêt du processus ou une défaillance du stockage peuvent encore laisser le résultat incertain. [Restaurez l’écriture au résultat incertain](recovery.md) avant de proposer une autre modification.

## Limites

Avant ajout des pièces jointes, le moteur limite les questions à 16 Kio et les requêtes sérialisées au modèle à 64 Kio. Limitez les pièces jointes côté hôte. Consultez le [journal des tours](context.md#limits) pour les limites et les décomptes de jetons.

L’hôte peut fixer `tokenBudget` ou `token_budget` par requête. Chaque génération et vérification compte. Si un budget est fixé, la prochaine requête au modèle est bloquée quand il est épuisé ou si le fournisseur omet le décompte de jetons ou renvoie une valeur négative, fractionnaire ou hors de la plage des entiers sûrs. Une réponse peut dépasser le budget restant.
