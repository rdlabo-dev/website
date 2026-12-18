---
title: "Consommation et coût"
sourceRevision: 0c211886a6bc934b3acfae84e71aeb9695133cb73bd81278181b9c861a9c6151
---

Combien de tokens une réponse a-t-elle consommés ? Une seule vérification de disponibilité peut nécessiter plusieurs appels au modèle. Fixez un budget pour l’ensemble du tour et tenez compte de la vérification comme de la génération. Pour mesurer le surcoût d’une même tâche, [comparez le nombre d’appels au modèle et la latence avec AI SDK](../../eval/README.md#compare-with-ai-sdk).

Réglez le budget sur `createAgent` ou à l'intérieur de `replies` pour un plan de réponse personnalisé. Les deux acceptent `budget: { limitTokens: 500_000, usedTokens: 120_000 }`. Un tour de réserve jusqu'à 12 000 tokens ou le solde restant, selon la plus petite des deux. Définissez `maxTurnTokens` à l'intérieur du budget pour modifier ce plafond. Chaque nouvel appel vérifie la autorisation. Un appel déjà en cours peut l'excéder. Tous les tokens déclarés sont facturés. Une allocation réduite retourne HTTP 429 avant inférence. Si un tour structuré atteint le plafond avant l'étape suivante, le gestionnaire par défaut retourne 429 ou envoie un événement d'erreur pour un flux ouvert. Un gestionnaire personnalisé `exhausted(reason)` reçoit `'budget'` dans ce cas.

`limitTokens` n'a pas de réinitialisation du calendrier. Le compteur par défaut vit sur un assistant et couvre tous ses threads. En option, `usedTokens` commence à la somme déjà dépensée.

Le stockage en mémoire par défaut reste actif tant que l’agent existe. Il conserve une ligne par compte et période de facturation, y compris les mois précédents. L’expiration d’une réservation ne supprime pas le solde. Pour les services persistants, adoptez un stockage transactionnel avec une politique de conservation tenant compte des régularisations tardives. Consultez [exemple de serveur](http.md#share-one-agent) et fournissez `storage.usage` au démarrage.

Enregistrez une fois votre implémentation de `BudgetStore`. Le serveur détermine l'ID du compte à partir de la session authentifiée pour chaque requête.

```ts
const agent = createAgent({ model, tools, storage: { usage: transactionalStore } });
const turn = await agent.run(message, {
  scope: [tenantId, userId],
  budget: { accountId: tenantId, monthlyTokens: 500_000 },
});
```

Pour un [serveur partagé](http.md#share-one-agent), passez le budget en `agent.run(message, { scope, context, budget })` au lieu de définir un budget fixe. Chaque champ propriétaire a un équilibre entre les threads. Spécifiez explicitement `budget.accountId` pour charger plusieurs utilisateurs à une organisation. Les comptes nommés utilisent une clé séparée des champs propriétaires, même lorsque l'ID contient une représentation JSON d'une portée. Utilisez le même ID de compte et stockez au démarrage ou sur une exécution pour partager un équilibre entre les agents. Les clés de stockage sont opaques.

Seul le compte transactionnel comptabilise la consommation. La fonction de rappel facultative `modelHistory.record` enregistre les statistiques du modèle. Si elle échoue, le tour déjà comptabilisé conserve sa réponse, sa trace et sa consommation. Signalez les erreurs de statistiques dans votre rappel. Utilisez une clé de facturation stable et unique et réservez les totaux aux utilisateurs autorisés. Configurez `storage.usage` avec un stockage transactionnel commun aux processus. La plus grande valeur entre la consommation enregistrée et `usedTokens` l’emporte. Ouvrir un chat ne réinitialise pas les dépenses.

Par exemple, après un tour de 300 tokens à partir de 120 000, les champs publics sont

```json
{
  "usage": { "totalTokens": 300 },
  "budget": { "limitTokens": 500000, "usedTokens": 120300, "remainingTokens": 379700 }
}
```

`agent.run()`, `thread.run()` et le tour de flux complété retournent le même solde avec l'utilisation détaillée. Le solde restant est la limite moins l'utilisation réglée, plancher à zéro.

Lors de la création d'un agent structuré par demande, fournissez un `usedTokens` courant de confiance (y compris zéro) sur chaque demande ou utilisez un `store` transactionnel partagé. Un instantané ne peut à lui seul coordonner des demandes simultanées ou persister des charges après des erreurs. Pour plusieurs Workers, utilisez le magasin avec un `scope` authentifié. La plus grande de l'utilisation stockée et fournie gagne.

Pour les mois de calendrier UTC, `{ monthlyTokens: 500_000 }` conserve un roulement automatique. Un solde d'ouverture ne s'applique qu'au mois initial. Les deux options utilisent des clés de magasin séparées. Utilisez `monthlyBudget` pour les réservations en taille réelle ou une limite de dollar.

```js
import { monthlyBudget } from '@agent-inside/core';
import { modelHistory } from '@agent-inside/core/structured';

const budget = monthlyBudget({ scope: tenantId, monthlyTokens: 500_000, maxTurnTokens: 12_000 });
const history = modelHistory();
const agent = createAgent({ model, tools, budget, modelHistory: history });
```

Pour les quotas partagés, implémentez atomique `BudgetStore.update`. La comptabilité utilise les mois UTC. Le magasin de budget persiste comme une chaîne décimal non négative `usd` réglée. Initialisez les comptes vides avec `usd: "0"`. L'admission compare la somme exacte des frais réglés et ouvre les réservations avec la limite configurée. L'admission en dollars nécessite à la fois `monthlyUSD` et une `reserveUSD` positive. Les frais réels peuvent dépasser la réservation.

## Réservations abandonnées

Les quotas intégrés et la capacité de réserve `monthlyBudget` pendant 15 minutes par défaut. Définissez `holdTtlMs` à un entier positif plus longtemps que le tour le plus long attendu. Chaque hold enregistre `createdAt` et `expiresAt` en millisecondes Unix aux côtés des montants jeton et dollar. Utilisez des horloges synchronisées. La prochaine réservation ou un instantané du compte supprime les droits expirés atomiquement. Aucun travail de fond n'est nécessaire.

Un règlement tardif continue à facturer l'utilisation réelle au compte et à la période d'origine, même si la capacité a été réutilisée. Répétition appels à la même autorisation `settle` partager une promesse. Le travail tardif peut prendre l'utilisation au-delà de la limite. Le fournisseur de compromis enregistre si un Worker meurt avant de déclarer l'utilisation ou le règlement échoue.

## Consommation du modèle et décisions du vérificateur

Passer `modelHistory()` pour collecter les tokens de génération, les coûts et la revue compte par difficulté et modèle. Persist `history.snapshot()` et le renvoyer à `modelHistory(snapshot)` pour le restaurer. L'examinateur décide s'il faut accepter une génération. Mesurer le succès de la tâche indépendamment. Ces statistiques ne changent jamais le modèle sélectionné ou ne remplacent pas les prix configurés.

Pour le stockage partagé, passez `storage: { conversations, usage }` avec un `ThreadStore` scoped et un `BudgetStore` atomique, plus un budget avec `limitTokens`. Une réservation peut renvoyer `outcomes` (initialement `{}`) à `reservedTokens`. Son magasin reçoit alors un cinquième argument de règlement avec seulement ce tour de statistiques. Utilisez `mergeOutcomes` une fois dans la même transaction que l'utilisation.

Le routeur ne sélectionne jamais en dessous du niveau requis. Le catalogue OpenRouter est mis en cache pendant une heure par fournisseur et exclut les frais de demande fixes et les modèles sans support d'outil. Il lit également le prix du cache lorsque disponible.

Chaque classificateur, génération, compactage et échantillon d'examen retourné contribue à `usage.totalTokens`. Voici une question illustrative :

| Étape                | Résultat                                    | Tokens | Total permanent |
| -------------------- | ------------------------------------------ | -----: | ------------: |
| Classement       | Commencez par la routine                           |     40 |            40 |
| Génération courante   | Deux propositions locales rejetées avant examen |    120 |           160 |
| Génération raisonnée | Une recherche proposée                        |    180 |           340 |
| Examen des mesures        | Accepter et exécuter une fois                    |     50 |           390 |
| Génération raisonnée | Ébauche de 12 bouteilles                         |     90 |           480 |
| Revue des réponses        | Accepter                                     |     40 |       **520** |
`usage.calls` liste les étapes, le modèle, les tokens et les détails des coûts disponibles. Chaque appel utilise le coût déclaré de l'USD d'abord, y compris zéro. Le chemin AI SDK lit la passerelle et les métadonnées du fournisseur et l'utilisation brute. Workers AI peut également rechercher une charge en utilisant l'identifiant de log sur cette réponse. Lorsque le montant n'est pas disponible, l'exécution l'estime à partir du catalogue OpenRouter, puis revient à `rates` optionnelle clé par le modèle ID. Pour utiliser seulement vos propres estimations, désactiver le prix du catalogue. Définissez `input` et `output` en USD par million de tokens. Inclure le modèle ID de Jev. Définissez `cachedInput` pour les lectures de caches réduits. Seuls les accès valides au cache dans le compte d'entrée rapporté reçoivent ce taux. Si aucun échantillon n'a à la fois un coût et suffisamment de données pour le calculer, `usage.cost` est `null`.

Lorsque les tarifs sont disponibles, le routeur compare les modèles à ou au-dessus de la difficulté choisie par Jev. Il augmente si ni l'unité de prix n'augmente et au moins un diminue. Un `successRate` optionnel par modèle (0 à 1, par défaut 1) divise les deux prix pour cette comparaison. Fournissez-le à partir de vos propres résultats d'évaluation. Zéro signifie aucun succès observé.

```js
const agent = createAgent({
  model,
  tools,
  budget: {
    maxTurnTokens: 8000,
    reserve: (tokens) => account.reserve(tokens),
  },
});
```

Pour une conversation gérée, `reserve` retourne soit `{ reply: Response }` à décliner, soit `{ settle: async usage => ... }` à admettre. Un déni saute l'inférence et les mises à jour de l'historique. `turn.toResponse()` transmet la réponse fournie par l'hôte, donc gardez son contenu en sécurité pour les clients. La plus petite des deux limites de tour s'applique si `limits.maxTokens` est également défini. L'exécution règle l'utilisation observée une fois même en cas d'échec ou d'annulation. Utilisez `contextBytes` pour la limite d'octet sur l'historique de la conversation. Les valeurs Numeric `budget` sont rejetées.

Pour les agents de texte, les exceptions d'outils et les défaillances de stockage renvoient un [RunResult](api.md#completion-and-recovery) échoué. Le résultat conserve l'utilisation observée et le solde si le règlement en est retourné un. Un règlement échoué laisse le solde inconnu. Réconcilier avec le compte avant de reessayer. Un transport qui échoue avant de signaler l'utilisation peut laisser certaines charges inconnues.

Pour les tours structurés, `estimateStructuredTokens(firstQuery, { memory, maxOutputTokens, maxSteps })` estime une allocation temporaire pour les demandes concurrentes. Il utilise la limite d'étape configurée et rend compte d'un résumé prévu. Utilisez la `usage` rapportée dans `settle` pour les frais réels. L'estimation n'impose pas un plafond de jeton dur.

Pour un stockage transactionnel, choisissez l'aide à la réservation qui correspond au type de tour. L'entrée racine nécessite `reservedTokens({ store, scope, period, limitTokens, maxTurnTokens })`. L'assistant géré réserve le plafond par tour. Avec `reservedResponseTokens` de `/structured`, `maxOutputTokens` par défaut à 2.400, correspondant à `workersProvider`. L'exécution estime chaque tour en utilisant l'invite, les outils et la limite de sortie. Les deux API relient `store.reserve(scope, period, estimate, limit)` et `store.settle(scope, period, id, tokens)` à la même réservation. Le magasin renvoie un ID réservé ou un statut occupé ou limite. Retourne `{ usedTokens }` de `settle` avec le total cumulatif de la même transaction pour inclure le rapport de jeton dans la réponse. Retourner `void` garde le solde privé. L'hôte possède le calendrier, la sécurité de la transaction et l'expiration des cales abandonnées.

### Enregistrer une réservation de tokens

Pour un registre transactionnel de tokens, passez `createReservationStore<Scope>({ update })` de `@agent-inside/core/structured` comme stockage. Dans `update(scope, period, change)`, verrouillez le compte puis attendez `change(account)`. Initialisez les nouveaux comptes avec `{ tokens: 0, reservations: [] }`. Enregistrez le compte modifié et renvoyez le résultat du rappel. En cas d’échec, annulez ensemble toutes les modifications. Incluez `outcomes: null` ou `outcomes: {}` dans les nouveaux comptes pour cumuler les statistiques du modèle. Omettez ce champ pour conserver uniquement les frais et réservations.

Les réservations libèrent la capacité après 120 secondes (réglable avec `holdTtlMs`). Par défaut elles restent dans la ligne jusqu’au règlement, afin de comptabiliser une seule fois les frais tardifs. Les réservations non résolues peuvent s’accumuler pendant une période de facturation. Pour limiter la taille de la ligne, passez `change(account, { save, take })`. La réservation suivante déplace les réservations expirées vers `save(holds)` dans la même transaction. Identifiez les reçus par périmètre, période et identifiant de réservation. `take(id)` doit supprimer atomiquement le reçu correspondant et ne renvoyer vrai qu’une fois. Conservez les reçus non résolus jusqu’au règlement ou au rapprochement explicite. Comptez-les séparément des réservations actives. Un tour au premier plan peut utiliser le dernier token. Passez `'background'` en cinquième argument de réservation pour exiger une marge au-delà de l’estimation.

### Identifier l’origine de frais

Inspectez chaque entrée côté serveur dans `turn.usage.calls`. Un compte de jeton et son prix en dollars ont des sources indépendantes.

| Champ | signalés | estimée | inconnu |
| --- | --- | --- | --- |
| `usageStatus` | Nombre de fournisseurs | Estimation explicite de l'adaptateur | Nombre incomplet ou absent |
| `costStatus` | Charge fournie | Calcul du taux | Pas de prix utilisable |
Un rapport de jeton incomplet rend le public `usage.totalTokens` nul, y compris dans les réponses HTTP et les événements d'achèvement. Les enregistrements par appel et le registre de règlement interne conservent des comptes connus. Vérifiez que nul avant de faire l'arithmétique ou d'afficher un solde restant. Un adaptateur avec une estimation défendable peut marquer son compte de jeton comme estimé. N'approvisionne que les frais réels dans `cost`. Une charge fournie reste rapportée même lorsque le compte de jeton est estimé. L'exécution ne convertit jamais les caractères en un compte de jeton deviné. Les deux nombres déclarés et estimés consomment des limites. Si un coût de tour est inconnu, le coût de tour est nul. Le magasin mensuel conserve les frais connus et les incréments `unpriced`. Un compte limité en dollars bloque ensuite les réservations jusqu'à ce que l'hôte réconcilie la charge manquante. Avec une limite de jeton, l'exécution cesse d'admettre les appels de modèle lorsque le compte est inconnu. Le compte de jeton intégré fixe `incompleteTokens` et bloque les nouvelles réservations jusqu'à ce que l'hôte réconcilie le compte ou sa période roule plus.

Lors d'une mise à jour en continu, gardez les cales sans `createdAt` en ligne pour les anciens Workers. Expirez encore la capacité. Égoutter les écrivains avant de retourner à une version qui ne peut pas lire les reçus archivés.

### Tester une lecture enregistrée

Pour un agent de requête, utilisez `const plan = await agent.plan(input)` avec une entrée de test fiable. Gérez d'abord un `Response` immédiat. Ensuite, `await plan.read('inventory', { sku: 'red' })` exécute la lecture de la portée avec ses gardes et la matière, sans appel de modèle. La lecture peut accéder à des services réels. Utilisez des dépendances de test. Ce chemin d'inspection saute l'admission HTTP, les limites de tarifs et la facturation. Ne jamais l'exposer comme un paramètre d'expédition public.

### Coordonner les réponses entre appareils

Utilisez un `createReplySession(onActive)` de `@agent-inside/core/context` par transcription ouverte. Appelez `run({ question, id }, { acquire, answer, release })` sur cette session avec l'ID de question et un nouvel ID de réponse. L'hôte doit revendiquer la paire atomiquement et persister la réponse contre la même paire. Retournez false de `answer` seulement pour une annulation connue. Gardez ambigu écrit dans la boîte de réception et les réconcilier par ID. Appelez `close()` sur le changement de portée. L'hôte possède toujours le chiffrement, l'expiration et le verrouillage croisé des dispositifs.

## Consommation par tentative

Lire `result.usage.entries` sur le serveur. Chaque enregistrement immuable porte un `runId` logique et un `id` unique. Dédoubler les livraisons par ID d'enregistrement. Une récupération peut partager l'ID d'exécution et ajouter de nouveaux travaux.

- Les enregistrements de modèles utilisent l'étape comme métrique, par exemple `model.generate`. L'unité est `token`. Avec `status: 'unknown'`, la quantité est une limite inférieure connue ou null quand aucun nombre n'a été signalé. Vérifiez l'état avant de résumer les montants. La ventilation détaillée des tokens reste dans `usage.calls`.
- Un `tool.dispatch` compte une tentative d'invoquer le gestionnaire d'outil, y compris les demandes qui s'arrêtent pour approbation. Rejouer une lecture en cache n'ajoute aucune expédition. Un décompte d'expédition seul ne peut établir une écriture réussie ou une action facturable.
- Un coût de modèle, lorsqu'il est disponible, comprend un montant décimal de USD et son propre statut. Coût manquant signifie sans prix. Un montant explicite de `"0"` signifie zéro.

La réservation se règle directement à partir du grand livre. La disponibilité des observateurs et la consommation de flux n'affectent pas la charge.

## Combiner les limites

Lors de la mise en œuvre du stockage, vérifiez quel contrat de mise à jour votre budget utilise.

| Option | Ce que la transaction doit persister | Que retourne la mise à jour |
| --- | --- | --- |
| `storage.usage` | Le compte muté par `change(account)`. Initialisez une ligne manquante avec `{ tokens: 0, usd: '0', unpriced: 0, holds: {} }`. | La valeur retournée par `change` |
| `createBudget({ store, limits })` | Le `snapshot` opaque est retourné par `change(previousSnapshot)`. Passez `undefined` pour une ligne manquante. | Le `result` retourné |
Serialize updates per key. Commit avant de retourner le résultat et de garder l'état précédent en cas d'échec.

Utilisez un budget par compte de confiance. La politique suivante réserve les deux indemnités avant l'inférence.

```ts
import { createBudget } from '@agent-inside/core';

const budget = createBudget({
  scope: 'team-42',
  limits: [
    { metric: 'tokens', period: 'month', limit: 500000, reserve: 10000 },
    { metric: 'tool.dispatch', tool: 'reserve', period: 'day', limit: 20, reserve: 1 },
  ],
});
```

Passer `budget` à `createAgent`. Chaque limite nécessite suffisamment de marge disponible pour la réservation, même lorsqu'une exécution n'utilise finalement aucun outil. Une expédition compte une tentative, y compris une demande de confirmation. L'approbation plus tard charge une expédition supplémentaire atomiquement sans réserver l'utilisation du modèle.

Les délais utilisent UTC ou `lifetime`. Les limites de coûts utilisent USD. Les réservations de taille pour la plus grand’exécution attendue. Les fournisseurs peuvent déclarer plus que l'estimation après le début du travail. La consommation inconnue bloque les réservations subséquentes pour cette métrique et période. Une cale expire après 15 minutes par défaut.

Pour les quotas partagés, fournir un `BudgetPolicyStore` qui sérialise les mises à jour par champ et commet atomiquement l'instantané opaque retourné. Gardez la portée du compte stable sur toutes les requêtes. Les réservations personnalisées ne peuvent pas être utilisées avec les points de contrôle d'exécution.

Si vous combinez interruptions et adaptateur de réservation, transmettez le budget et l’autorisation complets. Le budget doit fournir `approval.scope` et une opération atomique `approval.admit(name)`. Les autorisations doivent fournir `admitTool(name)` pour appliquer les limites d’appels par exécution. La politique intégrée fournit les trois. Une approbation en attente ne peut changer de périmètre budgétaire.
