---
title: "Passer de la version 0.2 à la version 0.3"
sourceRevision: 669dc9e673472746b9ff4c0e691ddd6ae9d04fbe238ced21c4d1f6330d43231c
---

Avant de quitter la version 0.2, [résolvez les écritures en attente et changez de stockage en toute sécurité](../concepts/recovery.md#switch-traffic-safely).

## Mettre à jour votre application

Mettez à niveau ensemble le [SDK principal](README.md) et les [paquets MCP ou d’authentification](mcp.md) utilisés. Les SDK publiés incluent le moteur Rust.

Retirez `kind: ToolKind.Read` des lectures. Fournissez `outputSchema` pour le résultat public. Remplacez `agent.startThread()` par `agent.thread()`. Laissez TypeScript déduire le type de la table des outils pour vérifier les arguments des actions et le stockage requis. Avec NestJS, montez le [gestionnaire HTTP](../../BUILD.md#app-http-endpoint) dans votre route authentifiée existante.

Définissez explicitement `enabled` pour MCP. Revérifiez les droits dans le service métier. Avant de changer d’émetteur, retirez les anciens points de terminaison de jetons et révoquez les droits et jetons obsolètes. Exigez une nouvelle autorisation pour la nouvelle ressource.

### Conserver un point de terminaison Chat Completions

Conservez l’URL du point de terminaison, la clé API et l’identifiant du modèle. Remplacez l’ancienne connexion avant de démarrer votre première conversation.

Remplacez `openAICompatible` de `@agent-inside/core/provider`. Installez `@ai-sdk/openai@4`, importez `createOpenAI` depuis `@ai-sdk/openai` et passez `createOpenAI({ baseURL, apiKey }).chat(id)` comme [modèle](models.md).

### Migrer une écriture soumise à approbation

Pour les nouvelles opérations, enregistrez les modifications avec les lectures dans `tools`. Fournissez un aperçu, une recherche de reçu (`reconcile`), un stockage persistant `storage` et une version de contrat `version`. Toute modification exige une approbation explicite.

Supprimez `kind: ToolKind.Action` et `approval`. Utilisez `result.actionId` si `result.interrupt` est présent. Passez cet identifiant à `resume` dans `actionId` à la place de `interruptId`. Lors de l’exécution et de la recherche du reçu, `actionId` remplace `idempotencyKey`. À la validation de la transaction, utilisez `revision` au lieu de `expectedVersion`.

[Rouvrez le fil](drafts.md#from-a-question-to-a-confirmed-change) pour confirmer ou récupérer une modification. Ne rejouez jamais une décision de la version 0.2 sur une action de la version 0.3.

### Autres changements

| Fonctionnement antérieur | Version 0.3 |
| --- | --- |
| Fonction exposée dans l’application, le chat et MCP | Une lecture typée unique. Activez explicitement l’exposition via MCP. |
| Sélection de modèle et services d’évaluation distincts | Un seul modèle par défaut. Remplacez l’évaluateur avec `reviewer`. Pour un service dédié à l’évaluation de texte, utilisez `provider.decisionModel(id)`. Voir les [modèles](models.md#choose-a-separate-reviewer). |
| Exécution directe d’une action ou journal d’approbation de l’hôte | Utilisez [un agent sans modèle](drafts.md) pour l’aperçu, l’approbation explicite et la récupération des reçus. |
| Gestionnaires HTTP de chat et de reprise | Un seul point de terminaison authentifié pour une question, une décision ou une restauration. |
| Stockages distincts pour l’authentification ou les jetons personnels | Réutilisez l’identité vérifiée par l’hôte ou un émetteur OAuth existant. Aucune gestion de jetons. |
| Réponses typées et pièces jointes | Passez les [fichiers et le schéma de sortie](models.md#send-an-image) à chaque tour. Limitez les envois dans l’application. |
| Conversations longues | Historique récent limité, sans résumé automatique. |
| Découpage automatique des résultats | Renvoyez une page depuis le service métier et déclarez son curseur dans l’outil. |
| Paquet de traçage dédié | Rappel de progression et consommation de tokens déclarée. Aucun exportateur intégré. |
| Exemples de frameworks et de déploiement | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) et scénarios exécutables de service, HTTP, SQL et MCP dans [test](../../test) et le [Playground](../../playground). |

Pour les intégrations antérieures, consultez le [code source de la version 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
