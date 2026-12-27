---
title: "Compatibilité des versions 1.x"
sourceRevision: c38defcb569a5ff9014dee617811e2dcba60774ad6928d9d50cb6095c863915a
---

À partir de la version 1.0, les versions correctives corrigent les défauts et les versions mineures peuvent ajouter des fonctionnalités rétrocompatibles. Les applications qui utilisent l’API documentée devraient continuer à fonctionner après la mise à niveau. Supprimer un export, rendre un nouvel argument obligatoire, modifier le comportement d’approbation par défaut ou ajouter un cas à une union fermée de résultats ou d’événements nécessite une version majeure et un guide de migration. Les correctifs peuvent entraîner le rejet de requêtes qui enfreignaient déjà les règles de validation ou d’autorisation documentées.

## Imports publics

Les références [TypeScript](reference/typescript.md) et [Python](reference/python.md) répertorient les signatures et types publics.

| Import TypeScript | Exports disponibles à l’exécution |
| --- | --- |
| `@agent-inside/core` | `createAgent`, `tool`, `memoryStorage`, `durableStorage`, `webStorage`, `AgentError`, `VersionConflictError` |
| `@agent-inside/core/cloudflare` | `workersProvider` |
| `@agent-inside/core/redis` | `redisStorage` |
| `@agent-inside/mcp` | `createMcpServer` |
| `@agent-inside/auth` | `protectMcp` |

| Import Python depuis `agent-inside` | Noms publics |
| --- | --- |
| `agent_inside` | Noms figurant dans `agent_inside.__all__`, dont `Agent` et `tool` |
| `agent_inside.providers` | `chat`, `create_openai`, `create_google` |
| `agent_inside.redis` | `redis_storage` |
| `agent_inside.mcp` | `create_mcp_server`, `register_tools` |

Les modules internes, les chemins des fichiers générés et les liaisons natives peuvent changer d’une version à l’autre. Vérifiez la [compatibilité des dépendances](dependencies.md) avant de mettre à jour un fournisseur ou le SDK MCP.

## Cas que les appelants peuvent traiter de façon exhaustive

Dans les deux SDK, les ensembles de valeurs de `Result.status`, `StreamEvent.type`, `ProgressStage`, `AgentError.reason` et `AgentError.limitReason` (`limit_reason` en Python) sont fermés. Ajouter, retirer ou renommer un cas nécessite une version majeure. Une version mineure peut ajouter des métadonnées facultatives à `Usage` ou à une réponse HTTP. Continuez de traiter les champs existants et ignorez les métadonnées inconnues.

Pour les diagnostics, les versions 1.x garantissent la stabilité des valeurs publiées de `classification` et de `compressionOutcome`. Les stratégies internes de routage et de compression peuvent évoluer.

## Paramètres des outils Python

Lorsqu’un outil a besoin du contexte de l’hôte, déclarez `context` comme un paramètre à passer exclusivement par mot-clé. Pour une lecture, d’autres noms comme `revision`, `action_id` et `storage` peuvent désigner des entrées métier. Une lecture directe ignore l’argument `storage` de l’appelant uniquement si la fonction n’a aucun paramètre de ce nom.

Pour une action enregistrée auprès d’un agent, déclarez `revision` et `action_id` comme paramètres à passer exclusivement par mot-clé ou omettez les deux. Le SDK exclut ces paramètres et `context` du schéma d’entrée de l’action. Le décorateur réserve `preview`, `storage`, `version`, `approval_timeout_ms`, `action`, `hash`, `expected_version`, `approve` et `reject`. Réserver le nom d’une entrée métier existante ou la transformer en paramètre de l’hôte nécessite une version majeure.

## Garanties lors d’une mise à niveau

- **Stockage.** Un SDK 1.x plus récent peut charger les fils enregistrés par des versions 1.x antérieures à condition de conserver le même périmètre authentifié, le même contrat d’outil et la même version du contrat. Préservez l’état opaque du fil et implémentez des contrôles atomiques de version dans `ThreadStorage.save`. La version du fil permet de suivre les écritures concurrentes. L’application définit la version du contrat indépendamment de celle du SDK. Consultez le [guide de migration des fils enregistrés](migration.md) avant de changer d’outils ou de revenir à une version antérieure.
- **HTTP.** Continuez d’utiliser les [requêtes, codes d’état et champs de réponse documentés](reference/http.md). Acceptez les champs de réponse facultatifs supplémentaires. Fondez vos traitements sur les états structurés et les [motifs d’erreur](reference/errors.md). Les messages destinés aux utilisateurs peuvent changer.
- **Diffusion en continu.** Considérez `text` comme provisoire et effacez-le lors d’un événement `reset`. Attendez le résultat du flux du SDK pour obtenir la réponse finale et la consommation du tour. Pour HTTP, gérez les deux événements SSE de fin de flux (`result` et `error`). Aucun ne contient les données de consommation. Le découpage des fragments, leur rythme d’arrivée et la sortie du modèle peuvent varier.
- **MCP.** Pour une même version négociée du protocole, le SDK préserve les contrôles de visibilité des outils, la correspondance des résultats de lecture et la maîtrise des approbations par l’hôte. Les réponses aux actions réussies exposent `status` et `text`. L’hôte continue d’authentifier les appelants et de contrôler les droits d’accès au moment de valider les modifications. Voir les contrats des serveurs [TypeScript](reference/typescript-mcp.md) et [Python](reference/python-mcp.md).
