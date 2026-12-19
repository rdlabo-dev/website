---
title: "HTTP"
sourceRevision: b2d1e05bff88bf5bc86053e87684b6e64f4b26b2448ba1534bb4d586cc85f632
---

Permettez au personnel de consulter les stocks dans votre application. Associez chaque requête au restaurant auquel l’appelant a accès.

## Exposer un agent existant

Après l'authentification et les vérifications de la taille de la demande, passez la demande de saisie à votre agent existant. Les agents Core et AI SDK prennent en charge ces méthodes.

```js
// Envoyer des progrès et une réponse finale pour une seule question.
export function POST(request) {
  return agent.runStreamed(request, { threadId: null }).toResponse();
}
```

Pour JSON, utilisez `return (await agent.run(request, options)).toResponse()`. La méthode sélectionne le format indépendamment de `Accept`. Un volet s'ouvre sur le premier événement de progrès public. Un refus antérieur maintient son statut HTTP et son corps JSON. Après ouverture, le flux se termine par un `reply` ou `error` à moins que le client ne se déconnecte. L'annulation du corps de réponse signale l'exécution active. Les deux méthodes honorent également `request.signal` et tout signal d'appel.

Les demandes sur le même thread attendent dans l'ordre de soumission, y compris pendant que le premier corps POST est en lecture. Annuler un POST en file d'attente retourne HTTP 499 sans lire son corps ou faire avancer la file d'attente.

Migrer de `handleAgent`? Supprimez son importation et son callback. Passez la requête comme premier argument et conservez les paramètres du serveur dans le second. Si le callback a mis à jour une session, conservez cette mise à jour après le tour terminé.

Envoyez un POST JSON avec `{ "message": "How many bottles?" }`. Le gestionnaire accepte également les pièces jointes multiples envoyées par `createAgentClient`. Vérifier le contenu du fichier et les types MIME avant de passer l'entrée binaire à l'agent. Les champs de corps supplémentaires sont rejetés. Si l'application a besoin de ses propres champs, utilisez `readAgentRequest(request)` de `@agent-inside/core` et validez son `context` avant utilisation. Conservez les permissions, la portée, le budget et la propriété de thread sous le contrôle du serveur.

## Partager un agent

Sérialiser les demandes pour le même chat avant de lire l'ID de thread de session, y compris la première requête. Gardez le magasin de thread et l'utilisation du registre durable lorsque plusieurs Workers servent le même utilisateur.

Enregistrez le modèle et les outils une fois par worker et associez le stockage des conversations. À chaque requête, authentifiez l’utilisateur et déterminez ses droits avant de passer un contexte privé à `run`.

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// Server startup
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock } }).threads(storage);

