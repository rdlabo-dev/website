---
title: "Reprise"
sourceRevision: b9d27d99ae53a67f24cc318bcfbb899e6f9a931d5d95fbef7bd68ec74fbff01b
---

La connexion a été interrompue après un clic sur **Confirmer**. Vérifiez le résultat avant de proposer un nouvel essai.

- **Agent ou MCP.** Restaurez le fil d’origine. Cela inclut les propositions de formulaire soumises via un agent sans modèle.
- **Appel direct.** Retrouvez l’envoi dans votre service à l’aide de l’identifiant de requête de votre application.

## Restaurer l’opération

Vérifiez à nouveau les droits du propriétaire initial sur la ressource d’origine. Utilisez l’identifiant du fil enregistré et un contexte à jour.

```ts
const result = await agent.thread({ id }).restore({ context })
```

```python
result = await agent.thread(id=id).restore(context=context)
```

Actualisez l’écran à partir du résultat de l’opération, indépendamment du texte généré.

| Résultat | Marche à suivre |
| --- | --- |
| Offre en attente | Afficher l’aperçu complet et attendre une décision explicite. |
| Action terminée | Afficher la confirmation et recharger l’enregistrement. Si la lecture échoue, réessayer uniquement la lecture. |
| Offre refusée ou opération certainement non exécutée | Informer le client que la modification n’a pas été effectuée. |
| `outcome_unknown` | Garder l’opération bloquée et résoudre le problème avec le service d’origine. |
| `thread_conflict` | Vérifier le propriétaire, les outils autorisés et la version du contrat avant de rouvrir le fil. |

## Vérifier le reçu

Chaque action fournit `reconcile` pour retrouver le reçu par identifiant d’action.

- Renvoyez `completed` pour un reçu correspondant.
- Ne renvoyez `not_executed` que si l’opération initiale ne pourra jamais être validée.
- Renvoyez `unknown` si aucun des deux résultats n’est certain. L’absence de reçu ne suffit pas à conclure. Une panne entre l’enregistrement de la prise en charge et l’envoi de l’écriture peut nécessiter une vérification côté service.

Pour une confirmation publique, renvoyez les mêmes champs `status` et `text` lors de l’exécution et du rapprochement. Incluez les deux dans le schéma de sortie. Les autres résultats réussis donnent lieu à une confirmation générique. Le message entre dans la conversation, excluez-en donc les données privées.

Une décision identique répétée peut renvoyer le reçu le plus récent. Une décision périmée ou contraire ne peut déclencher d’écriture. Le tour enregistré suivant remplace la dernière décision. Voir les [tests de redémarrage](../../test/journey.py).

## État enregistré

Rust enregistre les paires de questions et réponses terminées et le catalogue autorisé. L’approbation ajoute la question en cours, les identifiants de l’action et de l’outil, l’appel, les conditions et la date d’expiration. Avant l’envoi, l’opération ne conserve que son état, les identifiants de l’action et de l’outil, le nom enregistré et la question. La question rejoint le dialogue à la résolution. Seuls l’identifiant et l’état de la dernière action sont nécessaires pour une nouvelle livraison.

## Basculer le trafic en toute sécurité

Une offre en attente ou une écriture déjà prise en charge nécessite le nom enregistré et l’identifiant de l’outil d’origine. Si cet identifiant diffère ou manque, `thread_conflict` est renvoyé avant l’aperçu, l’exécution ou la recherche du reçu. Les reçus des opérations terminées et l’historique restent accessibles si le propriétaire, le catalogue et la version du contrat correspondent.

Lors d’une migration depuis des instantanés sans identifiants d’outils, terminez les approbations en attente sur l’ancien déploiement ou demandez une nouvelle confirmation dans un nouveau fil. Pour une écriture déjà prise en charge, **interrogez le service d’origine par identifiant d’action avant toute nouvelle tentative**. Un conflit ne prouve pas l’échec de l’écriture. Ne complétez pas les identifiants manquants à partir du catalogue actuel.

Lors d’une mise à niveau progressive, attribuez aux déploiements incompatibles des versions de contrat et des espaces de stockage distincts. La migration des anciens formats d’instantané n’est pas automatique.

1. Suspendez les nouvelles écritures sur l’ancien déploiement. Terminez les approbations en attente ou laissez-les expirer sur cette version. Avant toute nouvelle tentative, rapprochez les écritures incertaines du service d’origine.
2. Conservez les anciens instantanés à part. Démarrez les fils 0.3 dans un nouvel espace de stockage limité à l’utilisateur authentifié et à la ressource. Ne rejouez jamais une ancienne approbation avec un nouvel outil.
3. Testez l’accès, l’approbation, le refus et la reprise sur une réservation de test avant de basculer le trafic. Pour revenir en arrière, suspendez d’abord les écritures et rapprochez les opérations du nouveau déploiement. Avec l’ancien code, ne rouvrez que l’ancien espace de stockage. Revérifiez les données métier avant d’accepter une modification.

[Approbation](approval.md) · [TypeScript](../typescript/agent.md#approval-and-recovery) · [Python](../python/agent.md#approval-and-recovery)
