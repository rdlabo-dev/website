---
title: "Agent · TypeScript"
sourceRevision: 021fc13b80b83b558003188936b3b63b5cda0cdaaa88c811b9ab1b514c1e16f5
---

Un agent permet au modèle d’appeler vos outils. Ici, le modèle déduit le nombre de convives de la question et `tables` fournit les créneaux disponibles.

## createAgent()

Définissez `OPENAI_API_KEY` sur le serveur. Cet exemple envoie des requêtes payantes.

```sh
npm install @agent-inside/core @ai-sdk/openai zod
```

```ts
import { openai } from '@ai-sdk/openai'
import { createAgent, tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})

const model = openai('gpt-4.1')
const agent = createAgent({ model, tools: { tables } })
const result = await agent.run('Which times are available for four tonight?')
if (result.status === 'completed') console.log(result.output)
```

La réponse devrait inclure 19:00 et 20:00.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `model` | [Modèle de chat](models.md) | Oui | — | Générer une réponse ou proposer des appels. |
| `tools` | Table d’outils nommés | Non | Vide | N’enregistrer que les opérations utiles à cet agent. |
| `reviewer` | [Vérificateur](models.md#choose-a-separate-reviewer) | Non | Vérificateur du modèle ou modèle | Vérifier les appels proposés. |
| `version` | string | Avec des actions | Aucune | Identifier le contrat enregistré. |
| `logger` | [Enregistreur](../guides/context.md#observing-calls) | Non | Aucune | Consigner les diagnostics. |

<a id="async-run"></a>

## async agent.run()

Passez une question et, si nécessaire, un objet d’options. Consultez [Contexte et historique](../guides/context.md) pour savoir ce que voit le modèle.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `question` | string | Tour avec question | — | Message de l’utilisateur. |
| `context` | Défini par l’application | Selon les outils | Aucune | Fournir les permissions et services actuels. |
| `storage` | [Stockage des fils](approval.md#thread-storage) | Actions ou fils enregistrés | Aucune | Enregistrer les tours pour l’appelant actuel. |
| `threadId` | Chaîne UUID | Question de suivi | Nouveau fil avec stockage | Poursuivre une conversation enregistrée. |
| `prior` | Paires de chaînes | Non | Vide | Fournir des questions et réponses au premier tour. |
| `instructions` | string | Non | Aucune | Consignes de confiance de l’application pour ce tour. |
| `ephemeral` | Objet JSON | Non | Aucune | Informations visibles par le modèle pour ce tour. |
| `files` | [Pièces jointes](inputs.md#files) | Non | Vide | Envoyer les fichiers dans l’ordre. |
| `output` | Schéma d’objet | Non | Texte | Demander une [réponse typée](inputs.md#output). |
| `onProgress` | Fonction de rappel | Non | Aucune | Recevoir `generate`, `review` ou `read`. |
| `tokenBudget` | Entier | Non | Aucun budget personnalisé | Limiter les jetons de génération et de vérification. |
| `preview` | Booléen | Non | `true` | Exiger une approbation humaine. Seul l’hôte peut changer ce réglage. |
| `approvalTimeoutMs` | Entier | Non | 900000 | Durée de validité positive en millisecondes par offre. |
| `signal` | AbortSignal | Non | Aucune | Demander l’annulation. |

### Décisions

Omettez la question. Fournissez seulement ces champs, le même `storage` délimité et un `context` à jour (et éventuellement `signal`). Voir [Approbation et récupération](#approval-and-recovery).

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `actionId` | string | Oui | — | Utiliser l’identifiant de l’offre affichée. |
| `action` | string | Oui | — | Envoyer `approve` ou `reject` après le choix. |

### Résultat

Consultez `result.status` pour déterminer la suite dans l’application.

| État | Marche à suivre |
| --- | --- |
| `completed` | Lisez la réponse textuelle ou typée dans `result.output`. |
| `pending` | Affichez l’offre et demandez une décision, y compris si les conditions changent. |
| `executed` | Affichez la confirmation publique de `output` et rechargez l’enregistrement. |
| `rejected` | La personne a refusé. Laissez l’enregistrement intact. |
| `not_executed` | Le service confirme l’absence d’écriture. Actualisez les données avant de proposer une modification. |
| `outcome_unknown` | [Vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt) avant de réessayer. |

| Propriété | Type | Disponibilité |
| --- | --- | --- |
| `status` | string | Toujours. Voir les six états ci-dessus. |
| `threadId` | string | Lorsqu’un identifiant de fil est renvoyé pour le stockage. |
| `output` | Texte ou réponse typée | `completed` fournit la réponse. `executed`, `rejected` et `not_executed` fournissent le texte du reçu. |
| `actionId` | string | Offre en attente ou reçu. |
| `toolId` | string | Offre en attente uniquement. Identifie la définition de l’action. |
| `summary` | string | Offre en attente uniquement. |
| `changes` | Objet | Offre en attente uniquement. |
| `warnings` | Liste de chaînes | Facultatif pour une offre en attente. |
| `expiresAt` | Entier | Offre en attente uniquement. Horodatage Unix en millisecondes. |

Interceptez `AgentError` de `@agent-inside/core` et vérifiez `reason` et `limitReason`. Les exceptions applicatives se propagent séparément. [Choisissez une mesure de récupération](../guides/recovery.md#stopped-turns) avant de répéter une écriture.

<a id="thread"></a>

## Questions de suivi

Passez `storage` pour enregistrer la conversation, lectures comprises. Omettez `threadId` au début. Pour les questions suivantes, passez l’UUID renvoyé dans `threadId`. À chaque appel, limitez le stockage à l’utilisateur authentifié et à la ressource. Ne partagez un agent que si ses outils et son contexte respectent ce périmètre.

```ts
const first = await agent.run('Which times are available for four tonight?', { storage })
if (first.threadId) {
  const next = await agent.run('What about six?', { threadId: first.threadId, storage })
  console.log(next.output)
}
```

Pour une seule lecture, omettez `storage`. Si l’application gère déjà l’historique, passez des paires question-réponse dans `prior`. Elles ne servent qu’au premier tour. Avec stockage, le SDK enregistre la nouvelle question et sa réponse sans copier les paires fournies dans le fil. Une question de suivi avec `threadId` lit son propre historique et n’accepte pas `prior`.

## Approbation et reprise

Si vous assemblez les outils à l’exécution et que le registre peut contenir des actions, définissez `version` et fournissez un stockage délimité. Le même agent peut accepter les décisions et restaurer les offres. Un worker sans action refuse les deux opérations avant d’ouvrir le stockage.

Utilisez l’[agent configuré avec votre action de réservation](approval.md#request-approval-from-chat). L’application fournit le `context` du client authentifié et le `storage` limité à son périmètre.

```ts
const initial = await agent.run('Change my booking to four.', { context, storage })
```

Si `initial.status` vaut `pending`, l’application attend une décision. Affichez la cible, les modifications, les avertissements et l’échéance. Conservez les identifiants du fil et de l’action pour la récupération. Attendez que le client choisisse **Approuver** ou **Refuser**. Fermer la boîte de dialogue laisse l’offre en attente.

Après le choix du client, [envoyez la décision](approval.md#confirm-or-decline) avec un accès renouvelé à la même réservation. Utilisez `agent.run({ actionId, action, context, storage })`. Si les conditions changent, affichez la nouvelle offre et attendez une nouvelle décision. Seul `executed` confirme l’écriture.

Utilisez `agent.run(question, { threadId, context, storage })` pour une question de suivi et `agent.restore(threadId, { context, storage })` pour la récupération.

La restauration n’utilise que l’identifiant du fil, `context` et `storage`. Elle renvoie l’offre en cours, le reçu, un résultat indéterminé ou `null` en l’absence d’opération.

Si le résultat est incertain, [vérifiez le reçu d’origine](../guides/recovery.md#verify-the-receipt).

<a id="async-handle"></a>

## async agent.handle()

Utilisez un seul [point de terminaison HTTP](../guides/http.md) pour le chat, l’approbation et la récupération. Les décisions et la récupération n’appellent pas le modèle.

`return agent.handle(request, { context, storage })` reçoit une requête Fetch `request` et renvoie une `Promise<Response>`.

Les options de l’hôte sont `context`, `storage`, `instructions`, `ephemeral`, `tokenBudget`, `preview` et `approvalTimeoutMs`, avec les [mêmes valeurs par défaut que pour une question](#async-run).

[Référence TypeScript](../reference/@agent-inside.core.md#createagent) · [Contexte et historique](../guides/context.md) · [Fichiers et réponses typées](inputs.md)
