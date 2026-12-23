---
title: "Outil · TypeScript"
sourceRevision: d07152508b35ef7f9a7de5da089355b3d9b57dff02d2deba056571c28873f1d6
---

## tool()

La clé dans `tools: { tables }` donne son nom à l’outil pour le chat et MCP.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `id` | string | Actions | Aucune | Identifiant stable, unique dans un registre. |
| `enabled` | Booléen ou prédicat | MCP | [Selon l’appelant](#context-and-permissions) | Vérifier le contexte de l’appelant actuel. |
| `preview` | Fonction | Actions | Lecture seule | Calculer l’[offre](approval.md#define-an-action) sans écriture. |
| `description` | string | Oui | — | Indiquer quand appeler l’outil. |
| `inputSchema` | Schéma d’objet | Oui | — | Valider les arguments. |
| `outputSchema` | Schéma | Oui | — | Valider le résultat public. |
| `execute` | Fonction | Oui | — | Exécuter l’opération avec les arguments validés. |

Les deux gestionnaires acceptent les entrées validées et `{ context, signal }` et peuvent renvoyer une promesse. Les écritures approuvées reçoivent aussi `actionId` et `revision`. La fonction expose `id`, `description`, `enabled`, `inputSchema` et `outputSchema`.

## Schémas

Les lectures directes acceptent [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema), y compris les validateurs asynchrones. Pour le chat, les sorties structurées et MCP, choisissez un schéma qui implémente aussi Standard JSON Schema V1. `agent.handle` utilise les mêmes schémas d’outils que `agent.run`.

- Les entrées du modèle utilisent draft-07. Les résultats des outils et MCP utilisent draft-2020-12.
- Les objets Zod conservent le contrôle strict des clés. Configurez les autres validateurs pour refuser les champs supplémentaires si nécessaire.
- Utilisez des transformations déterministes dont la sortie peut être représentée par un schéma. L’approbation valide de nouveau l’entrée initiale.

## Contexte et droits d’accès

| `enabled` | Lecture directe | Chat | MCP |
| --- | --- | --- | --- |
| Omis | Autorisée | Disponible | Échec de l’enregistrement |
| `true` | Autorisée | Disponible | Disponible |
| `false` | Refusée | Masqué | Masqué |
| Prédicat | Autorisée si vrai | Visible si vrai | Visible si vrai |

Utilisez `true` pour les données publiques. Pour les réservations privées, déduisez [`context`](../guides/context.md) de l’identité du client connecté et revérifiez ses droits dans le service.

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

Un appel direct n’exige que le contexte de cet outil. Si vous enregistrez plusieurs outils, `createAgent` et [`createMcpServer`](mcp.md#share-permissions-across-callers) déduisent un contexte commun à tous. Si `booking` exige `allowed` et `time` et qu’un second outil exige `venueId`, fournissez les trois champs pour le client connecté. TypeScript détecte les champs manquants. Utilisez [`ToolServices<typeof tools>`](../reference/@agent-inside.core.md#toolservices) pour nommer le type combiné.

## Appels directs

Les lectures acceptent `context`, `logger` et `signal`. Les autres options concernent les actions.

Passez d’abord l’entrée, puis les options. Les lectures renvoient une promesse contenant la sortie validée. Pour une décision, omettez les arguments initiaux. Pour la récupération, passez l’identifiant du fil à la méthode `restore` de l’action. Les appels demandant une approbation renvoient un [Result](agent.md#result). La restauration peut aussi renvoyer `null`.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `context` | Défini par l’application | Au besoin | Aucune | Permissions et services actuels. |
| `storage` | [Stockage des fils](approval.md#thread-storage) | Proposition, décision et restauration | Aucune | Limiter à l’appelant et à la ressource. |
| `version` | string | Non | `id` de l’outil | Version du contrat des actions enregistrées. |
| `preview` | Booléen | Non | `true` | Demander l’approbation d’une nouvelle proposition. |
| `approvalTimeoutMs` | Entier | Non | 900000 | Durée de validité positive en millisecondes par offre. |
| `actionId` | string | Décision | — | Identifier l’offre en attente. |
| `action` | string | Décision | — | `approve` ou `reject`. |
| `threadId` | string | Restauration | — | Fil à rouvrir. |
| `logger` | [Enregistreur](../guides/context.md#observing-calls) | Non | Aucune | Observer les appels directs. |
| `signal` | AbortSignal | Non | Aucune | Annuler un appel avant validation. Omettre à la restauration. |

## Actions

Par défaut, les actions demandent une approbation. Passez à la fonction ou à l’agent un `storage` limité au périmètre autorisé. Réservez `preview: false` au code de confiance de l’hôte lorsque l’application autorise l’exécution immédiate.

Pour les estimations, enregistrez une lecture qui renvoie le prix. Chaque agent ou serveur MCP refuse les identifiants en double, même pour les lectures. Consultez la [définition de l’action](approval.md#define-an-action) et la [référence TypeScript](../reference/@agent-inside.core.md#tool).

## Demander une approbation

[Soumettez un formulaire sans modèle](approval.md#request-approval-from-a-form) ou [utilisez le chat](approval.md#request-approval-from-chat). Les deux suivent le même [processus de confirmation et de récupération](approval.md#confirm-or-decline).

Envoyez des arguments JSON. Une transformation du schéma peut renvoyer une `Date` valide ou des valeurs JSON simples. Le SDK conserve l’entrée initiale et la revalide à l’approbation. Gardez les transformations déterministes et liez toutes les conditions essentielles à la révision.

Les lectures et aperçus reçoivent le signal de l’appelant si disponible. Une fois l’écriture approuvée lancée, le SDK finit d’enregistrer son résultat même si l’appelant se déconnecte.

### Conflits de version

Si la révision a changé sans écriture, renvoyez `{"status":"version_conflict"}`. L’appelant reçoit `{"status":"not_executed"}`. Produisez un nouvel aperçu et redemandez l’approbation.

Les appels immédiats renvoient la sortie validée ou `{"status":"not_executed"}`. Omettez la version et le délai. Ces appels ne fournissent ni révision approuvée ni identifiant d’action. Utilisez l’[approbation dans un fil](approval.md) pour une récupération durable.
