---
title: "Erreurs et annulation"
sourceRevision: "1badf9ce18e7575e173758543562d27bb55accc9e916a8d5d89755efb15c828f"
---

Interceptez les exceptions des outils là où votre application appelle le SDK. Une recherche, le premier aperçu, le recalcul de l’aperçu au moment de l’approbation et l’écriture peuvent tous lever une exception. C’est à l’application de décider s’il faut réessayer.

Utilisez `VersionConflictError` de `@agent-inside/core` ou de `agent_inside` uniquement si la révision approuvée est obsolète et que l’application a vérifié qu’aucune écriture n’a eu lieu. Pour une action gérée par le SDK, cette exception levée par le gestionnaire d’écriture se traduit par `not_executed`. Les appels directs avec `preview: false` ou `preview=False` la transmettent à l’appelant. La validation de la sortie peut échouer après une écriture. Vérifiez donc l’opération initiale avant de réessayer.

## Lorsqu’un tour s’arrête

Interceptez `AgentError` de `@agent-inside/core` ou de `agent_inside` et examinez `reason`. Les messages d’exception guident les développeurs, mais leur formulation peut changer. Utilisez les champs pour déterminer la suite du traitement. Les exceptions de l’application et les annulations se propagent séparément. Si vous recevez `outcome_unknown`, vérifiez l’écriture initiale.

| Champ de l’exception | Type | Disponibilité |
| --- | --- | --- |
| `reason` | string | Toujours présent. Voir le tableau ci-dessous. |
| `limitReason` (Python `limit_reason`) | string | Précision facultative pour `limit`, soit `request_size`, soit `token_budget`. |

| Motif | Reprise |
| --- | --- |
| `thread_conflict` | Vérifiez le périmètre d’accès de l’appelant et l’ID du fil. Des sauvegardes simultanées peuvent aussi entraîner un conflit. Pour modifier une réservation, restaurez la proposition ou le reçu le plus récent avant de demander une nouvelle décision. |
| `limit` | Examinez `limitReason` (`limit_reason` en Python) si ce champ est présent. [Réduisez la requête ou ajustez le budget](context.md#limits). |
| `max_steps` | Précisez la question ou réduisez le nombre de recherches. Répéter la même requête risque d’atteindre à nouveau la limite d’étapes. |
| `error` | Examinez le journal du tour, la réponse du fournisseur et le schéma de sortie. Vérifiez toute écriture éventuelle avant de réessayer. |

## Annulation

Interrompez la requête TypeScript avec un `AbortSignal` ou annulez la tâche Python. Les lectures et aperçus asynchrones doivent transmettre le signal ou laisser `asyncio.CancelledError` se propager. Un traitement synchrone ne peut pas être interrompu en cours d’appel.

Le moteur d’exécution réserve les écritures approuvées et les écritures immédiates effectuées par un agent ou via MCP. Une annulation avant la réservation empêche l’exécution. Si elle survient pendant l’enregistrement de la réservation d’écriture, le moteur finalise cette étape et consigne `not_executed` si l’écriture a été interrompue. Une fois l’écriture lancée, le moteur poursuit l’exécution et tente de sauvegarder le reçu, même si l’appelant se déconnecte. Si vous disposez de l’ID du fil, restaurez le fil pour vérifier le résultat.

Un appel direct à une fonction d’action avec `preview: false` ou `preview=False` omet la réservation d’écriture. Une annulation peut interrompre l’appel et le SDK ne conserve aucun reçu. Avant de réessayer, interrogez le service avec l’ID de requête de votre application.

## Lorsque le résultat est inconnu

Le SDK renvoie le statut `outcome_unknown` lorsqu’il a enregistré le fil avant de lancer une écriture mais ne peut pas en confirmer le résultat. Traitez ce statut du résultat séparément de `AgentError.reason`.

Utilisez la valeur restaurée de `actionId` (TypeScript) ou `action_id` (Python) pour rechercher l’écriture dans le service d’origine, dans le périmètre authentifié. Cet identifiant désigne une opération réservée même si l’agent ou MCP a omis l’aperçu. Il ne prouve pas l’approbation. En l’absence de reçu, le résultat reste incertain. Même si le nombre de convives correspond à la demande, cela ne prouve pas que l’écriture initiale a réussi.

- Si le service confirme l’écriture, affichez le reçu et rechargez la réservation.
- Si le service garantit que l’écriture initiale ne pourra jamais être validée, vous pouvez redemander une approbation.
- Si le doute persiste, attendez avant de soumettre à nouveau la demande et faites appel à un opérateur. Dans un nouveau fil, la demande reçoit un nouvel ID de proposition et la modification risque d’être appliquée deux fois.

Renvoyer la même décision peut renvoyer le dernier résultat. Une décision obsolète ou contradictoire ne peut pas déclencher d’écriture. L’enregistrement du tour suivant remplace la dernière décision. Comparez donc l’ID reçu à celui de la proposition initiale.

Consultez les guides sur l’approbation pour savoir comment traiter chaque statut restauré.

- [TypeScript](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [Python](../python/approval.md#recover-when-no-response-arrives-after-approval)
