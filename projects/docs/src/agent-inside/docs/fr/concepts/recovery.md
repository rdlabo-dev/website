---
title: "Reprise"
sourceRevision: a026e7c60f3af482b8eddc75a57a8f861d6668832b8f35bb6093d0f147f20217
---

Si la connexion est coupée pendant l’enregistrement d’une réservation, rouvrez le fil initial avec le même propriétaire autorisé et appelez `restore`. Ne répétez pas l’écriture. Utilisez le résultat pour mettre à jour l’écran indépendamment du texte généré.

| Résultat | Marche à suivre |
| --- | --- |
| Offre en attente | Afficher l’aperçu complet et attendre une décision explicite. |
| Action terminée | Afficher la confirmation et recharger l’enregistrement. Si la lecture échoue, réessayer uniquement la lecture. |
| Offre refusée ou opération certainement non exécutée | Informer le client que la modification n’a pas été effectuée. |
| `outcome_unknown` | Garder l’opération bloquée et résoudre le problème avec le service d’origine. |
| `thread_conflict` | Vérifier le propriétaire, les outils autorisés et la version du contrat avant de rouvrir le fil. |

## Vérifier le reçu

Chaque action fournit `reconcile` pour retrouver son reçu par identifiant d’action. Ne renvoyez `completed` que pour un reçu correspondant, ou `not_executed` que si l’opération initiale ne pourra jamais être validée. L’absence de reçu ne suffit à prouver ni l’un ni l’autre. Même une panne survenue après la prise en charge persistante mais avant l’envoi peut nécessiter une vérification côté service.

Pour une confirmation publique, renvoyez les mêmes champs `status` et `text` lors de l’exécution et du rapprochement. Incluez les deux dans le schéma de sortie. Les autres résultats réussis donnent lieu à une confirmation générique. Le message entre dans la conversation, excluez-en donc les données privées.

Une décision identique répétée peut renvoyer le reçu le plus récent. Une décision périmée ou contraire ne peut déclencher d’écriture. Le tour enregistré suivant remplace la dernière décision. Voir les [tests de redémarrage](../../test/journey.py).

## Basculer le trafic en toute sécurité

1. Suspendez les nouvelles écritures sur l’ancien déploiement. Terminez les approbations en attente ou laissez-les expirer sur cette version. Avant toute nouvelle tentative, rapprochez les écritures incertaines du service d’origine.
2. Conservez les anciens instantanés à part. Démarrez les fils 0.3 dans un nouvel espace de stockage limité à l’utilisateur authentifié et à la ressource. Ne rejouez jamais une ancienne approbation avec un nouvel outil.
3. Testez l’accès, l’approbation, le refus et la reprise sur une réservation de test avant de basculer le trafic. Pour revenir en arrière, suspendez d’abord les écritures et rapprochez les opérations du nouveau déploiement. Avec l’ancien code, ne rouvrez que l’ancien espace de stockage. Revérifiez les données métier avant d’accepter une modification.

[Guide de développement](../README.md)
