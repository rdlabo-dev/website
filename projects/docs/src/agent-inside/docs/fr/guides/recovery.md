---
title: "Reprise"
sourceRevision: 3f792e606d56b07acddcfce0cc22f8fc98318c31475914659357486b31372d04
---

Interceptez les exceptions des outils à l’endroit où vous appelez le SDK. Une lecture ou le premier aperçu peut lever une exception, tout comme le nouvel aperçu ou l’écriture approuvée lors de la décision. L’application décide si elle réessaie.

Si la connexion tombe après **Confirmer**, la réservation a peut-être déjà changé. Avant d’envoyer la décision, conservez l’identifiant du fil et l’identifiant d’action affiché dans la session autorisée.

- **Chat.** Restaurez le fil d’origine avec l’agent.
- **Fonction, formulaire ou MCP.** Appelez `restore` sur la même action avec l’identifiant du fil, le stockage délimité et la version initiale du contrat. Pour MCP, utilisez la version du serveur.
- **Écritures immédiates.** Fournissez un identifiant de requête applicatif pour éviter les doublons. Si la première réponse se perd avant réception de l’identifiant du fil, recherchez la demande dans votre service avant de réessayer.

## Tours interrompus

Interceptez `AgentError` de `@agent-inside/core` ou `agent_inside` et examinez `reason`. Le message suggère une suite aux développeurs. Comme sa formulation peut changer, fondez vos branchements sur les champs. Les exceptions applicatives et l’annulation se propagent séparément. Si le résultat est `outcome_unknown`, vérifiez l’écriture initiale.

| Champ d’exception | Type | Disponibilité |
| --- | --- | --- |
| `reason` | string | Toujours. Voir le tableau suivant. |
| `limitReason` (Python `limit_reason`) | string | Précision facultative pour `limit`, soit `request_size` ou `token_budget`. |

