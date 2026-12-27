---
title: "Protocole HTTP"
sourceRevision: 407488e2ee750555dc60153985d789765970e6a07628767997d6bfe452d293fe
---

[Configurer une route](../examples/http.md)

## Requêtes

Définissez `Content-Type: application/json`. Envoyez au plus 64 Kio de JSON en UTF-8. Utilisez uniquement les champs ci-dessous et renvoyez les identifiants tels quels. Les deux SDK suppriment les espaces en début et fin de question comme `String.trim()` en JavaScript et refusent les questions vides.

| Requête | Corps JSON |
| --- | --- |
| Question | `{ "question": "Do you have a table for four?" }` |
| Première question avec un UUID généré par l’appelant | `{ "question": "Do you have a table for four?", "newThreadId": "00000000-0000-4000-8000-000000000001" }` |
| Question de suivi | `{ "threadId": "...", "question": "What about six?" }` |
| Restauration | `{ "threadId": "...", "restore": true }` |
| Approuver | `{ "actionId": "...", "action": "approve" }` |
| Refuser | `{ "actionId": "...", "action": "reject" }` |

Utilisez l’identifiant de la proposition affichée comme `actionId`. Définissez `action` sur `"approve"` ou `"reject"` après un choix explicite. Les clients ne peuvent fournir ni contexte ni plafonds de dépenses.

Pour pouvoir récupérer une première réponse perdue en JSON ou SSE, enregistrez durablement un nouvel UUID avant d’envoyer la question avec `newThreadId`. Cela nécessite un stockage limité au périmètre de l’appelant. Seule une question peut inclure ce champ. Le combiner avec `threadId` ou envoyer un UUID invalide entraîne une réponse HTTP 400 avant le début du flux.

Si la réponse se perd, envoyez `{ "threadId": "...", "restore": true }` avec cet UUID. Vérifiez la question enregistrée et tout reçu éventuel. Une seconde tentative de création avec le même identifiant enregistré renvoie HTTP 409 ou une erreur SSE `thread_conflict`. Une consultation peut provoquer un conflit si la première requête est encore en cours. Vérifiez toute écriture éventuelle avant de réessayer.

## Réponses

Sans stockage, une lecture réussie renvoie `status` et la réponse dans `output`.

```json
{"status":"completed","output":"19:00"}
```

Si le stockage est activé, `handle` renvoie `threadId` dès l’enregistrement du fil, même pour les lectures. Envoyez cet UUID avec les questions suivantes.

Envoyez `restore: true` avec le même UUID pour rouvrir une conversation enregistrée, même avec un agent en lecture seule. Autorisez l’accès à la conversation avant de sélectionner le stockage. L’appelant reçoit les messages conservés de l’utilisateur et les réponses de l’assistant en JSON comme en SSE. Si `threadId` n’est pas un UUID, le serveur renvoie HTTP 400 avant le début du flux.

```json
{
  "threadId": "00000000-0000-4000-8000-000000000001",
  "status": "completed",
  "output": "19:00",
  "history": [
    { "role": "user", "content": "What times are available?" },
    { "role": "assistant", "content": "19:00" }
  ]
}
```

