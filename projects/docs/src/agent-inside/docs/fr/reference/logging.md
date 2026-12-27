---
title: "Journalisation"
sourceRevision: "ed8635d48c0955dffc01162b4996237165d24ab1ef1cb32b37ea13ad29478eba"
---

Passez un enregistreur existant pour savoir quels outils se sont exécutés, quel niveau de modèle a été choisi et combien de temps chaque étape a duré. Le SDK désactive les journaux de diagnostic par défaut.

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
| `event` | string | Toujours présent. `generate`, `read`, `preview`, `execute`, `routing`, `compression` ou `turn`. |
| `durationMs` | number | Durée en millisecondes. Pour `routing` et `compression`, la mesure commence après la décision et peut valoir zéro. Utilisez l’événement `generate` correspondant pour chronométrer l’appel au modèle. |
| `operation` | string | Opération du tour : `run`, `propose`, `approve`, `reject` ou `restore`. |
| `tool` | string | Nom de l’outil, si disponible. |
| `purpose` | string | Objectif d’un appel interne au modèle : `classify` ou `compress`. Absent pour une génération ordinaire. |
| `tier` | string | Niveau de routage effectif des événements `routing` et `generate` à plusieurs niveaux, parmi `routine`, `reasoning` et `advanced`. Omis lorsqu’un routeur distinct classe la question. |
| `classification` | string | Résultat du routage : `selected`, `below_threshold` ou `invalid`. |
| `confidence` | number | Confiance brute indiquée par le classifieur, si elle est valide. Ce n’est pas une probabilité calibrée. |
| `compressionOutcome` | string | Résultat de la compression : `accepted`, `invalid`, `unavailable`, `skipped_budget`, `skipped_request_size` ou `skipped_oversized_pair`. |
| `tokens` | number | Consommation indiquée pour un appel au modèle. |
| `totalTokens` | number | Consommation du tour si le SDK peut déterminer un total valide pour chaque appel au modèle. Même une réponse d’erreur peut indiquer la consommation. |
| `finishReason` | string | `completed`, `pending`, `outcome_unknown` ou un [motif d’arrêt](errors.md#when-a-turn-stops). |
| `actionStatus` | string | Statut du reçu enregistré : `completed`, `declined` ou `not_executed`. |
| `limitReason` | string | [Limite précise](context.md#limits), si elle est connue. |
| `failed` | Boolean | Un appel a levé une exception. Le motif de fin peut être absent. |

Un événement `execute` mesure la durée de la fonction de rappel. Consultez le reçu pour connaître le résultat métier. Un tour terminé peut enregistrer une action refusée. Filtrez les événements `generate` par `purpose` pour mesurer la durée et la consommation de la classification ou de la compression.

Passez la même option à `createMcpServer`, `create_mcp_server` ou `register_tools` pour les lectures et les tours d’action MCP. Les appels directs ont leurs propres diagnostics. Passez un enregistreur dans les options d’appel TypeScript ou activez le niveau DEBUG sur l’enregistreur Python nommé agent_inside.tools. Choisissez des noms d’outils stables, sans données personnelles. Les entrées excluent les prompts, arguments, sorties, messages d’exception et identifiants de fil et d’action. Évitez aussi de consigner les ID de fil et de proposition dans les journaux de votre application.

Utilisez `agent.stream()` pour actualiser l’interface pendant la compression (`compress`), la génération (`generate`), la sélection des outils (`tool`), les consultations (`read`) et les aperçus (`preview`). Le SDK isole les erreurs de journalisation pour qu’elles ne perturbent pas les mises à jour du flux.
