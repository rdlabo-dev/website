---
title: "Contexte et historique"
sourceRevision: b5c3aa34f2149ff93bc6f7a5daf2bb801e7f3c4ab91603893847ff5e790ebd25
---

Un client consulte l’établissement West et demande « Combien de places ? ». Le modèle a besoin du nom de l’établissement. Votre outil a besoin des droits du client authentifié.

| Champ | Valeur à fournir | Visible par le modèle et l’évaluateur ? |
| --- | --- | --- |
| `context` | Services et droits de l’appelant actuel | Non, sauf si l’outil les renvoie |
| `ephemeral` | Informations publiques du tour, comme l’établissement sélectionné | Oui |
| `instructions` | Règles fiables comme « Indiquer les prix en JPY » | Oui |
| `prior` | Paires question-réponse précédentes pour `agent.run` | Oui |

Utilisez comme `context` le service autorisé pour l’appelant. Les exemples [TypeScript](../typescript/mcp.md#share-permissions-across-callers) et [Python](../python/mcp.md#share-permissions-across-callers) réutilisent le même contrôle des droits pour les appels directs, le chat et MCP.

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

Dans l’exemple de chat Python, placez cet appel dans `main()`, à l’intérieur du bloc `async with` après avoir créé `agent`.

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## Historique des conversations

Pour l’historique géré par l’application, utilisez `prior`, par exemple `[["Dinner?", "How many guests?"]]`. Les fils et [HTTP](http.md) gèrent leur propre historique. Définissez `context`, `instructions` et `ephemeral` côté serveur lors de l’appel à `handle`.

Ces champs ne sont pas enregistrés dans l’historique de la conversation. Les réponses et les appels proposés peuvent reprendre des informations que le modèle a vues.

Seules les questions et les réponses finales sont transmises aux tours suivants. Les résultats des outils et les curseurs ne sont pas transmis automatiquement. Le moteur supprime les paires les plus anciennes sans les résumer pour limiter l’historique à 32 paires et à 16 Kio après sérialisation. Le reçu de la dernière action fait exception. Le moteur peut supprimer la question et conserver le reçu même si l’historique sérialisé dépasse encore 16 Kio. Les demandes en attente d’approbation sont stockées séparément. Délimitez le stockage par client et par ressource même si les mêmes outils sont disponibles. Revérifiez les faits importants auprès du service. Après une lecture, le texte généré peut annoncer à tort une réussite.

## Pagination

Confiez les décomptes et les totaux à l’application. Pour parcourir les résultats, exposez un outil de lecture ordinaire qui renvoie `{ items, nextCursor }` selon son schéma de résultat public. Validez le curseur et l’accès à chaque page dans l’application. Voir les exemples [TypeScript](../../test/agent.mjs) et [Python](../../test/agent.py).

Un tour autorise cinq générations. Après quatre lectures de pages sans correction, il reste une génération pour répondre. La dernière ne propose que les modifications autorisées. Si le modèle demande encore une lecture, le tour s’arrête avec `max_steps` avant toute vérification ou exécution. Une proposition de modification peut encore être vérifiée et présentée pour approbation humaine. Les données accumulées peuvent déclencher `limit` plus tôt car la commande sérialisée doit tenir dans 16 Kio avant l’ajout de l’historique.

## Limites

Les données d’écran et la conversation antérieure ne doivent pas dépasser 16 Kio au total. Les consignes sérialisées, instructions comprises, sont limitées à 64 Kio. La requête complète au modèle, définitions des outils comprises, doit également tenir dans 64 Kio avant ajout des pièces jointes.

Pour une exception [`AgentError`](recovery.md#stopped-turns) de motif `limit`, vérifiez `limitReason` en TypeScript ou `limit_reason` en Python. Les deux SDK consignent aussi `limitReason` et `totalTokens` si disponibles.

| Motif | Vérifications |
| --- | --- |
| `request_size` | Limitez la question à 16 Kio. Le plafond de 64 Kio s’applique séparément aux directives sérialisées et à chaque requête au modèle. Réduisez les instructions, l’historique ou les définitions d’outils. Paginez les résultats volumineux. Une vérification ou la génération suivante peut dépasser la limite même si la première requête la respecte. |
| `token_budget` | Vérifiez le budget et la consommation des générations et vérifications. Des décomptes manquants ou incorrects interrompent aussi l’inférence sous budget. |
| Absent | Les autres limites, notamment celles des données collectées et du contexte ci-dessus, consignent toujours `limit` sans motif. |

## Suivi des appels

Passez votre enregistreur existant pour voir les outils exécutés, les décisions du vérificateur et la durée de chaque étape. Omettez-le pour désactiver les diagnostics du SDK.

```ts
const agent = createAgent({ model, tools, logger: console });
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript envoie un objet à `debug`, `info` (ou `log` pour NestJS), `warn` ou `error`. Vous pouvez aussi passer une instance de Pino ou Winston. Python envoie un message lisible et des champs structurés dans `record.agent_inside`. Configurez les niveaux et destinations dans l’application. Par exemple, utilisez `logging.basicConfig(level=logging.DEBUG)` dans un script Python autonome. Avec un transport stdio, évitez d’écrire les journaux sur stdout.

Activez debug pour les appels individuels. Les tours terminés ou en attente utilisent info, les autres arrêts comme `outcome_unknown` utilisent warning et les erreurs utilisent error. Les deux SDK emploient les noms de champs ci-dessous.

| Champ | Type | Présence |
| --- | --- | --- |
| `message` | string | Entrée TypeScript. Python consigne le message lisible séparément. |
| `event` | string | Toujours. `generate`, `tool.review`, `answer.review`, `read`, `preview`, `execute` ou `turn`. |
| `durationMs` | number | Durée de chaque événement. |
| `operation` | string | Opération du tour parmi `run`, `propose`, `approve`, `reject` ou `restore`. |
| `tool` | string | Nom de l’outil si disponible. |
| `verdict` | string | Décision du vérificateur si disponible. |
| `tokens` | number | Consommation déclarée pour un appel au modèle. |
| `totalTokens` | number | Consommation du tour si connue. |
| `finishReason` | string | `completed`, `pending`, `outcome_unknown` ou un [motif d’arrêt](recovery.md#stopped-turns). |
| `actionStatus` | string | État du reçu enregistré parmi `completed`, `declined` ou `not_executed`. |
| `limitReason` | string | [Limite précise](#limits) si connue. |
| `failed` | Booléen | Un appel a levé une exception. Le motif de fin peut manquer. |

Un événement `execute` mesure la durée du rappel. Consultez le reçu pour le résultat métier. Un tour terminé peut consigner une action refusée.

Passez la même option à `createMcpServer`, `create_mcp_server` ou `register_tools` pour les lectures et tours d’action MCP. Les appels directs ont leurs propres diagnostics. Passez un enregistreur dans les options d’appel TypeScript ou activez DEBUG sur l’enregistreur Python agent_inside.tools. Utilisez des noms d’outils stables sans données personnelles. Les entrées excluent les prompts, arguments, sorties, messages d’exception et identifiants de fils et d’actions.

Utilisez `onProgress` ou `on_progress` pour actualiser l’interface pendant la génération, la vérification et les lectures. Une exception dans le rappel de progression interrompt l’opération. Le SDK isole les défaillances de l’enregistreur sans modifier le flux de progression.
