---
title: Différences entre les SDK
sourceRevision: 772a078a2d0a4af11c9c4325bc7d19c971176b6945f082268c5bd7e5c26572a6
---

L’[API TypeScript](typescript/reference.md) définit les opérations partagées de l’agent et des fils. L’[API Python](python/reference.md) utilise `Agent(...)` pour `createAgent(...)` et le snake case pour des méthodes comme `run_streamed`. La génération de l’API vérifie les deux ensembles de méthodes, `tool` et `ToolKind`.

Les deux SDK peuvent vérifier les disponibilités et exiger une approbation avant toute écriture. Choisissez la version adaptée à votre application et à son stockage.

| Tâche | TypeScript | Python |
| ----------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Partager une recherche | Réutiliser une lecture Core | Réutiliser une lecture typée avec le complément `mcp`. |
| Examiner des lectures liées | Core peut déduire des [résumés des champs](typescript/tools.md#reviewing-related-reads) des lectures proposées | L’évaluateur intégré de Chat Completions utilise les mêmes résumés issus des [fonctions typées](python/tools.md#validate-a-read-result). |
| Interpréter les dates relatives | Passer la date d’activité de l’établissement dans [instructions d’exécution](typescript/tools.md#dates-in-portable-tools). | Transmettre les mêmes informations dans [instructions d’exécution](python/tools.md#dates-in-portable-tools). |
| Limiter l’accès | Définir `enabled` sur l’outil avec un contexte fiable. | Définir `enabled` sur l’outil avec un contexte fiable. |
| Écrire via MCP | Consommer l’approbation de l’hôte pour les actions protégées | Exposer des [actions versionnées](python/mcp.md#offer-a-change) avec une opération et un journal de l’hôte. |
| Étudier une modification | Fournir uniquement `preview` au chat. Enregistrer les estimations indépendantes comme lectures. | Fournir [`preview`](python/tools.md#preview-a-change) au chat. Enregistrer les estimations indépendantes comme lectures. |
| Approuver et reprendre | Utiliser une exécution versionnée, un stockage verrouillé et des reçus métier | Utiliser `contract_version`, un identifiant d’opération stable et le journal d’origine |
| Poursuivre une conversation | Utiliser un fil | [Créer ou reprendre un fil](python/conversations.md) par identifiant dans un stockage à portée limitée. |
| Afficher une réponse | Passer un schéma de sortie | Passer un [type de retour](python/api.md#structured-answers) et utiliser `result.output`. |
| Limiter les résultats | `toModelOutput`, `paginate` | [Sélectionner les champs et paginer](python/tools.md#select-public-fields) avec `@tool(kind=ToolKind.READ)`. |
| Préparer une modification | `ToolKind.Proposal` | [Register proposals](python/tools.md#draft-a-change). |
| Annuler une modification en attente | Refuser une interruption | [Refuser l’interruption](python/conversations.md#resume-an-action) avec `approved=False`. |
| Alimenter une interface | Requête et réponse Fetch | [Starlette JSON or SSE](python/api.md#agenthandle). |
| Étendre MCP | Options du serveur et catalogue | [Official SDK handlers](python/mcp.md#resources-and-prompts). |

TypeScript utilise Standard Schema et prend en charge la préparation de requêtes propres à l’application. Python accepte les [annotations prises en charge](python/tools.md#define-inputs) et confie l’analyse HTTP personnalisée au framework. En Python, la reprise d’une lecture relance la question et peut répéter les lectures et l’inférence. La reprise des écritures utilise le journal métier. Chaque version possède ses propres mécanismes de stockage des fils et ses propres curseurs.

Conservez les opérations en attente dans leur environnement et leur stockage d’origine. Aucun des SDK ne fournit de transaction couvrant à la fois la base de données de l’hôte et un service externe.

Les deux SDK testent le [contrat commun des outils](tool-contract.md) avec les mêmes [données de test d’approbation](../test/fixtures/tool-contract/approval.v1.json). Les guides [TypeScript](typescript/confirmation.md) et [Python](python/confirmation.md) décrivent le stockage attendu par chaque SDK.
