---
title: "Exemples"
sourceRevision: 055e3d56c7e3cb0d968d6d58f768b1f4f5a52038199103c683c7742f5cbef5dd
---

Exécutez `npm ci` à la racine du dépôt. Les exemples de ce tableau utilisent des données locales et des réponses scriptées de modèle.

| Commencez par | Exécuter à partir de la racine du dépôt | Que chercher |
| --- | --- | --- |
| [Tableau disponible](../../examples/typescript/tables.mjs) | `node examples/typescript/tables.mjs` | Chat et MCP reviennent tous les deux 7 ou 20h pour quatre invités. |
| [Changement de réservation](../../examples/typescript/approval.mjs) | `node examples/typescript/approval.mjs` | Citation sur MCP, confirmez dans l'application et reessayez la même décision. Vérifiez que SQLite enregistre un changement. |
| [Bibliothèque de musique](../../examples/typescript/music.mjs) | `node examples/typescript/music.mjs` | Deux auditeurs posent la même question. Chat et MCP retournent chacun la dernière chanson enregistrée de l'auditeur courant. |
| [Clavardage seulement](../../examples/typescript/example.mjs) | `npm run example` | L'agent appelle `stock` et répond avec le compte. |
| [MCP seulement](../../examples/typescript/mcp.mjs) | `npm run example:mcp` | Le client officiel liste et appelle `stock` sans modèle. |
| [Chat et MCP avec des outils partagés](../../examples/typescript/support/inventory.mjs) | `npm run example && npm run example:mcp` | Les deux importent la même carte `tools`. Changez le compte rouge une fois et recourez les deux. |
| [Chat et MCP avec permissions partagées](../../examples/typescript/shared.mjs) | `npm run example:shared` | Un utilisateur signé et un jeton de champ utilisent la même politique d'inventaire. |
| [Historique du serveur et du périphérique](../../examples/typescript/history.mjs) | `node examples/typescript/history.mjs` | Comparez une recherche de stock frais avec une réponse précédente récupérée après une réessayer de page. |
| [Estimation de l'ordre des restaurants](../../examples/typescript/restaurant/) | `node examples/typescript/restaurant/index.mjs` | Vérifiez une estimation d'ordre sur HTTP et MCP avec des budgets d'affaires et de tokens séparés. |
Pour l'intégration d'un serveur, essayez le [Gestionnaire Workers AI avec Hono](providers/cloudflare.md#use-the-handler-with-hono) ou le [Démo d'inventaire NestJS](../../examples/typescript/serverless-nestjs/README.md#inventory-demo). Les deux guides incluent une vérification locale avec des réponses scriptées du modèle.

## Vérifier les autorisations partagées

L'utilisateur connecté et le jeton MCP scoped voient tous les deux `red: 12 bottles`. Essayez une deuxième lecture avec `npm run example:shared -- shortage`. Les deux chemins renvoient `{"sku":"red","missing":8}` pour une cible de 20 bouteilles. Pour essayer votre propre recherche, ajoutez une lecture à côté de `shortage` dans [staff-tools.mjs](../../examples/typescript/support/staff-tools.mjs) et passez son nom après `--`. Le modèle hors ligne envoie `{ sku: 'red' }` à la lecture sélectionnée. Les deux lectures nécessitent `inventory.read`. Le jeton MCP n'accorde que cette autorisation.

Utilisez `npm run playground -- --shared shortage` pour essayer la même lecture interactive avec les UGS littérales. Pour le langage naturel, `npm run playground -- --shared --openrouter` ou `npm run playground -- --shared --vercel` envoie des requêtes **payées** avec les outils partagés. Utiliser uniquement les données synthétiques. L'exemple se connecte en tant qu'utilisateur de démonstration. Pour un projet séparé, installez d'abord le [dépendances des fournisseurs](providers/README.md).

## Essayer le bac à sable

Exécutez `npm run playground` et entrez `red` ou `blue`, puis `/new` pour recommencer ou `/exit` pour quitter. Le [montage hors ligne](../../examples/typescript/support/local-provider.mjs) accepte les UGS littérales, approuve et simule toujours les nombres de tokens.

Pour le langage naturel, définissez la clé de serveur correspondante et exécutez explicitement `npm run playground -- --openrouter` ou `npm run playground -- --vercel`. Ces modes **make payed requests**.Essaiez le nombre de bouteilles rouges?

## Mettre en production l’exemple de réservation

L'exemple de réservation a un invité et une réservation. Il utilise un client HTTP en cours de traitement et un répertoire privé. Chaque tentative d'approbation rouvre SQLite et recharge le thread dans un nouvel agent.

| Limite | Remplacer la démo par | Vérifier avant le lancement |
| --- | --- | --- |
| Identité | [Résoudre la session et les autorisations actuelles](http.md#per-user-tool-permissions) sur chaque demande. Relier le service à la réservation sélectionnée. | Un utilisateur différent ne peut pas citer ou reprendre. Un jeton de vue seulement ne peut pas lister ou invoquer l'action. |
| Confirmation | Affichez la cible, les changements et les avertissements dans votre UI. [Reprendre la commande stockée](confirmation.md) sur une décision explicite. | Changez le prix avant le clic. L'invité doit voir les nouveaux termes avant d’enregistrer la modification. |
| Persistance | Utilisez un [magasin durable avec un verrou de travail croisé](confirmation.md#storage-and-failure-recovery). Sauvegardez la réclamation avant d'appeler le service. | Redémarrez un Worker et rejouez la décision. Vérifiez la version du reçu et de la réservation. |
| Écrire | Vérifiez la propriété actuelle et la version atomiquement avec le changement et son reçu unique. | Perdre la réponse après commit. [Réconcilier le reçu](confirmation.md#reconcile-an-uncertain-write) avant de réessayer. |
Gardez MCP en lecture seule pour ce flux de travail. Pour permettre l'écriture confirmée par MCP, la [l'hôte doit recueillir et consommer sa propre approbation](../../sdk/typescript/mcp/README.md#host-approval). La décision de chat appartient au thread original.

## Examiner une correction

Exécutez `npm run demo` de la caisse. Le modèle scénarisé propose le bleu même si la question demande le rouge. L'examinateur demande une correction avant que l'outil d'inventaire ne tourne.

```text
How many red bottles are in stock?
routine (rejected arguments) → routine (accept) → called stock → routine (accept)
12 red bottles in stock. · 25 tokens
Rejected blue before execution. Inventory reads: red
```

Les 25 tokens simulés incluent la tentative rejetée. La démo répond ensuite à un suivi, bloque une écriture non confirmée et arrête une demande sur-budget.

Pour suivre une correction dans votre application, [observer une exécution](api.md#observing-a-run). Pour une intégration complète, voyez comment le [app restaurant](restaurant.md) partage une recherche d'actions sur le chat, son propre écran et MCP.