Seule la restauration inclut `history`. Consultez [les données conservées](context.md#conversation-history) avant d’afficher les messages. Une sortie restaurée peut déjà figurer comme dernier message de l’assistant.

### Approbation en attente

Si `status` vaut `pending`, affichez le résumé, les modifications, les avertissements éventuels et l’échéance. Conservez l’`actionId` affiché pour la décision. Cet [exemple ASGI](../../test/app_http.py) abrège les identifiants.

```json
{
  "status": "pending",
  "threadId": "...",
  "actionId": "...",
  "toolId": "booking.update",
  "summary": "Change the number of guests?",
  "changes": { "guests": 4 },
  "warnings": ["Nonrefundable"],
  "expiresAt": 1797927492855
}
```

### Après l’approbation

Seul `executed` confirme l’écriture. Si l’utilisateur refuse la proposition, le statut est `rejected`. Si le SDK confirme l’absence de modification, le statut est `not_executed`.

En l’absence de résultat actuel, la restauration renvoie l’historique conservé avec `status: null`. Si l’état est `outcome_unknown`, utilisez la méthode de restauration du SDK côté hôte pour obtenir l’identifiant d’action et vérifiez le reçu initial avant de réessayer. HTTP et SSE omettent l’identifiant pour cet état. JSON et SSE incluent `actionId` dans les propositions en attente et les reçus restaurés. Comparez-le à l’identifiant envoyé lorsque vous récupérez une réponse perdue.

```json
{
  "status": "executed",
  "output": "Booked for four guests",
  "threadId": "..."
}
```

## Codes d’état HTTP

Avec HTTP 200, vérifiez `status` pour distinguer réponses, propositions et reçus. Les contrôles de la requête précèdent le début du flux.

| État | Signification | Format de réponse |
| --- | --- | --- |
| 400 | JSON ou champs de message invalides, y compris une question vide | JSON et SSE |
| 405 | Méthode autre que POST | JSON et SSE |
| 406 | `Accept` n’autorise ni JSON ni SSE | JSON et SSE |
| 409 | `thread_conflict` | JSON |
| 413 | Corps de plus de 64 Kio | JSON et SSE |
| 415 | `Content-Type` non pris en charge | JSON et SSE |
| 422 | `limit` ou `max_steps` | JSON |
| 500 | Échec du démarrage ou de l’exécution du tour | JSON |

Une réponse 422 indique que le tour a atteint une limite de traitement. Ajustez la requête ou le budget avant de réessayer. Attendre la réinitialisation d’une limite de débit ne sert à rien. Si le corps dépasse 64 Kio, le gestionnaire renvoie 413 avant de lancer le tour.

Un [tour interrompu](errors.md#when-a-turn-stops) renvoie un objet JSON, par exemple `{"error":"thread_conflict"}`, `{"error":"limit","limitReason":"token_budget"}`, `{"error":"max_steps"}` ou `{"error":"error"}`. Pour `limit`, `limitReason` peut valoir `request_size` ou `token_budget` ou être absent. Une réponse 500 omet les détails internes. Les erreurs de requête comme 400 et 413 ont un corps vide.

## Streaming

Envoyez `Accept: text/event-stream` pour recevoir la progression, des fragments de texte en direct et une réponse finale. Le gestionnaire respecte les pondérations `Accept` et utilise JSON par défaut. Voici un exemple d’échange simple.

```text
event: progress
data: "generate"

event: text
data: "19:00"

event: result
data: {"status":"completed","output":"19:00"}
```

Les étapes sont `compress` (quand le SDK [résume les tours précédents](context.md#long-conversations)), `generate`, `tool` (pendant que le modèle choisit ou construit un appel d’outil), `review`, `read` et `preview`. Pour `tool`, `read` et `preview`, si l’outil autorisé possède une description, `event: progress` envoie `{"stage":"tool","description":"..."}` au lieu d’une simple chaîne.

Les fragments `text` ne sont diffusés en direct que pour les étapes sans vérification de réponse (tours en lecture seule ou sans outils, sans schéma `output` structuré). Les requêtes HTTP refusent les champs de pièces jointes. Dans l’API de diffusion directe du SDK, les réponses avec pièces jointes sont mises en mémoire tampon car un fournisseur peut attendre la fin pour refuser des fichiers non pris en charge. Si le modèle produit un préambule avant un appel d’outil ou s’arrête prématurément, le gestionnaire envoie `event: reset` (`data: null`) pour que le client efface le brouillon avant `progress: "tool"` ou l’événement terminal. Les tours avec actions autorisées gardent la réponse en mémoire tampon jusqu’à la réussite de `answer.review` et livrent la réponse vérifiée dans `event: result`.

Une fois le flux démarré, le statut HTTP reste 200. Gérez les deux événements terminaux. En cas de succès, `result` contient le même JSON que ci-dessus et prime toujours sur les fragments `text` antérieurs. Un événement `error` contient le même objet d’erreur que la réponse JSON, avec le motif de la limite si disponible.

La déconnexion met fin à l’attente du client. Avec Fetch et ASGI, une annulation avant exécution peut empêcher une écriture. Une fois l’exécution lancée, le serveur poursuit le traitement jusqu’à l’enregistrement du reçu. Un arrêt brutal du processus ou une panne de stockage peut laisser le résultat incertain. [Vérifiez le résultat de l’écriture initiale](errors.md#when-the-outcome-is-unknown) avant de proposer une autre modification.

## Limites

Le moteur d’exécution limite les questions à 16 Kio et les requêtes sérialisées au modèle à 64 Kio avant les pièces jointes. L’hôte fixe les limites des pièces jointes. Consultez le [journal du tour](context.md#limits) pour les détails des limites et le décompte des jetons.

Chaque question respecte la limite d’étapes fixée par l’hôte à la création de l’agent ([TypeScript](../typescript/agent.md#limit-steps-per-question), [Python](../python/agent.md#limit-steps-per-question)). La limite par défaut est de cinq étapes. Un client qui envoie `limits` ou `maxSteps` dans le corps de la requête reçoit une réponse HTTP 400.

L’hôte peut fixer `tokenBudget` ou `token_budget` par requête. Chaque génération et vérification compte. Si un budget est fixé, la prochaine requête au modèle est bloquée quand il est épuisé ou si le fournisseur omet le décompte de jetons ou renvoie une valeur négative, fractionnaire ou hors de la plage des entiers sûrs. Une réponse peut dépasser le budget restant.
