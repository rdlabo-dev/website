---
title: "Guide de migration (Python)"
sourceRevision: a5274955a41aacf2024ed85c6f1697a474aea331ed416895009e31e530f1ff4c
---

**Vous utilisez encore une version où un modèle vérifie les propositions ?** [Supprimez la configuration du vérificateur](../reference/python-models.md#migrate-from-model-review) et examinez la façon dont l’application confirme les modifications. Si vous configurez trois niveaux de modèles, un `router` distinct peut classer les questions.

Commencez par la version installée. Si vous conservez les fils, vérifiez les changements de format de stockage avant de changer d’environnement.

## Migrer depuis la version 0.7.x

Pour les actions, [vérifiez la révision approuvée en même temps que `action_id`](../migration.md#check-approval-separately-from-the-operation-id), [levez `VersionConflictError` avant toute écriture fondée sur une révision obsolète](../migration.md#report-a-stale-revision-before-writing) et [utilisez des chaînes pour les grands identifiants](../migration.md#preserve-numeric-action-inputs).

Les propositions d’action directes utilisent désormais la validation JSON, y compris lors de l’approbation d’une proposition enregistrée. Par exemple, un paramètre `date | str` peut recevoir une `date` pour une chaîne de date ISO. Les lectures directes et les appels immédiats avec `preview=False` utilisent toujours la validation Python. Si ce changement modifie le comportement d’une action, traitez les propositions en attente avec l’ancien SDK et changez la version du contrat de l’outil avant la mise à niveau.

Si seul le résultat final vous intéresse, continuez d’utiliser `agent.run()`. Le SDK n’accepte plus `on_progress`. Pour afficher la progression, [parcourez les événements de `agent.stream()`](agent.md#track-the-agent-loop) et attendez `streamed.result` pour obtenir le résultat du même tour.

Pour les [flux d’événements HTTP](../reference/http.md#streaming), lisez `stage` et la valeur facultative `description` dans l’objet JSON de chaque événement `progress`. Tant que tous les serveurs ne sont pas à jour, acceptez aussi une simple chaîne pour indiquer l’étape. Les nouvelles étapes `tool` et `preview` signalent la sélection de l’outil et la préparation de la proposition. Les clients qui n’affichent que les réponses finales peuvent ignorer `text` et `reset`.

Configurez les outils, le modèle et la version à la création de l’instance `Agent`. Utilisez `enabled` pour modifier la disponibilité à chaque appel. Pour un modèle personnalisé, implémentez `generate` pour `run()` et `stream()`. L’agent n’utilise plus de méthode `generate_stream` personnalisée.

`restore()` renvoie désormais la dernière réponse complète dans `output`, même si la question et la réponse dépassent la limite de l’historique. Lors de l’enregistrement d’une réponse structurée, le SDK consigne son format dans l’état opaque du fil. Mettez à jour tous les composants qui lisent ce stockage avant d’enregistrer des réponses structurées. Les anciens SDK peuvent refuser ces fils.

## Migrer depuis la version 0.6.x

### Poursuivre les conversations avec un identifiant de fil

Retirez les paires question-réponse passées à `agent.run()`. Le SDK lit désormais l’historique uniquement dans le fil enregistré.

- Pour [poursuivre une conversation](agent.md#run-the-agent), passez `storage` dès le premier tour. À chaque question de suivi, passez le `thread_id` renvoyé avec le même stockage.
- Pour les [informations temporaires](agent.md#give-the-model-information-from-your-app) comme le nombre de convives sélectionné à l’écran, passez `ephemeral` aux tours concernés.

Le SDK n’importe pas l’historique d’autres services de chat. Conservez ces messages dans votre application et ouvrez un nouveau fil pour les échanges à venir.

### Séparer les anciens et nouveaux instantanés

Utilisez l’ancien SDK et le stockage initial pour traiter les propositions en attente et vérifier les écritures au résultat inconnu. Enregistrez les nouveaux fils dans un autre espace de noms. Le nouveau SDK ne lit pas les anciens instantanés, même sans résumé. Voir [Changement d’environnement et retour en arrière](../migration.md#incompatible-storage-formats).

### Adapter le stockage personnalisé

Le [protocole `ThreadStorage`](../reference/python-storage.md#load-and-save) possède désormais deux méthodes asynchrones, `load` et `save`. Les adaptateurs intégrés les implémentent déjà.

| Comportement en 0.6.1 | Changements |
| --- | --- |
| `with_lock` | Le SDK n’appelle plus cette méthode. Gérez les modifications concurrentes dans `save`. |
| `load(key)` renvoyait un fil existant sous forme de chaîne | `load(thread_id)` renvoie un `Thread`, ou `None` si le fil n’existe pas. |
| `save(key, data)` remplaçait une chaîne | `save(thread_id, thread, added)` vérifie la version et valide la suivante de façon atomique. |
| Le SDK préfixait les clés par défaut | Le stockage personnalisé reçoit l’identifiant du fil intact. Limitez l’accès dans l’adaptateur à l’utilisateur autorisé et à la ressource. |

Remplacez aussi le gestionnaire de contexte de ligne de la version 0.6.0 par ces deux méthodes.

À la version 0, créez le fil seulement s’il n’existe pas. Sinon, exigez des versions identiques. En cas de succès, validez `version + 1` et renvoyez `True`. Ne renvoyez `False` qu’en cas de conflit. Levez une exception en cas d’échec du stockage.

### Vérifier les résultats restaurés

La restauration d’un chat renvoie `history` et le dernier résultat enregistré, même pour les agents en lecture seule. En l’absence de résultat actuel, vérifiez que `status` vaut `None`. Pour un fil valide sans opération en cours, la restauration d’un outil autonome renvoie toujours `None`. La [restauration HTTP](../reference/http.md#requests) renvoie les anciens messages en JSON et SSE. Avant migration, vérifiez l’accès aux conversations, la mise en cache et la journalisation.

Les [longues conversations](../reference/context.md#long-conversations) peuvent nécessiter des appels supplémentaires au modèle pour compresser l’historique.

## Migrer depuis la version 0.5.0

### Traiter un tour interrompu

Interceptez [`AgentError`](../reference/errors.md#when-a-turn-stops) de `agent_inside` et examinez `reason` et `limit_reason`. Dans les clients HTTP et SSE, distinguez `max_steps` de `limit`, lisez le champ facultatif `limitReason` et traitez `error` au lieu d’attendre `failed` ou une réponse 500 vide. Le [statut des réponses JSON](../reference/http.md#http-status-codes) pour `limit` et `max_steps` passe de 429 à 422. Supprimez la temporisation automatique pour ces arrêts. Les clients en streaming reçoivent toujours des événements d’erreur.

### Adapter les pièces jointes et les annotations d’outils

Remplacez les tuples de fichiers par des [dictionnaires de pièces jointes](agent.md#attach-images-and-pdfs) dans les appels et fournisseurs personnalisés. Restreignez l’union `Result` avec `result.status` avant de lire la proposition. Retirez l’instanciation directe et les contrôles `isinstance(value, Result)`. Fournissez une docstring non vide pour chaque outil enregistré auprès d’un agent ou de MCP et une chaîne unique par alias de validation d’entrée.

### Envoyer la décision avec l’identifiant d’action

Remplacez `approve=key` par `action_id=key, action="approve"` et `reject=key` par `action_id=key, action="reject"`. Renommez tout paramètre métier nommé `action` sur un outil de modification. Un alias Pydantic permet de conserver le nom transmis.
Passez le stockage délimité et le contexte à `agent.run` ou à la fonction d’action.

### Mettre à jour ensemble le client et le serveur HTTP

Mettez à jour les deux côtés du [point de terminaison HTTP](../examples/http.md) lors du même déploiement. Envoyez `actionId` et `action` dans le corps. Les anciennes décisions renvoient HTTP 400. Les rappels de l’hôte MCP renvoient toujours un booléen.

## Migrer depuis la version 0.4.0

### Remplacer les méthodes de fil par des appels à l’agent

Remplacez `agent.thread()` par des [appels à l’agent](agent.md#run-the-agent). Retirez `storage` du constructeur et passez à chaque appel, y compris `handle`, un stockage limité à l’utilisateur authentifié et à la ressource. Omettez `storage` pour une consultation ponctuelle seulement si aucune action n’est enregistrée. Sinon, tout appel exige un stockage, même en lecture. Pour poursuivre une conversation, même en mémoire, passez le stockage et gardez le `thread_id` renvoyé.

| v0.4.0 | SDK actuel |
| --- | --- |
| `agent.thread().run(question)` | `agent.run(question, context=context, storage=storage)` |
| `agent.thread(id=id).run(question)` | `agent.run(question, thread_id=id, context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=True)` | `agent.run(action_id=key, action="approve", context=context, storage=storage)` |
| `thread.resume(action_id=key, approved=False)` | `agent.run(action_id=key, action="reject", context=context, storage=storage)` |
| `thread.restore()` | `agent.restore(id, context=context, storage=storage)` |

Utilisez `await` à chaque appel. Fixez les limites par appel avec `token_budget` et `approval_timeout_ms`.

### Vérifier les identifiants enregistrés et les requêtes HTTP

Utilisez les UUID du SDK pour les questions de suivi. Avec des identifiants personnalisés, vérifiez les reçus et écritures incertaines dans l’ancien environnement puis démarrez une conversation sans identifiant. L’application conserve la correspondance avec ses propres identifiants.

Traitez les identifiants d’action comme des chaînes opaques de 76 caractères actuellement. Utilisez des colonnes texte pour les clés d’idempotence et les identifiants de reçus. Vérifiez les limites de longueur en aval. Mettez à jour tous les workers pouvant reprendre un fil avant de modifier les délais d’approbation. Les anciens moteurs peuvent refuser le champ de durée.

Pour [HTTP](../examples/http.md), remplacez les trois champs de décision par `actionId` et `action`. Lisez `status` et `output` et gérez les événements SSE `error`. Dans les filtres des journaux de tours, remplacez `resume` par `approve` et `reject`.

## Mettre à jour l’application

Vérifiez chaque utilisation d’une ancienne API dans votre application.

### Gérer les résultats et les échecs

Remplacez `finish_reason` et `action_status` par [`result.status`](../reference/python-agent.md#async-agentrun). Une réponse donne `completed`, une écriture effectuée `executed` et une proposition refusée `rejected`. Lisez les textes, réponses typées et confirmations publiques dans `output`.

Vérifiez les décomptes de jetons dans les [journaux de tours](../reference/logging.md). Traitez `outcome_unknown` comme un résultat et vérifiez le service d’origine avant toute nouvelle tentative d’écriture.

### Appeler directement les actions

Les agents exigent désormais un modèle. Remplacez les propositions de formulaire désignant une action par son nom par un [appel direct de l’action](approval.md#test-what-happens-when-the-price-changes). Les rappels d’approbation MCP reçoivent directement le résultat en attente et le contexte de confiance. Fournissez une fabrique de stockage limitée à l’appelant.

Appels de fonction, formulaires et MCP stockent chacun une seule action sous un identifiant d’outil stable. Pour [restaurer une nouvelle proposition MCP via l’action](../examples/python-mcp.md#recover-a-missed-response), passez la version du serveur.

### Séparer les devis de l’approbation

Remplacez `preview_in_chat` par `preview`. Pour les prix, enregistrez une consultation réutilisant le calcul du prix et ne renvoyant que les champs publics. Contrôlez son accès séparément. Ne l’enregistrez auprès de MCP que si les clients en ont besoin.

Traitez un devis comme une consultation ordinaire. N’affichez une modification comme enregistrée que lorsque le service renvoie un reçu.

Vérifiez les noms des outils autorisés dans les fils enregistrés. Pour garder la liste, enregistrez la consultation sous `preview_<name>` avec les mêmes droits. Si le sens de l’opération reste identique, conservez l’identifiant d’outil et la version du contrat de l’action.

### Lire les propositions en attente

Vérifiez `result.status == "pending"` à la demande initiale et en cas de modification des conditions. Le SDK a supprimé le motif de fin `interrupted`, `result.interrupt` et `result.preview`. Lisez `tool_id`, `summary`, `changes`, `warnings` et `expires_at` directement dans le résultat puis [affichez la proposition et demandez une décision](approval.md#approve-or-reject).

Adaptez les [clients JSON et SSE](../reference/http.md#pending-approval) et les filtres de journaux pour traiter `pending`. HTTP utilise des champs camelCase au premier niveau.

### Gérer les erreurs dans l’application

Retirez `reconcile` des définitions d’outils et filtres de journaux. Interceptez les exceptions des consultations, aperçus, vérifications d’approbation et écritures dans le code appelant l’action ou `agent.run()`. Enregistrez l’identifiant du fil et `action_id` avant approbation.

Pour les instantanés compatibles, restaurez les reçus du chat avec l’enregistrement initial des outils. Si le stockage contient seulement une réservation d’écriture, `restore()` renvoie `outcome_unknown` sans interroger le service. [Vérifiez l’opération initiale](../reference/errors.md#when-the-outcome-is-unknown) avant de proposer une autre modification. Le SDK ne répétera pas l’écriture.

### Migrer les aperçus directs

Les actions exigent une approbation par défaut. Passez un `storage` délimité à la fonction ou à l’agent. Seul le code de confiance de l’hôte peut définir `preview=False`, et seulement si l’application autorise l’exécution immédiate. Un appel immédiat renvoie le résultat métier validé sans l’enregistrer dans un fil.

Écartez les empreintes en attente. [Appelez la fonction](approval.md#test-what-happens-when-the-price-changes) pour afficher une nouvelle proposition. Envoyez l’`action_id` affiché par le même canal. Redemandez une décision si les conditions changent.

## Changements depuis la version 0.3.0

### Identifier les actions d’un déploiement à l’autre

Donnez à chaque action utilisant `preview` un `id` stable, par exemple `@tool(id="booking.update", preview=quote)`. Les consultations peuvent l’omettre. Les identifiants doivent être uniques au sein de l’agent ou du serveur MCP. Conservez les noms d’outils existants.

### Vérifier les écritures en attente avant déploiement

[Vérifiez les approbations et écritures en attente](../migration.md#switch-environments-safely) avant déploiement. Si l’identifiant d’outil initial manque à une proposition enregistrée ou à une écriture réservée, le SDK lève une exception et consigne `thread_conflict` si un enregistreur est configuré. Vérifiez le service d’origine par identifiant d’action avant de réessayer.

### Vérifier la validation des entrées

Le SDK valide aussi les valeurs par défaut des entrées d’outils. Remplacez par exemple `guests: int = "2"` par `guests: int = 2`.
Vérifiez les contraintes `Annotated` de Pydantic, les validateurs et les sérialiseurs. Les appels directs utilisent les noms de paramètres. Les agents et MCP utilisent les alias d’entrée et reçoivent les résultats sérialisés.

## Migrer de 0.2 à 0.3

Avant de quitter la version 0.2, [traitez les écritures en attente et changez de stockage en toute sécurité](../migration.md#switch-environments-safely).

### Mettre à jour l’application

Mettez à jour [agent-inside](README.md) et ajoutez l’[option MCP](../examples/python-mcp.md) si nécessaire. Le paquet wheel inclut le moteur Rust.

Décorez les consultations typées avec `@tool()` en gardant la docstring et l’annotation de retour. Passez les fonctions décorées à `Agent(model, tools=[...])`.

Pour MCP, définissez `enabled` explicitement et revérifiez les droits dans le service métier. Avant de changer d’émetteur, désactivez l’ancien point de terminaison des jetons et révoquez les autorisations et jetons inutilisés. Obtenez une nouvelle autorisation pour la nouvelle ressource.

### Migrer le routage des modèles

La version 0.3 a supprimé le routage automatique. Avec le SDK actuel, passez [trois modèles](agent.md#route-questions-by-difficulty) à `model` pour orienter chaque question.
Le SDK classe les questions avec `routine.generate` et utilise le modèle retenu pour proposer des appels ou répondre. Retirez l’ancien argument `tier` des adaptateurs personnalisés.

### Conserver votre point de terminaison Chat Completions

Réutilisez votre URL, votre clé d’API et votre identifiant de modèle. Actualisez les réglages de connexion avant de démarrer une conversation.

Remplacez `agent-inside[chat]` par `agent-inside` et `openai`. Remplacez `openai_compatible` par `create_openai` de `agent_inside.providers`. Définissez `base_url` et `api_key` sur `AsyncOpenAI`, puis passez `create_openai(client)(model_id)` comme [modèle](agent.md#choose-a-model-for-the-task).

### Migrer les écritures soumises à approbation

Enregistrez les modifications et consultations dans `tools`. Chaque action de l’agent exige un aperçu. Définissez la `version` du contrat sur l’agent et passez un `storage` persistant à chaque appel. Obtenez l’[approbation explicite de l’utilisateur](approval.md).

Remplacez `actions` et `contract_version` par `tools` et `version`. Utilisez un fil enregistré à la place de `operation` et `journal` par exécution. Acceptez `context`, `revision` (anciennement `expected_version`) et `action_id` comme arguments exclusivement nommés. Utilisez `action_id` pour éviter les doublons et retrouver les reçus.

[Rouvrez le fil](approval.md#approve-or-reject) pour vérifier ou récupérer la modification. N’appliquez jamais une décision 0.2 à une action 0.3.

### Autres changements

| Comportement antérieur | Comportement en 0.3 |
| --- | --- |
| Gestionnaires HTTP distincts pour le chat et la reprise | [Un point de terminaison authentifié](../examples/http.md) traite questions, décisions et récupération. |
| Authentification distincte ou stockage de jetons personnels | Réutilisez l’identité vérifiée par l’hôte ou l’émetteur OAuth existant sans gestion séparée des jetons. |
| Réponses typées et pièces jointes | Passez les [fichiers et le schéma de sortie](agent.md#attach-images-and-pdfs) par tour et limitez les téléversements dans l’application. |
| Conversations longues | Les [fils](agent.md#run-the-agent) conservent un nombre limité d’échanges récents sans résumé automatique. |
| Pagination automatique des résultats | Renvoyez une page à la fois depuis le service métier et déclarez un curseur sur l’outil. |
| Traçage | Utilisez les événements de progression de `agent.stream()` et les décomptes de jetons déclarés. Aucun exportateur n’est fourni. |

Voir les [sources de la version 0.2.0](https://github.com/rdlabo-dev/agent-inside/tree/v0.2.0) pour les anciennes intégrations.
