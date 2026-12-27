---
title: "Guide de migration (TypeScript)"
sourceRevision: 9cee3ee919ad0afc51f7d108550ca43ef64d92b59bd4ae7758b5d9a4c209b1e5
---

**Vous utilisez encore une version où un modèle vérifie les propositions ?** [Supprimez la configuration du vérificateur](../reference/typescript-models.md#migrate-from-model-review) et examinez la façon dont l’application confirme les modifications. Si vous configurez trois niveaux de modèles, un `router` distinct peut classer les questions.

Avant toute mise à niveau du SDK ou modification d’un contrat d’outil, consultez les [étapes de migration communes](../migration.md#switch-environments-safely) pour le stockage et les opérations en attente. Ce guide détaille les changements de code TypeScript et de formats selon la version de départ.

Vérifiez la version installée depuis le répertoire de l’application.

```sh
npm ls @agent-inside/core @agent-inside/mcp
```

Commencez à la ligne de votre version et descendez dans le tableau. Avec la 0.5.0, par exemple, adaptez d’abord l’envoi des décisions puis examinez les modifications du stockage et de la récupération en 0.6.x.

| Version installée | Changement principal | Vérification |
| --- | --- | --- |
| [0.2](#migrate-from-02-to-03) | Enregistrement des outils et approbation | Les anciennes approbations ne s’appliquent jamais aux nouvelles propositions |
| [0.3.0](#changes-since-030) | Identité de l’action | Les opérations enregistrées restent identifiables après déploiement |
| [0.4.0](#migrate-from-040) | Poursuite et restauration des conversations | L’identifiant du fil permet de rouvrir la conversation initiale |
| [0.5.0](#migrate-from-050) | Envoi des décisions et gestion des erreurs | Vous envoyez l’identifiant de la proposition affichée |
| [0.6.x](#migrate-from-06x) | Stockage et historique | Les stockages sont séparés et la restauration n’affiche la dernière réponse qu’une fois |
| [0.7.x](#migrate-from-07x) | Contrôle des actions et suivi en temps réel | Vérifiez les approbations et les révisions obsolètes, puis attendez le résultat final |

Après examen des changements, [mettez à jour votre application](#update-your-app) puis [vérifiez la migration](#verify-the-migration) avec une réservation test.

## Migrer depuis la version 0.7.x

Pour les actions, [vérifiez la révision approuvée en même temps que `actionId`](../migration.md#check-approval-separately-from-the-operation-id), [levez `VersionConflictError` avant toute écriture fondée sur une révision obsolète](../migration.md#report-a-stale-revision-before-writing) et [utilisez des chaînes pour les grands identifiants](../migration.md#preserve-numeric-action-inputs).

Si seul le résultat final vous intéresse, continuez d’utiliser `agent.run()`. Le SDK n’accepte plus `onProgress`. Pour afficher la progression, [parcourez les événements de `agent.stream()`](agent.md#track-the-agent-loop) et attendez `streamed.result` pour obtenir le résultat du même tour.

Pour les [flux d’événements HTTP](../reference/http.md#streaming), lisez `stage` et la valeur facultative `description` dans l’objet JSON de chaque événement `progress`. Tant que tous les serveurs ne sont pas à jour, acceptez aussi une simple chaîne pour indiquer l’étape. Les nouvelles étapes `tool` et `preview` signalent la sélection de l’outil et la préparation de la proposition. Les clients qui n’affichent que les réponses finales peuvent ignorer `text` et `reset`.

Lorsque vous affichez l’historique renvoyé par `agent.restore()`, lisez directement les champs `role` et `content` de chaque message. Les autres champs peuvent contenir n’importe quelle valeur JSON ou être absents. Si votre code attend un `Record<string, string>[]`, utilisez `history.map(({ role, content }) => ({ role, content }))`. Dans les jeux de données de test, utilisez `Restored['history'][number]` comme type de message.

Les modèles qui ne prennent pas en charge la diffusion en continu doivent implémenter uniquement `doGenerate`. Si `doStream` lève une exception, le SDK termine le tour sans envoyer de nouvelle requête.

`restore()` renvoie désormais la dernière réponse complète dans `output`, même si la question et la réponse dépassent la limite de l’historique. Lors de l’enregistrement d’une réponse structurée, le SDK consigne son format dans l’état opaque du fil. Mettez à jour tous les composants qui lisent ce stockage avant d’enregistrer des réponses structurées. Les anciens SDK peuvent refuser ces fils.

## Migrer depuis la version 0.6.x

### Poursuivre les conversations avec un identifiant de fil

Retirez les paires question-réponse passées à `agent.run()`. Le SDK lit désormais l’historique uniquement dans le fil enregistré.

- Pour [poursuivre une conversation](agent.md#run-the-agent), passez `storage` dès le premier tour. À chaque question de suivi, passez le `threadId` renvoyé avec le même stockage.
- Pour les [informations temporaires](agent.md#give-the-model-information-from-your-app) comme le nombre de convives sélectionné à l’écran, passez `ephemeral` aux tours concernés.

Le SDK n’importe pas l’historique d’autres services de chat. Conservez ces messages dans votre application et ouvrez un nouveau fil pour les échanges à venir.

### Séparer les anciens et nouveaux instantanés

Le SDK actuel ne lit pas les instantanés 0.6.x, même sans résumé. Recréer une ancienne proposition dans le nouvel environnement pourrait modifier deux fois la même réservation. Vérifiez l’opération initiale avec l’ancien SDK et le stockage d’origine.

### Adapter le stockage personnalisé

L’[interface `ThreadStorage`](../reference/typescript-storage.md#load-and-save) possède désormais deux méthodes asynchrones, `load` et `save`. Les adaptateurs intégrés les implémentent déjà.

| Comportement en 0.6.1 | Changements |
| --- | --- |
| `withLock` | Le SDK n’appelle plus cette méthode. Gérez les modifications concurrentes dans `save`. |
| `load(key)` renvoyait un fil existant sous forme de chaîne | `load(id)` renvoie un `Thread`, ou `undefined` si le fil n’existe pas. |
| `save(key, data)` remplaçait une chaîne | `save(id, thread, added)` vérifie la version et valide la suivante de façon atomique. |
| Le SDK préfixait les clés par défaut | Le stockage personnalisé reçoit l’identifiant du fil intact. Limitez l’accès dans l’adaptateur à l’utilisateur autorisé et à la ressource. |

En 0.6.0, le SDK passait l’identifiant intact au même adaptateur à base de chaînes.

À la version 0, créez le fil seulement s’il n’existe pas. Sinon, exigez des versions identiques. En cas de succès, validez `version + 1` et renvoyez `true`. Ne renvoyez `false` qu’en cas de conflit. Levez une exception en cas d’échec du stockage.

### Vérifier les résultats restaurés

Rouvrez l’écran de réservation et vérifiez que la dernière réponse n’apparaît qu’une fois. La réponse restaurée peut déjà figurer à la fin de l’historique.

| Mode de restauration | Contenu à afficher |
| --- | --- |
| `agent.restore()` | Affichez la conversation à partir de `history`. Sans résultat actuel, `status` vaut `null`. |
| Méthode `restore()` d’une action | Un fil valide sans opération en cours renvoie `null`. |
| [Restauration HTTP](../reference/http.md#requests) | JSON et SSE incluent l’historique. Vérifiez les droits d’accès et les endroits où caches et journaux pourraient le conserver. |

Les [longues conversations](../reference/context.md#long-conversations) peuvent nécessiter des appels supplémentaires au modèle pour compresser l’historique.

## Migrer depuis la version 0.5.0

### Traiter un tour interrompu

| Interface | Traitement d’un arrêt |
| --- | --- |
| TypeScript | Intercepter [`AgentError`](../reference/errors.md#when-a-turn-stops) et examiner `reason` et `limitReason` |
| HTTP JSON | Lire `error` plutôt que d’attendre `failed` ou une réponse 500 vide |
| SSE | Lire le motif dans l’événement `error` |

Le [code HTTP](../reference/http.md#http-status-codes) pour `max_steps` et `limit` passe de 429 à 422. Supprimez les nouvelles tentatives automatiques avec temporisation pour ces cas. Pour `max_steps`, précisez la question. Pour `limit`, recherchez `limitReason` et vérifiez la taille des entrées ou le budget de jetons.

### Envoyer la décision avec l’identifiant d’action

Envoyez séparément l’identifiant de la proposition affichée et la décision de l’utilisateur. Si une modification du prix produit une nouvelle proposition, affichez-la et demandez une nouvelle décision pour cet identifiant.

| Décision | Ancien format | Format actuel |
| --- | --- | --- |
| Approuver | `{ approve: id }` | `{ actionId: id, action: 'approve' }` |
| Refuser | `{ reject: id }` | `{ actionId: id, action: 'reject' }` |

À l’appel de `agent.run()` ou d’une fonction d’action, incluez `context` et `storage` dans le même objet. Limitez le stockage à l’utilisateur et à la réservation.

### Mettre à jour ensemble le client et le serveur HTTP

Mettez à jour les deux côtés du [point de terminaison HTTP](../examples/http.md) lors du même déploiement. Envoyez `actionId` et `action` dans le corps. Les anciennes décisions renvoient HTTP 400. Les rappels de l’hôte MCP renvoient toujours un booléen.

## Migrer depuis la version 0.4.0

### Remplacer les méthodes de fil par des appels à l’agent

Remplacez `agent.thread()` par des [appels à l’agent](agent.md#run-the-agent). Retirez `storage` du constructeur et passez à chaque appel, y compris `handle`, un stockage limité à l’utilisateur authentifié et à la ressource. Omettez `storage` pour une consultation ponctuelle seulement si aucune action n’est enregistrée. Sinon, tout appel exige un stockage, même en lecture. Pour poursuivre une conversation, même en mémoire, passez le stockage et gardez le `threadId` renvoyé.

| v0.4.0 | SDK actuel |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, { context, storage })` |
| `agent.thread({ id }).run(question)` | `agent.run(question, { threadId: id, context, storage })` |
| `thread.resume({ actionId, approved: true })` | `agent.run({ actionId, action: 'approve', context, storage })` |
| `thread.resume({ actionId, approved: false })` | `agent.run({ actionId, action: 'reject', context, storage })` |
| `thread.restore()` | `agent.restore(id, { context, storage })` |

Avec MCP, mettez à jour `@agent-inside/core` et `@agent-inside/mcp` ensemble.

- Remplacez `invoke()` par un [appel direct de l’outil](README.md#1-call-the-tool-directly).
- Là où `allowed()` contrôlait la visibilité, réutilisez le prédicat passé à `enabled`. Vous pouvez choisir les éléments à afficher sans exécuter l’outil.
- Les méthodes `run()`, `handle()` et `restore()` lèvent une exception pour une propriété inconnue. Remplacez `token_budget` par `tokenBudget` et `approvalTimeout` par `approvalTimeoutMs`.

### Vérifier les identifiants enregistrés et les requêtes HTTP

Utilisez les UUID du SDK pour les questions de suivi. Les identifiants de fil personnalisés ne sont pas transférables. Ouvrez une conversation sans identifiant et associez l’UUID renvoyé à l’identifiant applicatif. Récupérez les reçus associés aux anciens identifiants dans l’ancien environnement.

Traitez les identifiants d’action comme des chaînes opaques de 76 caractères actuellement. Utilisez des colonnes texte pour les clés d’idempotence et les identifiants de reçus. Vérifiez les limites de longueur en aval. Mettez à jour tous les workers pouvant reprendre un fil avant de modifier les délais d’approbation. Les anciens moteurs peuvent refuser le champ de durée.

Pour [HTTP](../examples/http.md), remplacez les trois champs de décision par `actionId` et `action`. Lisez `status` et `output` et gérez les événements SSE `error`. Dans les filtres des journaux de tours, remplacez `resume` par `approve` et `reject`.

## Mettre à jour l’application

Vérifiez chaque utilisation d’une ancienne API dans votre application.

### Gérer les résultats et les échecs

Remplacez `finishReason` et `actionStatus` par [`result.status`](../reference/typescript-agent.md#async-agentrun). Une réponse donne `completed`, une écriture effectuée `executed` et une proposition refusée `rejected`. Lisez les textes, réponses typées et confirmations publiques dans `output`.

Vérifiez les décomptes de jetons dans les [journaux de tours](../reference/logging.md). Traitez `outcome_unknown` comme un résultat et vérifiez le service d’origine avant toute nouvelle tentative d’écriture.

### Appeler directement les actions

Les agents exigent désormais un modèle. Remplacez les propositions de formulaire désignant une action par son nom par un [appel direct depuis le formulaire](approval.md#request-approval-in-a-form). Les rappels d’approbation MCP reçoivent directement le résultat en attente et le contexte de confiance. Fournissez une fabrique de stockage limitée à l’appelant.

Appels de fonction, formulaires et MCP stockent chacun une seule action sous un identifiant d’outil stable. Pour [restaurer une nouvelle proposition MCP via l’action](../examples/typescript-mcp.md#recover-a-missed-response), passez la version du serveur.

### Séparer les devis de l’approbation

Remplacez `previewInChat` par `preview`. Pour les prix, enregistrez une consultation réutilisant le calcul du prix et ne renvoyant que les champs publics. Contrôlez son accès séparément. Ne l’enregistrez auprès de MCP que si les clients en ont besoin.

Traitez un devis comme une consultation ordinaire. N’affichez une modification comme enregistrée que lorsque le service renvoie un reçu.

Vérifiez les noms des outils autorisés dans les fils enregistrés. Pour garder la liste, enregistrez la consultation sous `preview_<name>` avec les mêmes droits. Si le sens de l’opération reste identique, conservez l’identifiant d’outil et la version du contrat de l’action.

### Lire les propositions en attente

Vérifiez `result.status === 'pending'` à la demande initiale et en cas de modification des conditions. Le SDK a supprimé le motif de fin `interrupted`, `result.interrupt` et `result.preview`. Lisez `toolId`, `summary`, `changes`, `warnings` et `expiresAt` directement dans le résultat puis [affichez la proposition et demandez une décision](approval.md#request-approval-in-chat).

Adaptez les [clients JSON et SSE](../reference/http.md#pending-approval) et les filtres de journaux pour traiter `pending`. HTTP utilise des champs camelCase au premier niveau.

### Gérer les erreurs dans l’application

Retirez `reconcile` des définitions d’outils et filtres de journaux. Interceptez les exceptions des consultations, aperçus, vérifications d’approbation et écritures dans le code appelant l’action ou `agent.run()`. Enregistrez l’identifiant du fil et `actionId` avant approbation.

Pour les instantanés compatibles, restaurez les reçus du chat avec l’enregistrement initial des outils. Si le stockage contient seulement une réservation d’écriture, `restore()` renvoie `outcome_unknown` sans interroger le service. [Vérifiez l’opération initiale](../reference/errors.md#when-the-outcome-is-unknown) avant de proposer une autre modification. Le SDK ne répétera pas l’écriture.

### Migrer les aperçus directs

Les actions exigent une approbation par défaut. Passez un `storage` délimité à la fonction ou à l’agent. Seul le code de confiance de l’hôte peut définir `preview: false`, et seulement si l’application autorise l’exécution immédiate. Un appel immédiat renvoie le résultat métier validé sans l’enregistrer dans un fil.

Écartez les empreintes en attente. [Appelez la fonction](approval.md#test-what-happens-when-the-price-changes) pour afficher une nouvelle proposition. Envoyez l’`actionId` affiché par le même canal. Redemandez une décision si les conditions changent.

## Changements depuis la version 0.3.0

### Identifier les actions d’un déploiement à l’autre

Donnez à chaque action utilisant `preview` un `id` stable, par exemple `id: 'booking.update'`. Les consultations peuvent l’omettre. Les identifiants doivent être uniques au sein de l’agent ou du serveur MCP. Conservez les noms d’outils existants.

Si l’identifiant d’outil initial manque à une proposition enregistrée ou à une écriture réservée, le SDK actuel lève une exception et consigne `thread_conflict` si un enregistreur est configuré.

### Vérifier la validation des entrées

Vérifiez les transformations de schéma des actions d’agent et MCP. Renvoyez des données JSON simples même si vous renvoyiez des instances de classe auparavant.

## Migrer de 0.2 à 0.3

Cette section part des nouveautés de la 0.3 pour adapter le code 0.2 au SDK actuel. La [liste des autres changements](#other-changes) décrit le comportement à la sortie de la 0.3.

### Mettre à jour l’application

Mettez à jour ensemble le [SDK principal](README.md) et les [paquets MCP et d’authentification](../examples/typescript-mcp.md) utilisés. Le SDK publié inclut le moteur Rust.

Retirez `kind: ToolKind.Read` des consultations et définissez `outputSchema` pour les résultats publics. Laissez TypeScript déduire la table des outils pour vérifier les arguments d’action et les exigences de stockage. Dans NestJS, montez le [gestionnaire HTTP](../examples/http.md) sur une route authentifiée existante.

Pour MCP, définissez `enabled` explicitement et revérifiez les droits dans le service métier. Avant de changer d’émetteur, désactivez l’ancien point de terminaison des jetons et révoquez les autorisations et jetons inutilisés. Obtenez une nouvelle autorisation pour la nouvelle ressource.

### Migrer le routage des modèles

La version 0.3 a supprimé le routage automatique. Avec le SDK actuel, passez [trois modèles](agent.md#route-questions-by-difficulty) à `model` pour orienter chaque question.
Définissez `router` pour choisir un modèle distinct pour la classification.

### Conserver votre point de terminaison Chat Completions

Réutilisez votre URL, votre clé d’API et votre identifiant de modèle. Actualisez les réglages de connexion avant de démarrer une conversation.

Remplacez `openAICompatible` de `@agent-inside/core/provider`. Importez `createOpenAI` de `@ai-sdk/openai` et passez `createOpenAI({ baseURL, apiKey }).chat(id)` comme [modèle](agent.md#choose-a-model-for-the-task).

### Migrer les écritures soumises à approbation

Enregistrez les modifications et consultations dans `tools`. Chaque action de l’agent exige un aperçu. Définissez la `version` du contrat sur l’agent et passez un `storage` persistant à chaque appel. Obtenez l’[approbation explicite de l’utilisateur](approval.md).

Retirez `kind: ToolKind.Action` et `approval`. Lorsque `result.status === 'pending'`, utilisez `result.actionId` pour la décision. Remplacez `idempotencyKey` par `actionId` à l’exécution et `expectedVersion` par `revision` à la validation.

[Rouvrez le fil](approval.md#recover-when-no-response-arrives-after-approval) pour vérifier ou récupérer la modification. N’appliquez jamais une décision 0.2 à une action 0.3.

### Autres changements

| Comportement antérieur | Comportement en 0.3 |
| --- | --- |
| Gestionnaires HTTP distincts pour le chat et la reprise | [Un point de terminaison authentifié](../examples/http.md) traite questions, décisions et récupération. |
| Authentification distincte ou stockage de jetons personnels | Réutilisez l’identité vérifiée par l’hôte ou l’émetteur OAuth existant sans gestion séparée des jetons. |
| Réponses typées et pièces jointes | Passez les [fichiers et le schéma de sortie](agent.md#attach-images-and-pdfs) par tour et limitez les téléversements dans l’application. |
| Conversations longues | Les [fils](storage.md#choose-a-storage-format) conservent un nombre limité d’échanges récents sans résumé automatique. |
| Pagination automatique des résultats | Renvoyez une page à la fois depuis le service métier et déclarez un curseur sur l’outil. |
| Paquet de traçage dédié | Utilisez les événements de progression et les décomptes de jetons déclarés. Aucun exportateur n’est fourni. |
| Exemples de frameworks et de déploiement | Voir [NestJS serverless](../../examples/typescript/serverless-nestjs/) et les exemples exécutables de services, HTTP, SQL et MCP dans les [tests](../../test) et le [Playground](../../playground). |

Voir les [sources de la version 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0) pour les anciennes intégrations.

## Vérifier la migration

Avant de basculer le trafic de production, essayez ceci sur une réservation test.

1. [Vérifiez les disponibilités](tools.md#1-test-without-a-model). Attendez-vous à 19:00 et 20:00 pour quatre, uniquement 20:00 pour six.
2. [Rouvrez la conversation](agent.md#retrieve-a-conversation). Le même utilisateur doit voir la question puis la réponse, et un autre utilisateur ne doit pas y accéder.
3. [Changez le prix avant approbation](approval.md#ask-again-when-the-price-changes). Approuver la proposition à 200 $ doit laisser la réservation intacte. Approuver celle à 220 $ doit la modifier exactement une fois.
4. [Simulez une réponse perdue après validation de la modification](approval.md#recover-when-no-response-arrives-after-approval). Vérifiez le résultat initial sans renvoyer la modification.
