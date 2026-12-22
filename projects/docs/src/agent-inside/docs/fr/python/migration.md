---
title: "Migration · Python"
sourceRevision: 51e0d58e0743eb5d9b2c86b3c651f4ea7e560f5de2de81ca1820bc1dbb522b32
---

## Changements depuis la version 0.3.0

Attribuez à chaque action utilisant `preview` ou `preview_in_chat` un `id` stable, par exemple `@tool(id="booking.update", preview=quote, reconcile=lookup)`. Les lectures peuvent s’en passer. Tous les identifiants fournis doivent être uniques au sein d’un agent ou d’un serveur MCP. Conservez le nom existant de l’outil.

Avant le déploiement, [vérifiez les approbations et les écritures en attente](../guides/recovery.md#switch-traffic-safely). Si une offre enregistrée ou une écriture prise en charge ne contient pas l’identifiant d’outil d’origine, la reprise renvoie `thread_conflict`. Interrogez le service d’origine avec l’identifiant d’action avant de réessayer une écriture.

Conservez `reconcile` et le stockage pour les agents et MCP. L’appel direct de l’outil est facultatif et entraîne par défaut une exécution immédiate. Un gestionnaire partagé doit tenir compte de l’absence de `revision` et de `action_id` lors des [appels directs](approval.md#define-an-action).

Dans les actions Python, renommez les arguments métier appelés `preview` ou `hash`. Le SDK les réserve aux appels directs. La validation des entrées des outils couvre désormais aussi les valeurs par défaut. Utilisez par exemple `guests: int = 2` au lieu de `guests: int = "2"`.

Vérifiez les contraintes `Annotated`, les validateurs et les sérialiseurs de Pydantic. Les appels directs utilisent les noms des paramètres. Les agents et MCP utilisent les alias d’entrée et reçoivent des résultats sérialisés.

## Mise à niveau de la version 0.2 vers la version 0.3

Avant de quitter la version 0.2, [résolvez les écritures en attente et changez de stockage en toute sécurité](../guides/recovery.md#switch-traffic-safely).

### Mettre à jour votre application

Mettez à niveau [agent-inside](README.md) avec le [complément MCP](mcp.md) si nécessaire. Le wheel inclut le moteur Rust.

Décorez les recherches typées avec `@tool()`. Conservez la docstring et l’annotation de retour. Passez les fonctions décorées à `Agent(model, tools=[...])`. Pour les questions suivantes, utilisez `agent.thread()`.

Définissez explicitement `enabled` pour MCP. Revérifiez les droits dans le service métier. Avant de changer d’émetteur, retirez les anciens points de terminaison de jetons et révoquez les droits et jetons obsolètes. Exigez une nouvelle autorisation pour la nouvelle ressource.

### Conserver un point de terminaison Chat Completions

Conservez votre URL, votre clé API et l’identifiant du modèle. Changez de connexion avant de démarrer une conversation.

Remplacez le complément `agent-inside[chat]` par `agent-inside` et `openai`. Remplacez `openai_compatible` par `create_openai` de `agent_inside.providers`. Configurez un client `AsyncOpenAI` avec `base_url` et `api_key`, puis passez `create_openai(client)(model_id)` comme [modèle](models.md).

### Migrer une écriture soumise à approbation

Enregistrez les modifications avec les lectures dans `tools`. Chaque action de l’agent nécessite un aperçu et une recherche de reçu (`reconcile`). Fournissez à l’agent un stockage persistant (`storage`) et une version de contrat (`version`). Demandez explicitement une [approbation humaine](../guides/approval.md).

Remplacez `actions` et `contract_version` par `tools` et `version`. Utilisez un fil enregistré à la place de `operation` et `journal` propres à chaque exécution. Acceptez `context`, `revision` (anciennement `expected_version`) et `action_id` uniquement par mot-clé. Utilisez `action_id` pour dédupliquer l’écriture et retrouver son reçu.

[Rouvrez le fil](approval.md#from-a-question-to-a-confirmed-change) pour confirmer ou récupérer une modification. Ne rejouez jamais une décision de la version 0.2 sur une action de la version 0.3.

### Autres changements

| Fonctionnement antérieur | Version 0.3 |
| --- | --- |
| Sélection de modèle et services d’évaluation distincts | Un seul modèle par défaut. Remplacez l’évaluateur avec `reviewer`. Pour un service dédié à l’évaluation de texte, utilisez `provider.decision_model(id)`. Voir les [modèles](models.md#choose-a-separate-reviewer). |
| Gestionnaires HTTP de chat et de reprise | [Un seul point de terminaison authentifié](../guides/http.md) pour les questions, les décisions et la reprise. |
| Stockages distincts pour l’authentification ou les jetons personnels | Réutilisez l’identité vérifiée par l’hôte ou un émetteur OAuth existant. Aucune gestion de jetons. |
| Réponses typées et pièces jointes | Passez les [fichiers et le schéma de sortie](inputs.md#send-an-image) à chaque tour. Limitez les envois dans l’application. |
| Conversations longues | Les [fils](agent.md#agentthread) conservent les échanges récents dans une limite définie, sans résumé automatique. |
| Découpage automatique des résultats | Renvoyez une page depuis le service métier et déclarez son curseur dans l’outil. |
| Traçage | Utilisez `on_progress` et la consommation de tokens déclarée. Aucun exportateur intégré. |

Pour les intégrations antérieures, consultez le [code source de la version 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
