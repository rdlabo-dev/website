---
title: "Référence de l’API des outils (TypeScript)"
sourceRevision: e9d8b3f95bc52c52957f3a9a4c796d5a5f6634695d58340c40b4914907afb128
---

## Propriétés de `tool()`

| Propriété | Type | Obligatoire | Valeur par défaut | Rôle |
| --- | --- | --- | --- | --- |
| `id` | string | Lors de la définition de `preview` | Aucune | Identifiant stable, unique dans un registre. |
| `description` | string | Oui | — | Indiquer quand appeler l’outil. |
| `enabled` | Booléen ou fonction | MCP | [Selon l’appelant](#access-control-and-visibility) | Contrôle l’accès. La fonction reçoit `context`. |
| `inputSchema` | Schéma d’objet | Oui | — | Valider les arguments. |
| `outputSchema` | Schéma | Oui | — | Valider le résultat. |
| `preview` | Fonction | Pour l’approbation | Aucune étape d’approbation | Calcule une [proposition](../typescript/approval.md#ask-for-approval-before-running-a-tool) sans écrire. |
| `execute` | Fonction | Oui | — | Exécuter l’opération avec les arguments validés. |

La fonction renvoyée expose `id`, `description`, `enabled`, `inputSchema` et `outputSchema`. Voir les [signatures TypeScript](@agent-inside.core.md#tool).

## Contrôle d’accès et visibilité

| `enabled` | Lecture directe | Chat | MCP |
| --- | --- | --- | --- |
| Omis | Autorisée | Disponible | Échec de l’enregistrement |
| `true` | Autorisée | Disponible | Disponible |
| `false` | Refusée | Masqué | Masqué |
| Fonction | Autorisée si vrai | Visible si vrai | Visible si vrai |

Un appel direct refusé lève `Error: Access denied` avant l’exécution de `execute`. [Vérifiez les droits dans l’outil](../typescript/tools.md#3-control-access-with-enabled) même si votre application masque le bouton correspondant.

Quand vous [enregistrez plusieurs outils](../typescript/tools.md#use-multiple-tools), l’agent et le serveur MCP déduisent un type combinant les exigences de tous les outils. Si une consultation de réservation exige `userId` et `permission` et une recherche d’établissement `venueId`, passez les trois propriétés ensemble. Vous pouvez annoter `context` avec [`ToolServices<typeof tools>`](@agent-inside.core.md#toolservices).

Pour une lecture, la description de l’outil comprend le schéma de sortie. Le SDK omet les schémas génériques comme `z.json()` qui n’ajoutent ni contrainte ni description. Incluez uniquement les champs que l’appelant peut consulter, comme le nombre de convives et le prix de sa réservation.

Pour une action, le modèle voit la description et le schéma d’entrée. Le SDK exclut `outputSchema` de la requête au modèle et l’utilise pour valider le résultat après `execute`.

## Nom d’enregistrement, `id` et `actionId`

| Identifiant | Exemple | Rôle |
| --- | --- | --- |
| Nom d’enregistrement | `updateBooking` dans `tools: { updateBooking }` | Nom appelé par un modèle ou un client MCP. |
| `id` | `'booking.update'` | Identifie l’outil d’une requête à l’autre. Obligatoire si vous définissez `preview`. |
| `actionId` | `result.actionId` | Identifie une opération. Pour les décisions, utilisez l’identifiant que l’utilisateur a examiné. |

Conservez le nom d’enregistrement et l’identifiant de l’outil lors de la reprise d’une conversation enregistrée. Les agents et serveurs MCP refusent les identifiants en double, y compris ceux des consultations.

## Arguments de `preview` et `execute`

Les deux gestionnaires reçoivent l’entrée validée en premier argument et un objet doté des propriétés suivantes en second. Chacun peut renvoyer une promesse.

| Propriété | Type | Disponibilité |
| --- | --- | --- |
| `context` | Défini par l’application | Valeur fournie par l’application pour cet appel. |
| `signal` | AbortSignal | Selon disponibilité pour les consultations, aperçus et écritures immédiates. |
| `revision` | string | Écritures approuvées uniquement. Identifie les conditions examinées. |
| `actionId` | string | Écritures approuvées et écritures immédiates via un agent ou MCP. Utilisez cet identifiant pour rechercher le reçu. À lui seul, il ne prouve pas l’approbation. |

Une fois l’écriture approuvée démarrée, le SDK poursuit le traitement jusqu’à l’enregistrement du résultat, même si l’appelant se déconnecte.

## Propriétés des appels directs

| Propriété | Type | Obligatoire | Valeur par défaut | Rôle |
| --- | --- | --- | --- | --- |
| `context` | Défini par l’application | Au besoin | Aucune | Permissions et services actuels. |
| `storage` | [ThreadStorage](../typescript/storage.md) | Proposition, décision et restauration | Aucune | Conservez les propositions et reçus pour l’appelant autorisé. |
| `version` | string | Non | `id` de l’outil | Utilisez la même version du contrat pour la proposition, la décision et la restauration. |
| `preview` | Booléen | Non | `true` | Demandez l’approbation d’une nouvelle modification. |
| `approvalTimeoutMs` | Entier | Non | 900000 | Durée de validité positive en millisecondes par proposition. |
| `actionId` | string | Décision | — | Identifie la proposition affichée. |
| `action` | string | Décision | — | Passez `approve` ou `reject`. |
| `logger` | [Enregistreur](logging.md) | Non | Aucune | Observez l’appel en cours. |
| `signal` | AbortSignal | Non | Aucune | Demandez l’annulation avant validation de la transaction. Omettez ce paramètre pour la restauration. |

## Arguments et valeurs de retour des appels directs

Chaque appel renvoie une promesse. Les exemples suivants supposent que l’application fournit le `context` actuel et, pour les actions enregistrées, le même `storage` limité au périmètre.

### Consulter une réservation

`getBooking({ bookingId: 'B42' }, { context, storage })` renvoie la sortie validée. Vous pouvez passer `logger`, `signal` et `storage`. Une lecture directe n’accède jamais au stockage.

### Demander une approbation

`updateBooking({ guests: 4 }, { context, storage })` renvoie un [Result](typescript-agent.md#result). Si son statut vaut `pending`, affichez la proposition. Envoyez des arguments JSON. Le SDK enregistre l’entrée d’origine et la valide à nouveau lors de l’approbation.

Utilisez des nombres finis dans les modifications de l’aperçu. Le SDK rejette `NaN` et les montants infinis avant d’enregistrer une proposition.

Pour une proposition directe, TypeScript déduit les champs JSON de `preview`. Par exemple, si vous renvoyez `changes: { seats }` avec un champ `seats` numérique, vous pouvez utiliser `result.changes.seats.toFixed()` après avoir vérifié `result.status === 'pending'`. Si une approbation directe nécessite une nouvelle décision, elle relance l’aperçu actuel et conserve donc le même type. Vérifiez la structure des modifications issues d’une restauration ou d’un chat avant de les utiliser.

### Approuver ou refuser

`updateBooking({ actionId, action: 'approve', context, storage })` renvoie un [Result](typescript-agent.md#result). Passez un seul objet et omettez les arguments d’origine. Utilisez `'reject'` en cas de refus du client. Un nouveau résultat `pending` exige une nouvelle décision. Seul `executed` confirme l’écriture.

### Restaurer

`updateBooking.restore(threadId, { context, storage })` prend l’identifiant du fil (une chaîne) en premier argument et renvoie le résultat enregistré ou `null` si le fil n’a aucune opération en cours.

### Exécuter immédiatement

La fonction `preview` de la définition d’un outil calcule une proposition. Passer `preview: false` à l’appel permet de sauter cette étape. Seul le code de confiance de l’hôte peut définir cette option quand l’application autorise l’exécution immédiate. Les appels directs à exécution immédiate ne reçoivent aucun identifiant d’action du SDK. Utilisez l’identifiant de requête de l’application pour éviter les écritures en double.

Par exemple, `updateBooking({ guests: 4 }, { context, storage, preview: false })` exige un gestionnaire acceptant les écritures sans révision ni identifiant d’action. L’[exemple d’approbation](../typescript/approval.md#ask-for-approval-before-running-a-tool) refuse ces appels délibérément. Omettez `version` et `approvalTimeoutMs`. L’appel renvoie la sortie validée. Si le gestionnaire lève `VersionConflictError`, interceptez l’exception dans l’application. Pour une récupération durable, utilisez l’[approbation avec stockage](../typescript/approval.md).

## Schémas

Les lectures directes acceptent [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema), y compris les validateurs asynchrones. Pour le chat, les sorties structurées et MCP, choisissez un schéma qui implémente aussi Standard JSON Schema V1. `agent.handle` utilise les mêmes schémas d’outils que `agent.run`.

- Le SDK utilise draft-07 pour les entrées du modèle et draft-2020-12 pour les résultats d’outils et MCP.
- Par défaut, les objets d’entrée de Zod 4 Classic refusent les clés inconnues, y compris dans les détails imbriqués d’une réservation et les objets contenus dans des tableaux. Pour autoriser des champs supplémentaires dans des données imbriquées, définissez un schéma catchall ou utilisez `z.looseObject`. Si vous passez directement un objet Zod comme `inputSchema`, la liste des arguments de premier niveau reste stricte.
- Le SDK conserve le schéma à l’intérieur de `.catch()`, car l’ajout d’une erreur de validation à cet endroit risquerait de remplacer un nombre de convives valide par la valeur de repli. Évitez les valeurs de repli pour les champs qui exigent une décision humaine.
- Pour les intersections, Zod Mini ou d’autres validateurs, définissez dans votre schéma la règle applicable aux clés inconnues. Si vous acceptez toute entrée en amont d’un pipeline de validation, vérifiez explicitement le résultat, par exemple avec `z.unknown().pipe(z.strictObject({ guests: z.int() }))`.
- Conservez des transformations déterministes dont la sortie peut être représentée par un schéma. Les entrées de modification d’une réservation peuvent devenir des objets `Date` valides ou de simples valeurs JSON.
