---
title: "Consommation et coût"
sourceRevision: f47103daa94d9517db2e2fed8d746c80db89955115f77a71896ecfdb685593ef
---

Combien de tokens une réponse a-t-elle consommés ? Une seule vérification de disponibilité peut nécessiter plusieurs appels au modèle. Fixez un budget pour l’ensemble du tour et tenez compte de la vérification comme de la génération. Pour mesurer le surcoût d’une même tâche, [comparez le nombre d’appels au modèle et la latence avec AI SDK](../../eval/README.md#compare-with-ai-sdk).

Passez un budget à chaque exécution, par exemple `budget: { limitTokens: 500_000, usedTokens: 120_000 }`. Un tour réserve le plus petit montant entre 12 000 tokens et le solde restant. Définissez `maxTurnTokens` dans le budget pour modifier ce plafond. Chaque nouvel appel vérifie le quota accordé. Un appel déjà en cours peut le dépasser. Tous les tokens déclarés sont facturés. Un quota épuisé entraîne une réponse HTTP 429 avant l’inférence. Si un tour structuré atteint le plafond avant l’étape suivante, le gestionnaire par défaut renvoie 429 ou émet un événement d’erreur sur un flux déjà ouvert.

`limitTokens` ne se réinitialise pas selon le calendrier. Par défaut, le compteur est associé à un compte et couvre tous ses fils. Le paramètre facultatif `usedTokens` permet de l’initialiser avec la consommation antérieure.

Le stockage en mémoire des comptes existe par défaut pendant la durée de vie de l’agent. Il conserve une ligne par compte et par période de facturation, mois antérieurs compris. L’expiration d’une réservation n’efface pas le solde. Pour les services de longue durée, utilisez un stockage transactionnel avec une politique de conservation tenant compte des règlements tardifs. Consultez l’[exemple de serveur](http.md#share-one-agent) et fournissez `budget.store` à chaque exécution.

## Quotas par utilisateur

Chargez le quota actuel dans votre route authentifiée. Utilisez la même fonction serveur pour chaque tour, approbation et reprise. En cas d’échec de la recherche, arrêtez le traitement. Sans `budget`, aucune limite de compte ne s’applique.

```ts
const plan = await subscriptions.current(member.id);
const budget = {
  store: transactionalStore,
  accountId: JSON.stringify([tenant.id, member.id]),
  monthlyTokens: plan?.monthlyTokens ?? 0,
};
const turn = await agent.run(message, { scope, context, budget, limits: { maxSteps: 3 } });
```

Par défaut, le compte suit toute la portée de la conversation. Un identifiant de compte stable conserve le solde entre boutiques et lors des changements de droits des membres. Partagez un stockage transactionnel entre les processus. Pour les comptes nommés, conservez l’identifiant et le stockage d’origine.

Seul le compte transactionnel règle la consommation. Le rappel facultatif `modelHistory.record` enregistre les statistiques du modèle. S’il échoue, le tour réglé conserve sa réponse, son historique et sa consommation. Signalez les erreurs de collecte dans le rappel. Utilisez une clé de facturation stable et unique et ne communiquez les totaux qu’aux utilisateurs autorisés. Configurez `budget.store` avec un stockage transactionnel partagé entre processus. La plus élevée des valeurs entre la consommation enregistrée et `usedTokens` prévaut. Un nouveau chat ne remet pas les dépenses à zéro.

Par exemple, après un tour de 300 tokens à partir de 120 000, les champs publics sont

```json
{
  "usage": { "totalTokens": 300 },
  "budget": { "limitTokens": 500000, "usedTokens": 120300, "remainingTokens": 379700 }
}
```

`agent.run()`, `thread.run()` et le tour terminé en streaming renvoient le même solde et le détail de la consommation. Le solde restant correspond à la limite moins la consommation réglée, avec un minimum de zéro.

Si vous créez un agent par requête, fournissez à chaque requête une valeur `usedTokens` fiable et à jour, même nulle, ou utilisez un `store` transactionnel partagé. Un instantané seul ne peut ni coordonner les requêtes concurrentes ni conserver les frais après une erreur. Avec plusieurs workers, utilisez le stockage avec une portée `scope` authentifiée. La plus élevée des consommations enregistrée et fournie prévaut. Changez de portée pour ouvrir un nouveau quota. Limitez la mémoire à la conversation autorisée.

Pour les mois du calendrier UTC, `{ monthlyTokens: 500_000 }` conserve le report automatique. Un solde d'ouverture ne s'applique qu'au mois initial. Les deux options utilisent des clés de magasin distinctes. Utilisez `monthlyBudget` pour les réservations en taille pleine ou une limite en dollars. Pour limiter la sortie générée avec un budget mensuel, activez `limits.maxOutputTokens` en mode exécuté.

```js
import { monthlyBudget } from '@agent-inside/core';
import { modelHistory } from '@agent-inside/core/structured';

const budget = monthlyBudget({ scope: tenantId, monthlyTokens: 500_000, maxTurnTokens: 12_000 });
const history = modelHistory();
const agent = createAgent({ model: Object.assign(model, { modelHistory: history }), tools });
const turn = await agent.run(message, { budget });
```

Lors de la publication d'une bibliothèque TypeScript qui réexporte l'instance du budget, annotez la variable exportée avec `ReturnType<typeof monthlyBudget>` afin que sa déclaration utilise le chemin d'importation public.

Pour les quotas partagés, implémentez `BudgetStore.update` de façon atomique. La comptabilité suit les mois UTC. Le stockage du budget conserve le montant réglé `usd` sous forme de chaîne décimale non négative. Initialisez les comptes vides avec `usd: "0"`. Le contrôle d’admission compare la somme exacte des frais réglés et des réservations ouvertes à la limite configurée. Pour un contrôle en dollars, fournissez `monthlyUSD` et une valeur `reserveUSD` strictement positive. Les frais réels peuvent dépasser la réservation.

## Réservations abandonnées

Les quotas intégrés et `monthlyBudget` réservent de la capacité pendant 15 minutes par défaut. Définissez `holdTtlMs` sur un entier positif supérieur à la durée maximale prévue d’un tour. Chaque réservation conserve `createdAt` et `expiresAt` en millisecondes Unix ainsi que les montants en tokens et en dollars. Synchronisez les horloges. La prochaine réservation ou lecture d’un instantané du compte supprime atomiquement les réservations expirées. Aucun traitement en arrière-plan n’est nécessaire.

Un règlement tardif impute la consommation réelle au compte et à la période d’origine, même si la capacité a été réutilisée. Les appels répétés à `settle` sur la même autorisation partagent une promesse. Un traitement tardif peut faire dépasser la limite. Rapprochez les relevés du fournisseur si un worker s’arrête avant de déclarer sa consommation ou si le règlement échoue.

## Consommation du modèle et décisions du vérificateur

Passez `modelHistory()` dans `model.modelHistory` pour comptabiliser les tokens de génération, les coûts et les évaluations par difficulté et par modèle. Conservez le résultat de `history.snapshot()` et passez-le à `modelHistory(snapshot)` pour le restaurer. L’évaluateur décide d’accepter ou de rejeter une génération. Mesurez indépendamment la réussite de la tâche. Ces statistiques ne modifient jamais le modèle sélectionné ni les prix configurés.

Utilisez `agent.threads({ conversations })` pour l'historique partagé. Fournissez un `BudgetStore` atomique comme `budget.store` aux côtés de `limitTokens`. Une réservation peut retourner `outcomes` (initialement `{}`) à `reservedTokens`. Son stockage reçoit alors un cinquième argument de règlement avec uniquement les statistiques de ce tour. Utilisez `mergeOutcomes` une fois au sein de la même transaction que l'utilisation.

Le routeur ne sélectionne jamais en dessous du niveau requis. Le catalogue OpenRouter est mis en cache pendant une heure par fournisseur et exclut les frais de demande fixes et les modèles sans support d'outil. Il lit également le prix du cache lorsque disponible.

Chaque résultat de classification, de génération, de compactage et d’évaluation contribue à `usage.totalTokens`. Prenons l’exemple suivant.

| Étape | Résultat | Tokens | Total cumulé |
| -------------------- | ------------------------------------------ | -----: | ------------: |
| Classification | Commencer au niveau routine | 40 | 40 |
| Génération au niveau routine | Deux propositions locales rejetées avant examen | 120 | 160 |
| Génération au niveau reasoning | Une recherche proposée | 180 | 340 |
| Évaluation de l’action | Accepter et exécuter une seule fois | 50 | 390 |
| Génération au niveau reasoning | Rédiger « 12 bouteilles » | 90 | 480 |
| Évaluation de la réponse | Accepter | 40 | **520** |

`usage.calls` détaille l’étape, le modèle, les tokens et le coût disponible. Chaque appel utilise en priorité le coût en USD déclaré, même égal à zéro. Avec AI SDK, le moteur lit les métadonnées de la passerelle et du fournisseur ainsi que la consommation brute. Workers AI peut aussi retrouver les frais via l’identifiant de journal de la réponse. À défaut, le moteur estime le coût à partir du catalogue OpenRouter, puis utilise en dernier recours les tarifs facultatifs `model.rates` indexés par identifiant de modèle. Pour vous limiter à vos propres estimations, désactivez les tarifs du catalogue. Définissez `input` et `output` en USD par million de tokens. Incluez l’identifiant du modèle de Jev. Définissez `cachedInput` pour les lectures en cache à tarif réduit. Seules les lectures valides comprises dans le nombre de tokens d’entrée déclaré bénéficient de ce tarif. Si un appel n’a ni coût ni données suffisantes pour le calculer, `usage.cost` vaut `null` pour toute la boucle. Les coûts connus de chaque appel restent visibles.

Quand les tarifs sont disponibles, le routeur compare les modèles dont le niveau atteint ou dépasse la difficulté choisie par Jev. Il passe au niveau supérieur si aucun des deux prix unitaires n’augmente et si au moins l’un baisse. Pour cette comparaison, chaque prix est divisé par le taux facultatif `successRate` du modèle (de 0 à 1, par défaut 1). Utilisez vos propres évaluations. Zéro indique qu’aucune réussite n’a été observée.

```js
const agent = createAgent({ model, tools });
const turn = await agent.run(message, {
  budget: {
    maxTurnTokens: 8000,
    reserve: (tokens) => account.reserve(tokens),
  },
});
```

Pour une conversation gérée, `reserve` renvoie `{ reply: Response }` en cas de refus ou `{ settle: async usage => ... }` en cas d’acceptation. Le refus évite l’inférence et la mise à jour de l’historique. Comme `turn.toResponse()` transmet cette réponse de l’hôte au client, vérifiez que son contenu peut être divulgué. Si `limits.maxTokens` est aussi défini, la limite par tour la plus basse s’applique. Le moteur règle la consommation observée même en cas d’échec ou d’annulation. Les valeurs numériques de `budget` sont refusées.

Pour les agents de texte, les exceptions d'outils et les défaillances de stockage renvoient un [RunResult](api.md#completion-and-recovery) échoué. Le résultat conserve l'utilisation observée et le solde si le règlement en est retourné un. Un règlement échoué laisse le solde inconnu. Réconcilier avec le compte avant de reessayer. Un transport qui échoue avant de signaler l'utilisation peut laisser certaines charges inconnues.

Utilisez `reservedTokens` de `@agent-inside/core` avec n’importe quelle connexion à un modèle. Passez `store`, `scope`, `period` et `limitTokens`. Définissez `maxTurnTokens` pour une réservation fixe. Sinon, le moteur estime le montant à réserver à partir de l’entrée, des outils, de la limite d’étapes et de `maxOutputTokens` (2 400 par défaut). Cette estimation sert à contrôler les exécutions concurrentes. Définissez `limits.maxOutputTokens` pour limiter la sortie générée. Imputez la consommation déclarée à la même réservation. L’utilitaire associe `store.reserve(scope, period, estimate, limit)` et `store.settle(scope, period, id, tokens)` à cette réservation. Le stockage renvoie un identifiant de réservation ou signale une occupation ou une limite atteinte. Renvoyez `{ usedTokens }` depuis `settle` avec le total cumulé de la même transaction pour inclure le relevé de tokens dans la réponse. Renvoyer `void` garde le solde privé. L’hôte gère le calendrier, la sécurité des transactions et l’expiration des réservations abandonnées.

### Enregistrer une réservation de tokens

Pour un registre transactionnel de tokens, passez `createReservationStore<Scope>({ update })` de `@agent-inside/core/structured` comme stockage. Dans `update(scope, period, change)`, verrouillez le compte puis attendez `change(account)`. Initialisez les nouveaux comptes avec `{ tokens: 0, reservations: [] }`. Enregistrez le compte modifié et renvoyez le résultat du rappel. En cas d’échec, annulez ensemble toutes les modifications. Incluez `outcomes: null` ou `outcomes: {}` dans les nouveaux comptes pour cumuler les statistiques du modèle. Omettez ce champ pour conserver uniquement les frais et réservations.

Les réservations libèrent la capacité après 120 secondes (réglable avec `holdTtlMs`). Par défaut elles restent dans la ligne jusqu’au règlement, afin de comptabiliser une seule fois les frais tardifs. Les réservations non résolues peuvent s’accumuler pendant une période de facturation. Pour limiter la taille de la ligne, passez `change(account, { save, take })`. La réservation suivante déplace les réservations expirées vers `save(holds)` dans la même transaction. Identifiez les reçus par périmètre, période et identifiant de réservation. `take(id)` doit supprimer atomiquement le reçu correspondant et ne renvoyer vrai qu’une fois. Conservez les reçus non résolus jusqu’au règlement ou au rapprochement explicite. Comptez-les séparément des réservations actives. Un tour au premier plan peut utiliser le dernier token. Passez `'background'` en cinquième argument de réservation pour exiger une marge au-delà de l’estimation.

### Identifier l’origine de frais

Inspectez chaque entrée côté serveur dans `turn.usage.calls`. Un compte de jeton et son prix en dollars ont des sources indépendantes.

| Champ | reported | estimated | unknown |
| --- | --- | --- | --- |
| `usageStatus` | Décompte du fournisseur | Estimation explicite de l’adaptateur | Décompte incomplet ou absent |
| `costStatus` | Montant fourni | Calcul selon le tarif | Aucun prix exploitable |

Un zéro explicite est valide. Si le décompte est incomplet, le champ public `usage.totalTokens` vaut null, y compris dans les réponses HTTP et les événements de fin. Les enregistrements par appel et le registre interne de règlement conservent les nombres connus. Vérifiez la présence d’une valeur null avant tout calcul ou affichage du solde. Un adaptateur disposant d’une estimation justifiable peut signaler que le décompte est estimé. Ne fournissez dans `cost` que les frais réels. Un montant fourni reste déclaré même si le nombre de tokens est estimé. Le moteur ne déduit jamais un nombre hypothétique de tokens du nombre de caractères. Les décomptes déclarés et estimés sont tous deux imputés aux quotas. Si les frais d’un appel sont inconnus, le coût du tour vaut null. Le stockage mensuel conserve les frais connus et incrémente `unpriced`. Un compte plafonné en dollars bloque alors les nouvelles réservations jusqu’à régularisation du montant manquant par l’hôte. Avec une limite de tokens, le moteur refuse de nouveaux appels de modèle si le décompte est inconnu. Le compte de tokens intégré active `incompleteTokens` et bloque les nouvelles réservations jusqu’à régularisation par l’hôte ou expiration de la période. Pour les stockages qui n’acceptent qu’un règlement numérique, le moteur impute par prudence au moins la réservation initiale si le total est inconnu. Pour un plafond de facturation strict, conservez un quota côté fournisseur.

Pendant une mise à niveau progressive, conservez les réservations sans `createdAt` directement dans les enregistrements pour les anciens workers. Leur expiration libère toujours la capacité. Laissez les composants d’écriture terminer leurs opérations avant de revenir à une version incapable de lire les reçus archivés.

### Tester une lecture enregistrée

Utilisez le [catalogue des outils](tools.md) pour effectuer la lecture enregistrée avec des services fiables.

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

| Option | Données à conserver dans la transaction | Valeur renvoyée par update |
| --- | --- | --- |
| `budget.store` | Le compte modifié par `change(account)`. Initialisez toute ligne absente avec `{ tokens: 0, usd: '0', unpriced: 0, holds: {} }`. | Valeur renvoyée par `change` |
| `createBudget({ store, limits })` | L’instantané opaque `snapshot` renvoyé par `change(previousSnapshot)`. Passez `undefined` en cas de ligne absente. | `result` renvoyé |

Sérialisez les mises à jour par clé. Validez la transaction avant de renvoyer le résultat et conservez l’état précédent en cas d’échec.

Utilisez un budget par compte de confiance. La politique suivante réserve les deux quotas avant l’inférence.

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

Passez `budget` à chaque exécution. Chaque plafond doit laisser assez de marge pour la réservation, même si aucun outil n’est finalement utilisé. Chaque tentative d’appel est comptabilisée, y compris une demande de confirmation. L’approbation ultérieure débite atomiquement un appel supplémentaire sans réserver de consommation du modèle. Un refus ne coûte aucun appel.

Les périodes suivent UTC ou `lifetime`. Les limites de coût sont en USD. Dimensionnez les réservations pour la plus grande exécution prévue. Une fois le travail commencé, les fournisseurs peuvent déclarer une consommation supérieure aux prévisions. Une consommation inconnue bloque les réservations suivantes pour cette métrique et cette période. Une réservation expire par défaut après 15 minutes. Un règlement tardif est imputé à la période d’origine. Ne libérez une réservation manuellement que si aucun travail n’a commencé.

Le stockage par défaut est limité à un processus. Pour les quotas partagés, fournissez un `BudgetPolicyStore` qui sérialise les mises à jour par portée et valide atomiquement l’instantané opaque renvoyé. Conservez une portée de compte stable entre les requêtes. Les réservations personnalisées sont incompatibles avec les points de contrôle d’exécution.

Si vous combinez interruptions et adaptateur de réservation, transmettez le budget et l’autorisation complets. Le budget doit fournir `approval.scope` et une opération atomique `approval.admit(name)`. Les autorisations doivent fournir `admitTool(name)` pour appliquer les limites d’appels par exécution. La politique intégrée fournit les trois. Une approbation en attente ne peut changer de périmètre budgétaire.