| Motif | Étape suivante |
| --- | --- |
| `thread_conflict` | Vérifiez le périmètre de l’appelant et l’identifiant du fil. Pour une action, restaurez la dernière offre ou le dernier reçu avant de décider à nouveau. |
| `limit` | Examinez `limitReason` (en Python, `limit_reason`) si disponible. [Réduisez la requête ou ajustez le budget](context.md#limits). |
| `max_steps` | Précisez la question ou réduisez le nombre de consultations. La même requête peut atteindre la même limite d’étapes. |
| `error` | Vérifiez le journal du tour, la réponse du fournisseur et le schéma de sortie. Contrôlez toute écriture éventuelle avant de réessayer. |

## Annulation

Interrompez la requête TypeScript avec un `AbortSignal` ou annulez la tâche Python. Les lectures et aperçus asynchrones doivent transmettre le signal ou laisser `asyncio.CancelledError` se propager. Un appel synchrone ne peut être interrompu en cours d’exécution.

Le moteur réserve les écritures approuvées et les écritures immédiates effectuées via un agent ou MCP. Une annulation avant la réservation empêche l’exécution. Si elle survient pendant l’enregistrement de la réservation d’écriture, le moteur finalise cette étape et consigne `not_executed` si l’écriture a été arrêtée. Une fois l’écriture réservée lancée, le moteur poursuit son exécution et tente d’enregistrer le reçu même si l’appelant se déconnecte. Si vous avez l’identifiant du fil, restaurez le fil pour vérifier le résultat.

Un appel direct à la fonction d’action avec `preview: false` ou `preview=False` omet la réservation d’écriture. L’annulation peut interrompre l’appel et le SDK ne stocke aucun reçu. Vérifiez le service avec l’identifiant de requête de votre application avant de réessayer.

## Restaurer l’opération

Vérifiez à nouveau les droits du propriétaire initial sur la ressource d’origine. Utilisez l’identifiant du fil enregistré et un contexte à jour.

```ts
const result = await agent.restore(threadId, { context, storage })
```

```python
result = await agent.restore(thread_id, context=context, storage=storage)
```

La restauration renvoie le dernier état du fil. Vérifiez que le reçu correspond à l’identifiant d’action envoyé avant d’afficher un succès. Si une réponse contenant une nouvelle offre s’est perdue, affichez l’aperçu restauré et redemandez l’approbation. N’appliquez jamais l’ancienne décision au nouvel identifiant.

| Résultat | Marche à suivre |
| --- | --- |
| `pending` | Affichez l’aperçu complet et attendez une décision explicite. |
| `executed` | Affichez la confirmation et rechargez l’enregistrement. En cas d’échec, répétez uniquement la lecture. |
| `rejected` ou `not_executed` | Indiquez au client que la modification n’a pas eu lieu. |
| `outcome_unknown` | Garder l’opération bloquée et résoudre le problème avec le service d’origine. |
| `null` ou `None` | Ce fil n’a ni offre ni reçu en cours. |
| Exception avec `thread_conflict` dans le journal | Vérifiez le propriétaire, les outils autorisés et la version du contrat avant la réouverture. |

## Vérifier le reçu

Si le SDK a enregistré un reçu avant la perte de la réponse, `restore()` le renvoie. S’il a seulement réservé l’écriture, `restore()` renvoie `outcome_unknown` sans appeler l’outil. Le processus a pu s’arrêter avant l’envoi ou après la validation par le service. Le fil d’origine reste bloqué même après expiration de l’offre.

Vérifiez l’opération initiale dans votre service avec l’identifiant d’action conservé avant l’approbation.

- Si le service confirme la modification, affichez le résultat et actualisez la réservation.
- Si le service garantit que l’écriture initiale ne pourra jamais aboutir, vous pouvez demander une nouvelle approbation dans un nouveau fil.
- Sinon, suspendez la modification et confiez le dossier à une personne chargée de l’examiner. L’absence de reçu ou un nombre de convives identique ne suffit pas à établir les faits. Un nouveau fil reçoit un nouvel identifiant d’action et risque de dupliquer une écriture.

Pour une confirmation publique, renvoyez `status: "completed"` et `text` à l’exécution. Incluez les deux dans le schéma de sortie. Les autres succès donnent une confirmation générique. Le message entre dans la conversation, donc excluez-en toute donnée privée.

Une décision identique répétée peut renvoyer le reçu le plus récent. Une décision périmée ou contraire ne peut déclencher d’écriture. Le tour enregistré suivant remplace la dernière décision. Voir les [tests de redémarrage](../../test/journey.py).

## État enregistré

Rust enregistre les paires de questions et réponses terminées et le catalogue autorisé. L’approbation ajoute la question en cours, les identifiants de l’action et de l’outil, l’appel, les conditions et la date d’expiration. Avant l’envoi, l’opération ne conserve que son état, les identifiants de l’action et de l’outil, le nom enregistré et la question. La question rejoint le dialogue à la résolution. Seuls l’identifiant et l’état de la dernière action sont nécessaires pour une nouvelle livraison.

## Basculer le trafic en toute sécurité

Une offre en attente ou une écriture réservée exige le nom enregistré et l’identifiant d’outil d’origine. Un identifiant différent ou absent interrompt l’opération avant aperçu, exécution ou restauration. Le SDK lève une exception et le journal des tours, si activé, signale `thread_conflict`. HTTP renvoie 409 pour une requête valide en conflit ou un événement d’erreur SSE. Les reçus définitifs et l’historique restent accessibles si le propriétaire, le catalogue et la version du contrat correspondent.

Pour les fils de chat v0.4.0, conservez le périmètre de stockage, les outils autorisés et la version du contrat.

- **En attente** — Le nouveau déploiement ne permet ni d’approuver ni de refuser une action identifiée par un simple UUID. Terminez sur l’ancien déploiement ou attendez l’expiration. Ensuite, la restauration ne renvoie plus d’offre et une nouvelle question peut poursuivre le fil UUID. Redemandez une décision pour toute nouvelle offre.
- **Écriture réservée** — La restauration renvoie `outcome_unknown`. Vérifiez le service d’origine avant toute nouvelle écriture, même après expiration.
- **Reçu** — La restauration lit le résultat enregistré sans réexécuter l’action. Conservez l’identifiant d’action initial pour retrouver le reçu.

Pour les fils à identifiant personnalisé, récupérez reçus et réservations d’écriture via le SDK. Pour les questions suivantes, ouvrez une nouvelle conversation avec un UUID généré par le SDK. HTTP refuse avec le code 400 les identifiants de fil autres que des UUID et les anciens corps de décision.

Lors d’une migration depuis des instantanés sans identifiants d’outils, terminez les approbations en attente sur l’ancien déploiement ou demandez une nouvelle confirmation dans un nouveau fil. Pour une écriture déjà prise en charge, **interrogez le service d’origine par identifiant d’action avant toute nouvelle tentative**. Un conflit ne prouve pas l’échec de l’écriture. Ne complétez pas les identifiants manquants à partir du catalogue actuel.

### Formats de stockage incompatibles

Lors d’une mise à niveau progressive entre déploiements incompatibles, séparez les versions de contrat et les espaces de noms de stockage. Les anciens formats d’instantanés ne sont pas migrés automatiquement.

1. Suspendez les nouvelles écritures sur l’ancien déploiement. Terminez-y les approbations en attente ou laissez-les expirer. Vérifiez les écritures incertaines auprès du service d’origine avant de réessayer.
2. Isolez les anciens instantanés. Ouvrez les nouveaux fils dans un nouvel espace de noms de stockage limité à l’utilisateur authentifié et à la ressource. Ne réutilisez jamais une ancienne approbation sur un nouvel outil.
3. Vérifiez l’accès, l’approbation, le refus et la récupération sur une réservation test avant de basculer le trafic. Pour revenir en arrière, suspendez d’abord les écritures et vérifiez les opérations incertaines sur le nouveau déploiement. Rouvrez uniquement l’ancien espace de noms avec l’ancien code. Revérifiez les données métier avant d’accepter une modification.

[Approbation](approval.md) · [TypeScript](../typescript/agent.md#approval-and-recovery) · [Python](../python/agent.md#approval-and-recovery)
