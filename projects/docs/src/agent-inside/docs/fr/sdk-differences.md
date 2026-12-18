---
title: Différences entre les SDK
sourceRevision: a0b37dc09aabbda312c7e97e3a6b82b976c0bf430bc8b2eb2a1efd5ab2136a85
---

Les deux SDK peuvent vérifier les disponibilités et exiger une approbation avant toute écriture. Choisissez la version adaptée à votre application et à son stockage.

| Tâche | TypeScript | Python |
| --- | --- | --- |
| Partager une recherche | Réutilisez une lecture Core | Réutilisez une lecture typée avec le complément `mcp`. |
| Examiner des lectures liées | Core peut déduire des [résumés de champs](typescript/tools.md#reviewing-related-reads) des lectures proposées | L’évaluateur intégré de Chat Completions utilise les mêmes résumés issus des [fonctions typées](python/tools.md#validate-a-read-result). |
| Limiter l’accès | Utilisez les droits du catalogue ou les outils choisis par l’hôte et vérifiez la cible | Utilisez `enabled` et le contexte de la requête ou sélectionnez les fonctions avec `authorized_tools`. |
| Écrire via MCP | Consommez l’approbation de l’hôte pour les actions protégées | Exposez des [actions versionnées](python/mcp.md#offer-a-change) avec une opération et un journal de l’hôte. |
| Étudier une modification | Autorisez un aperçu du catalogue ou enregistrez `previewOf(action)` | Exposez [un aperçu dérivé](python/tools.md#preview-a-change) avec un contrôle d’accès indépendant. |
| Approuver et reprendre | Utilisez une exécution versionnée, un stockage verrouillé et des reçus métier | Utilisez `contract_version`, un identifiant d’opération stable et le journal d’origine. |
| Poursuivre une conversation | Utilisez un fil | [Créez ou reprenez un fil](python/conversations.md) depuis un instantané ou un stockage à portée limitée. |
| Afficher une réponse | Passez un schéma de sortie | Passez un [type de retour](python/api.md#structured-answers) et utilisez `result.output`. |
| Limiter les résultats | `toModelOutput`, `paginate` | [Sélectionnez les champs et paginez](python/tools.md#select-public-fields) avec `@read`. |
| Préparer une modification | `ToolKind.Proposal` | [Enregistrez des propositions](python/tools.md#draft-a-change). |
| Annuler une modification en attente | Refusez une interruption | [Annulez l’enregistrement exact en attente](python/confirmation.md#cancel-before-dispatch). |
| Fournir les données d’un écran | Requête et réponse Fetch | [JSON ou SSE avec Starlette](python/api.md#agenthandle). |
| Étendre MCP | Options du serveur et catalogue | [Gestionnaires du SDK officiel](python/mcp.md#resources-and-prompts). |

TypeScript utilise Standard Schema et prend en charge la préparation de requêtes propres à l’application. Python accepte les [annotations prises en charge](python/tools.md#define-inputs) et confie l’analyse HTTP personnalisée au framework. En Python, la reprise d’une lecture relance la question et peut répéter les lectures et l’inférence. La reprise des écritures utilise le journal métier. Chaque version possède ses propres mécanismes de stockage des fils et ses propres curseurs.

Conservez les opérations en attente dans leur environnement et leur stockage d’origine. Aucun des SDK ne fournit de transaction couvrant à la fois la base de données de l’hôte et un service externe.

Les deux SDK testent le [contrat commun des outils](tool-contract.md) avec les mêmes [données de test d’approbation](../test/fixtures/tool-contract/approval.v1.json). Les guides [TypeScript](typescript/confirmation.md) et [Python](python/confirmation.md) décrivent le stockage attendu par chaque SDK.
