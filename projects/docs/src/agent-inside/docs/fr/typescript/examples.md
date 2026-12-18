---
title: "Exemples"
sourceRevision: cb4ad985cbba2a16714e2f76f92be962dbca97acae6f265c96d20a9336302df9
---

Ouvrez le [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) et choisissez **TypeScript** avec **Modèle simulé**. Aucune clé API n’est nécessaire.

**Restaurant** vérifie automatiquement les disponibilités pour quatre personnes. Sélectionnez **5 personnes** et comparez les deux appels dans **Inspector → Modèle**. L’argument `guests` passe de 4 à 5. Seul le créneau de 20 h reste disponible.

Dans **Inventory**, comparez **Rouge** (12), **Bleu** (8) et **Rosé** (0).

## Comparer deux lectures

Dans **Shared**, comparez **Stock de rouge** (12 bouteilles) et **Manque de rouge** (il en manque 8 pour atteindre 20). Les deux lectures utilisent la même autorisation simulée du personnel. Passez de **Chat** à **MCP** pour comparer les mêmes outils et leurs entrées et sorties publiques. Sélectionnez **Configuration du serveur** pour voir comment le serveur reçoit ces outils. Le JSON provient de `tools/list` lors de la compilation. Revenez à **Chat** avant de poursuivre.

## Examiner une correction

Choisissez **Walkthrough**. La première question porte sur les bouteilles rouges. **Évaluateur** montre la proposition rejetée pour les bouteilles bleues, puis la correction en faveur des rouges. **Événements** indique que l’outil de stock ne s’est exécuté qu’une seule fois. Sélectionnez **Réserver** pour voir la requête s’arrêter avant l’enregistrement de toute modification.

Pour suivre une correction dans votre application, [observez une exécution](api.md#observing-a-run). Pour une intégration complète, voyez comment l’[application de restauration](restaurant.md) partage une recherche de stock entre le chat, son propre écran et MCP.

## Mettre l’exemple de réservation en production

Pour modifier une réservation dans votre application, vérifiez chaque point de contrôle avant d’autoriser les écritures.

| Point de contrôle | Mise en œuvre | Vérification avant lancement |
| --- | --- | --- |
| Identité | [Déterminez la session et les droits actuels](http.md#per-user-tool-permissions) à chaque requête. Associez le service à la réservation sélectionnée. | Un autre utilisateur ne peut ni obtenir un devis ni reprendre l’opération. Un jeton de consultation ne peut ni lister ni appeler l’action. |
| Confirmation | Affichez la cible, les modifications et les avertissements dans votre interface. [Reprenez la commande enregistrée](confirmation.md) après une décision explicite. | Modifiez le prix avant le clic. Le client doit voir les nouvelles conditions avant d’enregistrer. |
| Persistance | Utilisez un [stockage persistant avec verrou partagé entre workers](confirmation.md#storage-and-failure-recovery). Enregistrez la prise en charge avant d’appeler le service. | Redémarrez un worker et rejouez la décision. Vérifiez le reçu et la version de la réservation. |
| Écriture métier | Vérifiez le propriétaire et la version actuels dans la même opération atomique que la modification et l’enregistrement de son reçu unique. | Simulez la perte de la réponse après validation. [Rapprochez le reçu](confirmation.md#reconcile-an-uncertain-write) avant de réessayer. |

Gardez MCP en lecture seule pour ce scénario. Pour permettre des écritures confirmées via MCP, [l’hôte doit recueillir et consommer sa propre approbation](../../sdk/typescript/mcp/README.md#host-approval). La décision prise dans le chat appartient au fil d’origine.

## Exécuter en local

Exécutez d’abord `npm ci` à la racine du dépôt.

- [Listez et appelez l’outil de stock avec un client MCP](../../examples/typescript/mcp.mjs) via `npm run example:mcp`.
- [Comparez les droits du chat et de MCP](../../examples/typescript/shared.mjs) via `npm run example:shared`.
- [Connectez une application NestJS](../../examples/typescript/serverless-nestjs/README.md#inventory-demo) ou [utilisez Hono sur Workers](providers/cloudflare.md#use-the-handler-with-hono).
