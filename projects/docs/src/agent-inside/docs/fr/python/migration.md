---
title: "Passer de la version 0.2 à la version 0.3"
sourceRevision: 55c294c4b942a785f08b92f8f6be36f791e111590dc528f33b30eeabc7abe7c9
---

Avant de quitter la version 0.2, [résolvez les écritures en attente et changez de stockage en toute sécurité](../concepts/recovery.md#switch-traffic-safely).

## Mettre à jour votre application

Mettez à niveau [agent-inside](README.md) avec le [complément MCP](mcp.md) si nécessaire. Le wheel inclut le moteur Rust.

Décorez les recherches typées avec `@tool()`. Conservez la docstring et l’annotation de retour. Passez les fonctions décorées à `Agent(model, tools=[...])`. Pour les questions suivantes, utilisez `agent.thread()`.

Définissez explicitement `enabled` pour MCP. Revérifiez les droits dans le service métier. Avant de changer d’émetteur, retirez les anciens points de terminaison de jetons et révoquez les droits et jetons obsolètes. Exigez une nouvelle autorisation pour la nouvelle ressource.

### Conserver un point de terminaison Chat Completions

Conservez l’URL du point de terminaison, la clé API et l’identifiant du modèle. Remplacez l’ancienne connexion avant de démarrer votre première conversation.

Remplacez le complément `agent-inside[chat]` par `agent-inside` et `openai`. Remplacez `openai_compatible` par `create_openai` de `agent_inside.providers`. Configurez un client `AsyncOpenAI` avec `base_url` et `api_key`, puis passez `create_openai(client)(model_id)` comme [modèle](models.md).

### Migrer une écriture soumise à approbation

Pour les nouvelles opérations, enregistrez les modifications avec les lectures dans `tools`. Fournissez un aperçu, une recherche de reçu (`reconcile`), un stockage persistant `storage` et une version de contrat `version`. Toute modification exige une approbation explicite.

Remplacez `actions` et `contract_version` par `tools` et `version`. Utilisez un fil enregistré à la place de `operation` et `journal` propres à chaque exécution. Acceptez `context`, `revision` (anciennement `expected_version`) et `action_id` uniquement par mot-clé. Utilisez `action_id` pour dédupliquer l’écriture et retrouver son reçu.

[Rouvrez le fil](drafts.md#from-a-question-to-a-confirmed-change) pour confirmer ou récupérer une modification. Ne rejouez jamais une décision de la version 0.2 sur une action de la version 0.3.

### Autres changements

| Fonctionnement antérieur | Version 0.3 |
| --- | --- |
| Fonction exposée dans l’application, le chat et MCP | Une lecture typée unique. Activez explicitement l’exposition via MCP. |
| Sélection de modèle et services d’évaluation distincts | Un seul modèle par défaut. Remplacez l’évaluateur avec `reviewer`. Pour un service dédié à l’évaluation de texte, utilisez `provider.decision_model(id)`. Voir les [modèles](models.md#choose-a-separate-reviewer). |
| Exécution directe d’une action ou journal d’approbation de l’hôte | Utilisez [un agent sans modèle](drafts.md) pour l’aperçu, l’approbation explicite et la récupération des reçus. |
| Gestionnaires HTTP de chat et de reprise | Un seul point de terminaison authentifié pour une question, une décision ou une restauration. |
| Stockages distincts pour l’authentification ou les jetons personnels | Réutilisez l’identité vérifiée par l’hôte ou un émetteur OAuth existant. Aucune gestion de jetons. |
| Réponses typées et pièces jointes | Passez les [fichiers et le schéma de sortie](models.md#send-an-image) à chaque tour. Limitez les envois dans l’application. |
| Conversations longues | Historique récent limité, sans résumé automatique. |
| Découpage automatique des résultats | Renvoyez une page depuis le service métier et déclarez son curseur dans l’outil. |
| Traçage | Utilisez `on_progress` et la consommation de tokens déclarée. Aucun exportateur intégré. |

Pour les intégrations antérieures, consultez le [code source de la version 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
