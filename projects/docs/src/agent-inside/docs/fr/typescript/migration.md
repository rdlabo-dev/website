---
title: "Migration · TypeScript"
sourceRevision: 301c7101fc9b83a536f8ebd15111fd30583db576be2fe16b71686aeff18d46b3
---

## Changements depuis la version 0.3.0

Attribuez à chaque action utilisant `preview` ou `previewInChat` un `id` stable, par exemple `tool({ ...options, id: 'booking.update' })`. Les lectures peuvent s’en passer. Tous les identifiants fournis doivent être uniques au sein d’un agent ou d’un serveur MCP. Conservez le nom existant de l’outil.

Avant le déploiement, [vérifiez les approbations et les écritures en attente](../guides/recovery.md#switch-traffic-safely). Si une offre enregistrée ou une écriture prise en charge ne contient pas l’identifiant d’outil d’origine, la reprise renvoie `thread_conflict`. Interrogez le service d’origine avec l’identifiant d’action avant de réessayer une écriture.

Conservez `reconcile` et le stockage pour les agents et MCP. L’appel direct de l’outil est facultatif et entraîne par défaut une exécution immédiate. Un gestionnaire partagé doit tenir compte de l’absence de `revision` et de `actionId` lors des [appels directs](approval.md#define-an-action).

Vérifiez les transformations de schéma des actions des agents et de MCP. Renvoyez des données JSON simples, y compris lorsqu’une transformation renvoyait auparavant une instance de classe.

## Mise à niveau de la version 0.2 vers la version 0.3

Avant de quitter la version 0.2, [résolvez les écritures en attente et changez de stockage en toute sécurité](../guides/recovery.md#switch-traffic-safely).

### Mettre à jour votre application

Mettez à niveau ensemble le [SDK principal](README.md) et les [paquets MCP ou d’authentification](mcp.md) utilisés. Les SDK publiés incluent le moteur Rust.

Retirez `kind: ToolKind.Read` des lectures. Fournissez `outputSchema` pour le résultat public. Remplacez `agent.startThread()` par `agent.thread()`. Laissez TypeScript déduire le type de la table des outils pour vérifier les arguments des actions et le stockage requis. Avec NestJS, montez le [gestionnaire HTTP](../guides/http.md) dans votre route authentifiée existante.

Définissez explicitement `enabled` pour MCP. Revérifiez les droits dans le service métier. Avant de changer d’émetteur, retirez les anciens points de terminaison de jetons et révoquez les droits et jetons obsolètes. Exigez une nouvelle autorisation pour la nouvelle ressource.

### Conserver un point de terminaison Chat Completions

Conservez votre URL, votre clé API et l’identifiant du modèle. Changez de connexion avant de démarrer une conversation.

Remplacez `openAICompatible` de `@agent-inside/core/provider`. Installez `@ai-sdk/openai@4`, importez `createOpenAI` depuis `@ai-sdk/openai` et passez `createOpenAI({ baseURL, apiKey }).chat(id)` comme [modèle](models.md).

### Migrer une écriture soumise à approbation

Enregistrez les modifications avec les lectures dans `tools`. Chaque action de l’agent nécessite un aperçu et une recherche de reçu (`reconcile`). Fournissez à l’agent un stockage persistant (`storage`) et une version de contrat (`version`). Demandez explicitement une [approbation humaine](../guides/approval.md).

Supprimez `kind: ToolKind.Action` et `approval`. Utilisez `result.actionId` si `result.interrupt` est présent. Passez cet identifiant à `resume` dans `actionId` à la place de `interruptId`. Lors de l’exécution et de la recherche du reçu, `actionId` remplace `idempotencyKey`. À la validation de la transaction, utilisez `revision` au lieu de `expectedVersion`.

[Rouvrez le fil](approval.md#from-a-question-to-a-confirmed-change) pour confirmer ou récupérer une modification. Ne rejouez jamais une décision de la version 0.2 sur une action de la version 0.3.

### Autres changements

| Fonctionnement antérieur | Version 0.3 |
| --- | --- |
| Sélection de modèle et services d’évaluation distincts | Un seul modèle par défaut. Remplacez l’évaluateur avec `reviewer`. Pour un service dédié à l’évaluation de texte, utilisez `provider.decisionModel(id)`. Voir les [modèles](models.md#choose-a-separate-reviewer). |
| Gestionnaires HTTP de chat et de reprise | [Un seul point de terminaison authentifié](../guides/http.md) pour les questions, les décisions et la reprise. |
| Stockages distincts pour l’authentification ou les jetons personnels | Réutilisez l’identité vérifiée par l’hôte ou un émetteur OAuth existant. Aucune gestion de jetons. |
| Réponses typées et pièces jointes | Passez les [fichiers et le schéma de sortie](inputs.md#send-an-image) à chaque tour. Limitez les envois dans l’application. |
| Conversations longues | Les [fils](agent.md#agentthread) conservent les échanges récents dans une limite définie, sans résumé automatique. |
| Découpage automatique des résultats | Renvoyez une page depuis le service métier et déclarez son curseur dans l’outil. |
| Paquet de traçage dédié | Rappel de progression et consommation de tokens déclarée. Aucun exportateur intégré. |
| Exemples de frameworks et de déploiement | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) et scénarios exécutables de service, HTTP, SQL et MCP dans [test](../../test) et le [Playground](../../playground). |

Pour les intégrations antérieures, consultez le [code source de la version 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
