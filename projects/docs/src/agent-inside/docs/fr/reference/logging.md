---
title: "Journalisation"
sourceRevision: "593673f9e2c68c6d61b5a889af300b74e1aff2611dfc087e6a3f1eb3399f4d94"
---

Passez un enregistreur de journaux existant pour savoir quels outils ont été exécutés, quelle décision a prise l’évaluateur et combien de temps chaque étape a duré. Par défaut, le SDK désactive les journaux de diagnostic.

```ts
const agent = createAgent({ model, tools, logger: console })
```

```python
import logging

agent = Agent(model, tools=tools, logger=logging.getLogger("agent"))
```

TypeScript envoie un objet à `debug`, `info` (ou `log` pour NestJS), `warn` ou `error`. Vous pouvez aussi passer une instance de Pino ou de Winston. Python envoie un message lisible et place les champs structurés dans `record.agent_inside`. Configurez les niveaux et les destinations dans votre application. Par exemple, utilisez `logging.basicConfig(level=logging.DEBUG)` dans un script Python autonome. Avec un transport stdio, évitez d’écrire les journaux sur stdout.

Activez le niveau debug pour suivre chaque appel. Les tours terminés ou en attente utilisent le niveau info. Les autres arrêts, comme `outcome_unknown`, utilisent le niveau warning. Les erreurs utilisent le niveau error. Les deux SDK emploient les noms de champs ci-dessous.

| Champ | Type | Données consignées par le SDK et conditions |
| --- | --- | --- |
| `message` | string | Entrée TypeScript. Python consigne le message lisible séparément. |
| `event` | string | Toujours présent. Valeurs possibles : `generate`, `tool.review`, `answer.review`, `read`, `preview`, `execute`, `routing`, `compression` ou `turn`. |
| `durationMs` | number | Durée de chaque événement. |
| `operation` | string | Opération du tour : `run`, `propose`, `approve`, `reject` ou `restore`. |
| `tool` | string | Nom de l’outil, si disponible. |
| `verdict` | string | Décision de l’évaluateur, si disponible. |
| `purpose` | string | Objectif d’un appel interne au modèle : `classify` ou `compress`. Absent pour une génération ordinaire. |
| `tier` | string | Niveau de routage effectif pour `routing` et les événements `generate` avec sélection de niveau : `routine`, `reasoning` ou `advanced`. |
| `classification` | string | Résultat du routage : `selected`, `below_threshold` ou `invalid`. |
| `confidence` | number | Confiance brute indiquée par le classifieur, si elle est valide. Ce n’est pas une probabilité calibrée. |
| `compressionOutcome` | string | Résultat de la compression : `accepted`, `invalid`, `unavailable`, `skipped_budget`, `skipped_request_size` ou `skipped_oversized_pair`. |
| `tokens` | number | Consommation indiquée pour un appel au modèle. |
| `totalTokens` | number | Consommation du tour lorsqu’elle est connue. Si un appel au modèle échoue ou ne communique pas sa consommation, le total est inconnu même si les appels précédents ont indiqué la leur. |
| `finishReason` | string | `completed`, `pending`, `outcome_unknown` ou un [motif d’arrêt](errors.md#when-a-turn-stops). |
| `actionStatus` | string | Statut du reçu enregistré : `completed`, `declined` ou `not_executed`. |
| `limitReason` | string | [Limite précise](context.md#limits), si elle est connue. |
| `failed` | Boolean | Un appel a levé une exception. Le motif de fin peut être absent. |

Un événement `execute` mesure la durée de la fonction de rappel. Consultez le reçu pour connaître le résultat métier. Un tour terminé peut comporter une action refusée. Les événements `routing` et `compression` consignent les décisions du moteur du tour. Pour connaître la durée et la consommation de l’appel de classification ou de compression, consultez l’événement `generate` et son champ `purpose`.

Passez la même option à `createMcpServer`, `create_mcp_server` ou `register_tools` pour les lectures et les tours d’action MCP. Les appels directs ont leurs propres diagnostics. Passez un enregistreur dans les options d’appel TypeScript ou activez le niveau DEBUG sur l’enregistreur Python nommé agent_inside.tools. Choisissez des noms d’outils stables, sans données personnelles. Les entrées excluent les prompts, arguments, sorties, messages d’exception et identifiants de fil et d’action. Évitez aussi de consigner les ID de fil et de proposition dans les journaux de votre application.

Utilisez `agent.stream()` pour actualiser l’interface pendant la compression (`compress`), la génération (`generate`), la sélection des outils (`tool`), la vérification (`review`), les recherches (`read`) et les aperçus (`preview`). Le SDK isole les défaillances de journalisation pour préserver les mises à jour du flux.
