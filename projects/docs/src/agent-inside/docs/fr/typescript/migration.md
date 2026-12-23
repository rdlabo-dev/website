---
title: "Migration · TypeScript"
sourceRevision: 8d9c4cad89be9d863fb7979cfd95e3be08d5050b81e07c5ea7525d6a97c8410c
---

## Mise à niveau depuis la version 0.5.0

Interceptez [`AgentError`](../guides/recovery.md#stopped-turns) de `@agent-inside/core`. Pour les tours interrompus, utilisez `reason` et `limitReason`. Adaptez les clients HTTP et SSE pour distinguer `max_steps` de `limit`, lire le champ facultatif `limitReason` et traiter `error` à la place de `failed` ou d’une réponse 500 vide. Les [réponses JSON](../guides/http.md#http-status-codes) pour `limit` et `max_steps` utilisent désormais 422 au lieu de 429. Supprimez la temporisation automatique pour ces arrêts. Les clients en streaming reçoivent toujours un événement d’erreur.

Remplacez `{ approve: id }` et `{ reject: id }` par `{ actionId: id, action: 'approve' }` et `{ actionId: id, action: 'reject' }`. Passez la paire avec le stockage délimité et le contexte à `agent.run` ou à la fonction d’action.

Mettez à jour [clients HTTP](../guides/http.md) et serveurs ensemble. Envoyez `actionId` et `action` dans le corps de la requête. Les anciens formats de décision renvoient HTTP 400. Les offres existantes conservent leur identifiant et leur échéance. Le rappel de l’hôte MCP renvoie toujours un booléen.

## Mise à niveau depuis la version 0.4.0

Remplacez `agent.thread()` par des [appels à l’agent](agent.md#thread). Retirez `storage` du constructeur. Limitez le stockage à l’utilisateur authentifié et à la ressource à chaque appel, y compris `handle`. Omettez-le pour une lecture ponctuelle. Pour poursuivre une conversation, même en mémoire, fournissez le stockage et conservez le `threadId` renvoyé.

| v0.4.0 | Version actuelle |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, { context, storage })` |
| `agent.thread({ id }).run(question)` | `agent.run(question, { threadId: id, context, storage })` |
| `thread.resume({ actionId, approved: true })` | `agent.run({ actionId, action: 'approve', context, storage })` |
| `thread.resume({ actionId, approved: false })` | `agent.run({ actionId, action: 'reject', context, storage })` |
| `thread.restore()` | `agent.restore(id, { context, storage })` |

Mettez à niveau `@agent-inside/core` et `@agent-inside/mcp` ensemble. Remplacez `invoke` par un appel direct à l’outil. Pour les contrôles de visibilité qui utilisaient `allowed`, réutilisez la politique passée à `enabled` sans appeler l’outil. Le SDK vérifie `enabled` pour les appels directs, le chat et MCP. Vérifiez les noms d’options de `run`, `handle` et `restore`. Les clés inconnues comme `token_budget` ou `approvalTimeout` lèvent désormais une exception. Utilisez `tokenBudget` et `approvalTimeoutMs`.

Pour les questions suivantes, utilisez l’UUID généré par le SDK. Avec un identifiant personnalisé, récupérez les reçus ou écritures incertaines via le SDK puis ouvrez une conversation sans identifiant. Gérez la correspondance avec l’identifiant applicatif dans l’application. [Vérifiez les offres et écritures existantes avant de basculer le trafic](../guides/recovery.md#switch-traffic-safely).

Vérifiez les [limites de stockage et de longueur des identifiants en aval](../guides/approval.md#upgrading-existing-integrations). Les nouveaux identifiants d’action sont des chaînes opaques de 76 caractères actuellement.

Pour [HTTP](../guides/http.md), remplacez la décision à trois champs par `actionId` et `action`. Lisez `status` et `output` et gérez l’événement SSE `error`. Dans les filtres du journal des tours, remplacez `resume` par `approve` et `reject`.

## Gérer les résultats et les échecs

Remplacez `finishReason` et `actionStatus` par [`result.status`](agent.md#async-run). Une réponse donne `completed`, une écriture effectuée `executed` et une offre refusée `rejected`. Lisez les textes, réponses typées et confirmations publiques dans `output`. La restauration d’un fil valide sans offre ni reçu en cours donne `null`.

Consultez le [journal des tours](../guides/context.md#observing-calls) pour les décomptes de jetons. Traitez `outcome_unknown` comme un résultat et vérifiez le service d’origine avant de répéter une écriture.

## Appeler directement les actions

Les agents exigent désormais un modèle. Remplacez les propositions nommées des formulaires par des [appels à l’action](approval.md#call-an-action-as-a-function). Les rappels d’approbation MCP reçoivent directement le résultat en attente avec le contexte de confiance. Fournissez une fabrique de stockage limitée à cet appelant.

Fonctions, formulaires et MCP enregistrent désormais une action unique sous son identifiant d’outil stable. Avant la mise à niveau, terminez les offres en attente sur ces canaux avec l’ancien déploiement ou laissez-les expirer. Utilisez l’ancien déploiement pour récupérer les anciens reçus. Vérifiez les écritures incertaines à l’aide du reçu d’origine avant toute nouvelle demande de modification. Pour les nouvelles offres MCP, [restaurez via l’action](mcp.md#recover-a-lost-reply) avec la version du serveur.

## Séparer estimations et approbation

Remplacez `previewInChat` par `preview`. Pour les questions de prix, enregistrez une lecture qui réutilise la fonction tarifaire et ne renvoie que les champs publics. Contrôlez son accès séparément. Ne l’incluez dans MCP que si ces clients doivent la voir.

Les estimations suivent le parcours de lecture normal. Si des actions sont disponibles, le SDK vérifie aussi après consultation que chaque réponse générée ne prétend pas à tort qu’une opération a abouti. Une erreur peut échapper au vérificateur. Utilisez le reçu de l’action terminée pour montrer qu’une modification a été enregistrée.

Les fils enregistrés vérifient les noms des outils autorisés. Pour garder le même catalogue, enregistrez la lecture sous `preview_<name>` avec les mêmes permissions. Si le sens reste identique, conservez l’identifiant d’outil de l’action et la version du contrat.

## Lire les approbations en attente

Vérifiez `result.status === 'pending'` pour la première offre et tout changement de conditions. L’ancien motif de fin `interrupted` et les propriétés `result.interrupt` et `result.preview` ont été supprimés. Lisez `toolId`, `summary`, `changes`, `warnings` et `expiresAt` directement dans le résultat. [Présentez l’offre et recueillez la décision](approval.md#confirm-or-decline).

Adaptez les [clients JSON et SSE](../guides/http.md#waiting-for-approval) et les filtres de journaux à `pending`. HTTP utilise des champs en camelCase au premier niveau.

## Gérer les erreurs dans l’application

Retirez `reconcile` des définitions d’outils et filtres de journaux. Pour les lectures, aperçus, contrôles d’approbation et écritures, interceptez les exceptions autour de l’action ou de `agent.run()`. Conservez l’identifiant du fil et `actionId` avant l’approbation.

Les reçus du chat restent récupérables avec l’enregistrement initial. Pour une écriture réservée sans reçu, `restore()` renvoie désormais `outcome_unknown` sans interroger le service. [Vérifiez l’opération initiale](../guides/recovery.md#verify-the-receipt) avant de proposer une autre modification. Le SDK ne répète jamais cette écriture.

## Migrer les aperçus directs

Les actions demandent par défaut une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview: false` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate. Les appels immédiats renvoient le résultat métier validé sans stockage du fil.

Écartez les empreintes en attente. [Appelez la fonction](approval.md#call-an-action-as-a-function) pour afficher une nouvelle offre. Envoyez l’`actionId` affiché par la même voie. Renouvelez la confirmation si les conditions changent.

## Changements depuis la version 0.3.0

Donnez à chaque action utilisant `preview` un `id` stable, par exemple `tool({ ...options, id: 'booking.update' })`. Les lectures peuvent l’omettre. Les identifiants fournis doivent être uniques au sein d’un agent ou serveur MCP. Conservez le nom actuel de l’outil.

Avant le déploiement, [vérifiez les approbations et écritures en attente](../guides/recovery.md#switch-traffic-safely). Si l’identifiant d’outil initial manque à une offre enregistrée ou une écriture réservée, le SDK lève une exception. Le journal des tours, si activé, signale `thread_conflict`. Vérifiez le service d’origine par identifiant d’action avant de réessayer.

Vérifiez les transformations de schéma des actions des agents et de MCP. Renvoyez des données JSON simples, y compris lorsqu’une transformation renvoyait auparavant une instance de classe.

## Mise à niveau de la version 0.2 vers la version 0.3

Avant de quitter la version 0.2, [résolvez les écritures en attente et changez de stockage en toute sécurité](../guides/recovery.md#switch-traffic-safely).

### Mettre à jour votre application

Mettez à niveau ensemble le [SDK principal](README.md) et les [paquets MCP ou d’authentification](mcp.md) utilisés. Les SDK publiés incluent le moteur Rust.

Retirez `kind: ToolKind.Read` des lectures. Fournissez `outputSchema` pour le résultat public. Laissez TypeScript inférer la table des outils pour vérifier les arguments des actions et le stockage requis. Avec NestJS, montez le [gestionnaire HTTP](../guides/http.md) dans votre route authentifiée existante.

Définissez explicitement `enabled` pour MCP. Revérifiez les droits dans le service métier. Avant de changer d’émetteur, retirez les anciens points de terminaison de jetons et révoquez les droits et jetons obsolètes. Exigez une nouvelle autorisation pour la nouvelle ressource.

### Conserver un point de terminaison Chat Completions

Conservez votre URL, votre clé API et l’identifiant du modèle. Changez de connexion avant de démarrer une conversation.

Remplacez `openAICompatible` de `@agent-inside/core/provider`. Installez `@ai-sdk/openai`, importez `createOpenAI` depuis `@ai-sdk/openai` et passez `createOpenAI({ baseURL, apiKey }).chat(id)` comme [modèle](models.md).

### Migrer une écriture soumise à approbation

Enregistrez les modifications avec les lectures dans `tools`. Chaque action d’agent exige un aperçu. Définissez une `version` de contrat sur l’agent et passez un `storage` persistant à chaque appel. Gardez l’[approbation humaine](../guides/approval.md) explicite.

Retirez `kind: ToolKind.Action` et `approval`. Lorsque `result.status === 'pending'`, utilisez `result.actionId` pour la décision. À l’exécution, `actionId` remplace `idempotencyKey`. À la validation, utilisez `revision` à la place de `expectedVersion`.

[Rouvrez le fil](approval.md#confirm-or-decline) pour confirmer ou récupérer une modification. Ne réutilisez jamais une décision de la version 0.2 pour une action de la version 0.3.

### Autres changements

| Fonctionnement antérieur | Version 0.3 |
| --- | --- |
| Sélection de modèle et services d’évaluation distincts | Un seul modèle par défaut. Remplacez l’évaluateur avec `reviewer`. Pour un service dédié à l’évaluation de texte, utilisez `provider.decisionModel(id)`. Voir les [modèles](models.md#choose-a-separate-reviewer). |
| Gestionnaires HTTP de chat et de reprise | [Un seul point de terminaison authentifié](../guides/http.md) pour les questions, les décisions et la reprise. |
| Stockages distincts pour l’authentification ou les jetons personnels | Réutilisez l’identité vérifiée par l’hôte ou un émetteur OAuth existant. Aucune gestion de jetons. |
| Réponses typées et pièces jointes | Passez les [fichiers et le schéma de sortie](inputs.md#send-an-image) à chaque tour. Limitez les envois dans l’application. |
| Conversations longues | Les [fils](agent.md#thread) conservent une partie limitée des échanges récents sans résumé automatique. |
| Découpage automatique des résultats | Renvoyez une page depuis le service métier et déclarez son curseur dans l’outil. |
| Paquet de traçage dédié | Rappel de progression et consommation de tokens déclarée. Aucun exportateur intégré. |
| Exemples de frameworks et de déploiement | [Serverless NestJS](../../examples/typescript/serverless-nestjs/) et scénarios exécutables de service, HTTP, SQL et MCP dans [test](../../test) et le [Playground](../../playground). |

Pour les intégrations antérieures, consultez le [code source de la version 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0).