// Called for each authenticated POST
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Pick<Services, "inventory">,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    context: { ...context, canReadStock },
    budget: { limitTokens, usedTokens },
  });
  if (turn.finishReason === 'completed' || turn.finishReason === 'interrupted') session.threadId = turn.threadId;
  if (turn.errorCode === 'thread_not_found' && session.threadId === threadId) delete session.threadId;
  return turn.toResponse();
}
```

Pour une seule question sans stockage de conversation, passez `threadId: null` et sautez la mise à jour de la session. L'autorisation, les limites et la comptabilité s'appliquent toujours.

`preview` et `execute` reçoivent tous les deux les fichiers `context` et `abortSignal` actuels. Ne jamais mettre de secrets dans les résultats de l'outil. Revérifiez l'accès à chaque demande et démarrez une nouvelle portée lorsque l'utilisateur perd l'accès à l'historique antérieur.

Enveloppez le gestionnaire ci-dessus dans un verrou de session. Les files d'attentes d'exemples d'itinéraires liés tournent en partageant un objet de session en un seul processus. À travers les Workers, verrouillez la session partagée de la lecture de l'ID de chat en l'enregistrant, y compris la première demande. Un verrou de filetage ne peut à lui seul protéger l'attribution d'un nouvel ID. Voir [exemple d'itinéraire](../../examples/typescript/server.mjs).

Pour le streaming, retournez `run.toResponse()` dès que le premier événement de progression est prêt. Gardez le verrou de session jusqu'à ce que `run.result` se règle et que les mises à jour de session se terminent, y compris lors de l'annulation. Un HTTP 200 signifie seulement le flux ouvert. Utilisez le tour final pour enregistrer l'ID du thread. Le navigateur le reçoit en `meta.threadId` sur la réponse du terminal.

Les réponses texte complétées comprennent `data.text`, `data.finishReason`, `meta.threadId`, `meta.usage.totalTokens` et une option `meta.budget`. Les réponses de conversation JSON renvoient également `X-Thread-Id`. Une invitation d'approbation porte `data.text` et `meta.interrupt`. Gardez des traces et le contexte de service privé.

## Autorisations par utilisateur et par outil

Déduisez `scope` de la session authentifiée à chaque requête, y compris à l’approbation et à la reprise. Incluez le locataire, l’utilisateur, la ressource sélectionnée et une révision d’adhésion qui change à chaque révocation ou renouvellement. Liez un nouveau handle par requête.

Passez un objet privé pour un instantané ou une fonction si les droits évoluent. Core appelle la fonction après acquisition du verrou puis revérifie la disponibilité avant l’appel. Renvoyez `null` pour refuser le tour, notamment si les mêmes outils agissent désormais sur d’autres enregistrements. Les services initiaux restent liés durant le tour.

```ts
const { tenantId, userId, shopId, revision } = session;
const scope = [tenantId, userId, shopId, revision];
const context = async () => {
  const member = await membership(tenantId, userId, shopId);
  return member?.revision === revision ? member.services : null;
};
return agent.handle(request, { scope, context });
```

Définissez `enabled: (ctx: Shop) => ctx.canReadStock` sur l’outil de stock. Un outil désactivé est exclu de la découverte et des appels directs. Vérifiez la propriété de l’enregistrement et contrôlez à nouveau les droits variables dans le service avant de valider l’écriture.

L’agent partitionne l’historique selon les noms effectifs des outils, quel que soit leur ordre. Après un changement de droits, ouvrez un nouveau chat. Pour invalider l’historique lorsque les mêmes outils exposent d’autres enregistrements, incluez une version des droits dans `scope` et fixez une valeur `budget.accountId` stable pour conserver le même compte de facturation. Votre politique de conservation reste applicable aux anciens enregistrements.

Lorsque l'accès change, effacez l'identifiant de chat et masquez la transcription précédente. Si le serveur détecte d'abord un défaut de match, retournez le 404, effacez l'identifiant d'arrêt de la session et laissez l'utilisateur démarrer une nouvelle conversation avec son message suivant. Ne rejouez jamais automatiquement une écriture possible. Gardez le même compte de facturation.

## Transmettre un contexte privé à une lecture

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});
```

Liez `context.inventory` à la boutique l'utilisateur connecté peut accéder à cette requête. Seul `sku` vient du modèle. Si l'utilisateur change de magasin, résolvez l'accès et lancez une conversation globée à la nouvelle boutique. Un identifiant de thread seul n'accorde aucun accès.

Le service d'inventaire reste sur le serveur. Le compte qu'il renvoie peut atteindre le modèle et l'examinateur, donc ne retourner que les champs nécessaires pour la réponse.

## Enregistrer une conversation gérée

