---
title: Différences entre les SDK
sourceRevision: 88660f3877779d421436ac0c1a293e9202957cf64b5ce805ac515e089a85e2e4
---

Les deux SDK permettent de vérifier les disponibilités et de demander une approbation avant une écriture. Choisissez selon votre application et son stockage.

| Tâche | TypeScript | Python |
| --- | --- | --- |
| Partager une recherche | Réutiliser une lecture de Core | Réutiliser une lecture typée avec l’option `mcp` |
| Vérifier les lectures liées | Core peut déduire un [résumé des champs](typescript/tools.md#reviewing-related-reads) des lectures proposées | Décrire la source dans la docstring. Python ne crée pas ces résumés |
| Limiter l’accès | Utiliser les droits du catalogue ou les outils choisis par l’hôte et vérifier la cible | Utiliser `authorized_tools` ou choisir les lectures côté hôte. Lier les services à l’appelant |
| Écrire via MCP | Consommer l’approbation de l’hôte pour les actions protégées | Écrire dans l’application. MCP est en lecture seule |
| Simuler un changement | Autoriser un aperçu du catalogue ou enregistrer `previewOf(action)` | Exposer explicitement une lecture autorisée sans effet de bord. Les aperçus du journal facilitent l’approbation |
| Approuver et reprendre | Exécution versionnée, stockage verrouillé et reçus métier | `contract_version`, identifiant d’opération stable et journal initial |
| Poursuivre la conversation | Utiliser un fil | Transmettre les échanges précédents |

Conservez les opérations en cours avec leur SDK et leur stockage d’origine. Aucun SDK ne fournit de transaction couvrant la base de l’hôte et un service externe.

Les deux SDK testent le [contrat commun](tool-contract.md) avec les mêmes [données d’approbation](../test/fixtures/tool-contract/approval.v1.json). Pour le stockage, consultez [TypeScript](typescript/confirmation.md) et [Python](python/confirmation.md).
