---
title: "Démarrer une conversation structurée"
sourceRevision: feeddd15425e84639d1f58b162eafcab48db6fbb6afa09ae1bbe48330aa14092
---

Avec `createAgent({ model, replies: {}, tools })`, l’hôte gère les accès. Modifier `context` restreint les outils actuels mais conserve les observations précédentes. Créez un nouveau `agent.thread({ scope: [tenant, user, accessVersion] })` quand les droits changent. Ne partagez jamais de mémoire fixe entre ces périmètres. Pour l’injection, utilisez `typeof agent` ou `ReturnType<typeof buildAgent>` sur votre propre fabrique. `AgentOptions` et `AgentOf` décrivent les conversations ordinaires.

 Pour une liste typée des heures de réservation, passez [`output` à `run`](invocation.md#get-a-typed-result). Utilisez `replies` avec un modèle direct lorsque l'application contrôle également la façon dont l'agent demande des détails manquants, effectue une lecture ou termine le tour. Mettez ces options à l'intérieur de `replies`. Gardez `model`, `models`, `instructions` et `tools` au niveau supérieur. Passez les services privés en `{ context }` à chaque appel, y compris les tours de thread.

Autoriser les outils de votre hôte avant de construire le plan. Les plans structurés et les schémas de demande personnalisés rejettent les paramètres de niveau d'agent `auth`. Avec une demande personnalisée, retournez les autorisations actuelles de `prepare` pour les lectures autorisées.

Utilisez `agent.thread({ scope })` pour démarrer une conversation à portée limitée et `agent.thread({ scope, id })` pour en reprendre une. Déterminez la portée sur le serveur. Réservez `startThread()` et `resumeThread(id)` pour un stockage déjà isolé par l'hôte. Ces raccourcis rejettent les arguments supplémentaires.

La référence retournée est une `StructuredThread`. Sa `run()` renvoie une `StructuredTurn` avec un `reply` typé et affiche `text`. `runStreamed()` émet des valeurs `StructuredTurnEvent`. La référence rejetée fonctionne avec `StructuredThreadError`. Le `usage` sur `run()`, les résultats du thread et les erreurs mesurées utilisent le même type `Usage` que `agent.run()`. Importez-le de `@agent-inside/core`. Un total incomplet est `null`. Le nombre d'entrées et de sorties est indépendant.

Pour les demandes avec une explication fixe, passez `constraints: { waitlist: { description: 'Live waitlist position', reply: { message: 'Please contact the host.' } } }`. Jev répond à la question de difficulté. Un choix connu avec une confiance d'au moins 0,9 peut terminer le tour. Les choix ambigus continuent à générer. Gardez l'autorisation et la validation des données dans l'outil.

Utilisez une carte d'outils portables nommée pour les réponses texte examinées. N'incluez que les opérations autorisées pour cette demande. Le plan structuré rejette les outils qui nécessitent un catalogue de permission ou un agent parent. Une lecture apporte des preuves visibles par modèle. Une proposition ou action se termine par un reçu public. L'exécution vérifie l'approbation avant l’exécution et garde les résultats d'action brute hors de l'historique de la réponse et de la conversation.

Pour l'historique client, `conversationContext({ history, context, source, isolated })` sépare le dialogue récent du point de contrôle sommaire. Définissez `isolated` pour exclure le point de contrôle lorsque l'appelant sélectionne une portée plus étroite. L'hôte doit encore autoriser chaque message et observation fourni au modèle.

Avec un fournisseur structuré, omettez `tools` pour obtenir des réponses revues, clarifiant les questions et explications des demandes bloquées. L'exécution classe la demande, choisit un modèle, valide la réponse et demande à Jev de la revoir avant de la renvoyer.

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, instructions, replies: {} });
return assistant.handle(request);
```

### Langue et choix de réponse

Les conversations gérées, les réponses intégrées au texte et à l'écran et les ébauches des preuves demandent au modèle d'utiliser la langue demandée ou de suivre la langue de l'utilisateur par défaut. Gardez toutes les règles de langue spécifiques au produit dans vos instructions. Votre application fournit du texte fixe localisé, y compris les résultats d'outil montrés directement aux utilisateurs, et traduit les erreurs par code.

Pour une confirmation, le modèle appelle `ask_user` avec une intention explicite et écrit les choix dans la même langue que la question. Par exemple, l'application reçoit cette réponse sans enregistrer aucun vocabulaire français.

```json
{
  "message": "Continuer ? Oui ou Non ?",
  "clarification": "yes_no",
  "replyOptions": ["Oui", "Non"]
}
```

Render `replyOptions` dans l'ordre fourni. Core vérifie que deux à quatre étiquettes distinctes apparaissent dans le message, en comparant les formes canoniques Unicode. Des choix manquants, répétés ou non laissent la question ouverte pour un texte libre. Seul un `yes_no` explicite avec deux étiquettes valides conserve cette indication. D'autres questions renvoient `none`, y compris lorsque le modèle omet l'indication. L'indication reflète l'intention déclarée du modèle — rendre toujours les étiquettes fournies plutôt que fixer le texte "Oui/Non", puisque le modèle peut le déclarer sur toute question à deux options. L'indication décrit la présentation. Il ne peut pas accorder l'approbation d'une action.

### Associer lectures et réponses personnalisées

Passer une carte non vide d'outils portables pour garder les trois réponses intégrées. Pour une recherche d'inventaire sans SDK, déclarer la lecture dans ce point d'entrée. L'exécution transforme le résultat de recherche en un message revu. Il ne sérialise jamais le résultat brut comme réponse HTTP.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const stock = tool({
  kind: ToolKind.Read, description: 'Read stock',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }) => inventory.count(sku),
});

const assistant = createAgent({ model: provider, models, tools: { stock }, replies: { memory: conversation } });
return assistant.handle(request);
```

Le magasin de conversation optionnel a la même interface `load` et `save` que l'assistant géré. L'exécution garde six messages récents, compacte les tours plus anciens et stocke le point de contrôle en privé. Il charge l'historique avant d'estimer la réservation structurée et saute l'enregistrement des tours refusés. Utilisez un stockage séparé par conversation autorisée. Pour une transcription cryptée détenue par votre client, fournissez plutôt le dialogue projeté et la mémoire.

Pour personnaliser les réponses intégrées, fournissez une liste explicite d'outils de réponse. Cette liste reste fermée, y compris une liste explicite vide.

```ts
import { createAgent } from '@agent-inside/core';
import { replyTools, ReplyTool } from '@agent-inside/core/structured';

const replies = replyTools({
  descriptions: { [ReplyTool.Answer]: 'Answer using verified inventory data.' },
});
const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: replies.tools,
});
```

Utilisez `replies.ask` seul pour un itinéraire qui doit demander des détails manquants avant d'offrir une recherche. Utilisez `format` dans `replyTools` pour cartographier un `TextReply` validé dans la forme de réponse de votre application. La valeur `ReplyTool` exportée et le type de couverture `Answer` (`answer_question`), `Ask` (`ask_user`) et `Blocker` (`explain_blocker`). Les noms d'outils personnalisés restent ouverts.
