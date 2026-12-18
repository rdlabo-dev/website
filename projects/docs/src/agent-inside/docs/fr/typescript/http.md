---
title: "HTTP"
sourceRevision: b87418a339119eadcfddf97152b09b240e4267f97b9578268d5f1eed1e9e52e9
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

Au démarrage, enregistrez les outils, le fournisseur de modèles, les instructions, les paramètres de compactage et les adaptateurs de stockage. Créez une instance par serveur ou Worker avec une configuration commune. Au moment de la demande, authentifiez l'utilisateur et résolvez ses autorisations avant de passer un contexte privé à `run`.

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// Démarrage du serveur
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock }, storage });

// Appelé pour chaque POST authentifié
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Services,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    allowedTools: canReadStock ? ['stock'] : [],
    context,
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

Pour le [politique d'autorisation partagée](../../sdk/typescript/auth/README.md), fournissez un `principal` vérifié au lieu des noms de contexte, de portée ou d'outil manuels. Le serveur résout les permissions après l'acquisition du verrouillage du thread. Il partitionne l'historique stocké par le principal, la version d'accès, les permissions et les outils disponibles. Utilisez une nouvelle version d'accès après la révocation et la restauration de l'adhésion. La clé de verrouillage est stable entre les versions. Un budget par exercice par défaut pour le même locataire et l'utilisateur dans tous les domaines.

Avec votre propre `AgentAuth`, utilisez une clé propriétaire stable telle que `scope: [user.id]`. Cela identifie également le compte de facturation par défaut. Approvisionnement `billingScope` seulement quand un compte différent doit payer. Retourne les `accessVersion` et `credentialVersion` actuels de `authorize` sur chaque requête. Changez la version des justificatifs lorsque l'identité est révoquée et réémise, même si les autorisations sont identiques.

Les exemples suivants utilisent l'autorisation manuelle.

 Passez `allowedTools` à partir de l'autorisation côté serveur. TypeScript infère les noms de la carte des outils. Définissez les listes une fois par rôle si cela est utile. L'exécution prend un instantané avant d'attendre les E/S et réutilise les gestionnaires enregistrés.

| Option de demande            | Opérations disponibles                                               |
| ------------------------- | ------------------------------------------------------------------ |
| Omis                   | Tous les outils enregistrés. Utilisez seulement pour un catalogue tout le monde peut accéder.  |
| `allowedTools: ['stock']` | Seul l'outil stock                                                |
| `allowedTools: []`        | Aucun outil d'application. Le modèle peut toujours répondre ou poser des questions. |
Noms inconnus et passage explicite de `undefined` lancer avant inférence. Ne jamais répandre la requête JSON dans ces options. Gardez les mêmes vérifications d'autorisation sur le service sous-jacent, y compris l'accès aux enregistrements et l'approbation pour les écrits.

Une liste explicite partitions historiques par l'ensemble de noms, ignorant les duplicatas et l'ordre. L'omission et une liste explicite utilisent des partitions séparées. La modification de l'ensemble empêche l'accès aux messages, observations et résumés antérieurs. Commencez une nouvelle conversation après un changement de permission. Pour invalider l'historique lorsque les mêmes outils exposent des enregistrements différents, incluez une version d'autorisation dans `scope` et définissez un `budget.accountId` stable pour garder le même compte de facturation. Les anciens documents demeurent assujettis à votre politique de conservation.

Lorsque l'accès change, effacez l'identifiant de chat et masquez la transcription précédente. Si le serveur détecte d'abord un défaut de match, retournez le 404, effacez l'identifiant d'arrêt de la session et laissez l'utilisateur démarrer une nouvelle conversation avec son message suivant. Ne rejouez jamais automatiquement une écriture possible. Gardez le même compte de facturation.

## Transmettre un contexte privé à une lecture

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const stock = tool({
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

Exécutez [l'exemple d'homologation;](../../examples/typescript/approval.mjs) avec `node examples/typescript/approval.mjs` après le bâtiment. Un utilisateur connecté reçoit d'abord une invitation de sélection immédiate avec zéro jeton. Après avoir sélectionné une réservation, le même client schéma reçoit une confirmation. Seule une approbation explicite sur le thread projeté modifie le nombre de personnes. Voir [contrôle de la production](examples.md#take-the-booking-example-to-production).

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

Pour une conversation standard, `agent.handle(request, { context })` négocie JSON ou SSE. Fournissez la même portée ou le même principal de confiance que pour `run`. Utilisez `run` et une projection de sortie explicite pour les données typées.

Pour les choix de réponse personnalisés et les crochets de livraison, utilisez un modèle direct et `replies`.

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, tools, instructions, replies: {} });
return assistant.handle(request, {
  stream: true,
  defer: (work) => ctx.waitUntil(work),
});
```

Le corps par défaut de POST est `{ message }`. Lorsqu'un hôte a déjà analysé et validé une requête personnalisée, passez `{ message: validatedText }` à `handle`. Le signal de requête se propage dans l'ensemble du tour. Pour les appels programmatiques, `ask(question, signal?)` retourne `{ reply, checkpoint, usage }`. La réponse peut être une réponse pour un déni ou un échec.

`assistant.handle` sélectionne SSE lorsque la requête préfère explicitement `text/event-stream`. Sinon, il renvoie JSON. Une option `stream` explicite remplace la négociation. Le flux émet `progress` suivi de `reply` ou `error`. Chaque événement `progress` porte un objet JSON avec une chaîne `stage` et une chaîne optionnelle `detail`, par exemple `{"stage":"interpret"}`. Les clients SSE personnalisés doivent décoder JSON même lorsqu'il n'y a pas de détail. Mettez le serveur à niveau d'abord. Le nouveau client a besoin de JSON et rejette les progrès en texte clair à partir de serveurs plus anciens. Un refus avant le progrès conserve son statut HTTP et son corps JSON.

### Traduire les erreurs de l’assistant

Pour `agent.run()`, vérifiez `turn.finishReason` avant d'afficher `turn.text`. En cas d'échec, la conversation renvoyée reste à son état antérieur et l'utilisation inclut le travail déjà effectué. Le gestionnaire HTTP retourne la réponse d'erreur correspondante et saute la session d'enregistrement. Un examen manquant est `unavailable`. Une proposition rejetée qui épuise ses tentatives est `exhausted`.

Les erreurs par défaut fournissent un `code` stable et un `message` anglais. Importez `AgentErrorCode` à partir de `@agent-inside/core` dans le client pour les traduire. Par exemple, HTTP 429 peut signifier `BudgetBusy` (en attente de réservation), `BudgetExceeded` (sans réserve) ou `RateLimited` (fréquence de demande). L'application sait quand sa réserve se réinitialise.

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

Après la progression, l'événement SSE `error` porte un objet JSON avec un `status` numérique supplémentaire. Cela remplace l'événement de statut antérieur seulement. Les corps de réponse personnalisés et les diagnostics lancés ne sont jamais copiés dans le flux. La valeur par défaut pour les tentatives épuisées est 422 (`Exhausted`), le modèle non disponible est 503 (`Unavailable`) et l'annulation est 499 (`Cancelled`). Ces codes couvrent les pannes d'exécution. L'authentification et les limites du corps restent avec l'hôte.