Configurez `storage.conversations` une fois et conservez un ID de thread par chat. Voir [stockage des fils](conversations.md#continue-a-thread) pour la cohérence et l'isolement.

## Client pour navigateur

Lors d’une réservation, l’utilisateur connecté reçoit immédiatement une invitation à choisir une réservation, sans consommer de tokens. Une fois la réservation sélectionnée, le même client fondé sur le schéma reçoit une demande de confirmation. Seule une approbation explicite dans le fil associé permet de modifier le nombre de convives. Voir les [vérifications avant la mise en production](examples.md#take-the-booking-example-to-production).

```ts
import { createAgentClient } from '@agent-inside/core/client';

const chat = createAgentClient({ endpoint: '/assistant' });
const reply = await chat.send('How many bottles?');
if (reply.finishReason === 'completed') console.log(reply.data.text);
else console.log(reply.interrupt.summary);
console.log(reply.meta.usage.totalTokens, reply.meta.budget?.remainingTokens);
```

Chaque réponse et terminal JSON SSE `reply` réussis porte une enveloppe `AgentResponse<T>`. Le client valide ce format de fil et retourne un `ClientResult<T>`. Les clients texte et schéma exposent `meta` pour la comptabilité et l'identité du fil. Vérifiez `finishReason` avant de lire les données d'affaires.

- `completed` expose `data`. Un schéma standard peut valider un tableau, un scalaire ou un objet avec son propre champ `budget`.
- `interrupted` expose `interrupt` et un `meta.threadId` non null. Affichez le résumé et soumettez la décision par l'intermédiaire de votre point de terminaison authentifié de reprise. Ce chemin saute la validation d'entreprise et laisse la transcription locale inchangée.

Réponses déformées lancer `AgentClientError` avec statut 502.

```json
{"data":{"budget":15000},"meta":{"threadId":null,"usage":{"totalTokens":42}}}
```

Voir [envoi de pièces jointes](client-input.md) pour l'entrée en plusieurs parties.

```ts
import { z } from 'zod';

const screen = createAgentClient({
  endpoint: '/screen',
  replySchema: z.object({ message: z.string() }),
});
const result = await screen.send('Stock?');
if (result.finishReason === 'interrupted') {
  console.log(result.interrupt.summary);
} else {
  console.log(result.data.message, result.meta.usage.totalTokens);
}
```

Passez `{ onProgress: setProgress }` à `send` pour afficher l'étape actuelle à partir d'une route de streaming. La [flux d'événements](api.md#streaming) complète reste sur le serveur.

Le client gère JSON, les événements UTF-8 en streaming, l'annulation via `signal` et les codes d'erreur du serveur sur `AgentClientError`. Pour une timeline chiffrée, `history.prepare(message, context)` peut retourner `{ body, transcript }`. Le client n'avance la transcription qu'après une réponse complète. Pour les transports qui fournissent déjà l'authentification, utilisez `createReplyDecoder` avec le client HTTP existant.

## Renvoyer une réponse HTTP

Pour une conversation standard, `agent.handle(request, { context })` négocie JSON ou SSE. Fournissez la même portée fiable que pour `run`. Utilisez `run` et une projection explicite de sortie pour les données typées.

Pour les corps personnalisés, validez l’entrée dans votre gestionnaire et transmettez le message à `agent.run`. Utilisez [sortie typée](structured.md) pour les réponses personnalisées ou `agent.handle(request, { context })` pour le point de terminaison JSON standard.

### Traduire les erreurs de l’assistant

Pour `agent.run()`, vérifiez `turn.finishReason` avant d'afficher `turn.text`. En cas d'échec, la conversation renvoyée reste à son état antérieur et l'utilisation inclut le travail déjà effectué. Le gestionnaire HTTP retourne la réponse d'erreur correspondante et saute la session d'enregistrement. Un examen manquant est `unavailable`. Une proposition rejetée qui épuise ses tentatives est `exhausted`.

Les erreurs par défaut fournissent un `code` stable et un `message` anglais. Importez `AgentErrorCode` à partir de `@agent-inside/core` dans le client pour les traduire. Par exemple, HTTP 429 peut signifier `BudgetBusy` (en attente de réservation), `BudgetExceeded` (sans réserve) ou `RateLimited` (fréquence de demande). L'application sait quand sa réserve se réinitialise.

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

Après la progression, l'événement SSE `error` porte un objet JSON avec un `status` numérique supplémentaire. Cela remplace l'événement de statut antérieur seulement. Les corps de réponse personnalisés et les diagnostics lancés ne sont jamais copiés dans le flux. La valeur par défaut pour les tentatives épuisées est 422 (`Exhausted`), le modèle non disponible est 503 (`Unavailable`) et l'annulation est 499 (`Cancelled`). Ces codes couvrent les pannes d'exécution. L'authentification et les limites du corps restent avec l'hôte.
