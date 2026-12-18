---
title: "Suspendre et reprendre une action"
sourceRevision: b28139d89ec13e230e14b741910a9c766ae0ff503ba46ae63a5893b30c21b39c
---

Un client souhaite modifier sa réservation de deux à trois personnes. Affichez le passage de 11 500 à 15 500 yens avant d’enregistrer la modification. Si le prix change pendant la validation, demandez à nouveau son accord. Le service de réservation doit vérifier les droits de l’appelant et la version dans une même transaction.

## Définir l’action

Enregistrez les opérations d’écriture dans `actions`. Votre application possède la persistance et l'idempotence. Pour [Actions non-versionnées](api.md#agent), seul un `True` littéral de `approve(name, args)` permet l'exécution.

Définissez `contract_version` pour lier chaque action de cet agent à l'aperçu approuvé par l'utilisateur. Dans ce mode, `approve(pending)` reçoit l'aperçu complet. Chaque action accepte un `expected_version` uniquement par mot-clé depuis l'exécution. Le modèle ne fournit que les arguments métier.

Liez `reservations` et `journal` à l'appelant authentifié. À l'intérieur de votre gestionnaire d'async, utilisez le même `operation_id` pour l'écriture et la revue.

```python
from agent_inside import Agent

async def change_booking(model, question, reservations, operation_id, journal, approve):
    async def update_reservation(reservation_id: str, guests: int, *, expected_version: str):
        return await reservations.update_if_current(
            reservation_id, guests, expected_version, operation_id
        )

    agent = Agent(model, actions=[update_reservation], contract_version="1", approve=approve)
    return await agent.run(question, operation=operation_id, journal=journal)
```

## Reprendre l’opération

Exécutez de nouveau avec la même question, ID et journal à reprendre. Si vous fournissez un budget, donnez-lui une chaîne stable et non vide `scope` qui identifie le compte et la politique de facturation.

- Si l’action déclare un [aperçu](tools.md#preview-a-change), les deux chemins utilisent cette fonction. Sinon, `journal.preview(name, args)` lit la révision, le résumé et les modifications en cours.
- `approve(pending)` vérifie le consentement pour ce document exact. Retourne `False` à reporter. Après approbation, retournez le document sous `approved` avec les faits actuels `authorized`, `valid` et `revision`. Un aperçu modifié exige un nouveau consentement.
- `journal.pending(record)` stocke une requête différée ou vérifie un enregistrement en attente identique. Retourner `True` littéral en cas de succès. Tout autre résultat, y compris `None`, arrête l'exécution avec `thread_conflict`. Ne jamais écraser une revendication. Si l’aperçu change, vérifiez que l’enregistrement en attente pour la même opération correspond toujours à celui que vous avez lu et remplacez uniquement cet enregistrement de manière atomique.
- `journal.claim(record)` revérifie la permission et l'expiration, revendique atomiquement l'opération et renvoie l'enregistrement acquis sous `claimed` avec ces mêmes faits. Retournez `False` si la réclamation échoue.
- Revérifier l'autorisation au commit. Stocker le reçu avec la mise à jour. Retourner une chaîne de caractères sur le succès ou `{"status": "version_conflict"}` si la mise à jour conditionnelle a échoué. Démarrer une nouvelle opération pour un conflit confirmé. Si la réponse est perdue, `journal.load()` doit retourner la revendication enregistrée afin que `journal.reconcile(call)` puisse rechercher le reçu sans autre écriture.

L’[exemple de reprise](examples.md#inspect-a-recovery) montre comment retrouver une réponse perdue en vérifiant le reçu. Pour les écritures versionnées, consultez les [tests de réservation SQLite](../../sdk/python/tests/test_agent.py). Le [journal non versionné](../../runtime/README.md#resume-a-pending-approval) utilise un autre rappel `claim` qui renvoie `True` en cas de succès.


## Annuler avant exécution

Pour une requête avec point de reprise, appelez `await thread.discard(run_id, context=shop, operation=key, journal=journal)` depuis une route authentifiée. Le propriétaire de la conversation peut retirer cette demande précise même après la perte du droit d’exécution ou une modification du contrat de l’action. Il en va de même si le premier enregistrement a été sauvegardé mais que son accusé de réception a été perdu. Le fil conserve une clé de comparaison avant l’écriture dans le journal. Cette clé n’autorise aucune exécution.

Pour le chat autonome et les opérations MCP autonomes, les contrôles actuels des droits et du contrat restent en vigueur. Pour une opération autonome dans le chat ou via MCP, transmettez l’enregistrement exact détenu par l’hôte à `await agent.cancel_pending(record, context=shop, operation=key, journal=journal)`. Avec un budget, transmettez aussi le `budget` initial à `discard`. Dans les deux cas, `journal.cancel(expected, replacement)` doit comparer atomiquement l’intégralité de l’enregistrement en attente et n’enregistrer le remplacement annulé que si tout correspond. Renvoyez la valeur littérale `True` en cas de succès. Revérifiez le propriétaire dans cette transaction.

Si un fil s’arrête avant toute entrée dans le journal, `discard` appelle `journal.cancel(None, replacement)`. Dans la même transaction, vérifiez le propriétaire et insérez l’annulation uniquement si l’identifiant de l’opération est encore libre. Tout enregistrement en attente ou toute prise en charge existante est prioritaire sur cette insertion.

Si le journal enregistre l’annulation mais que la sauvegarde du fil échoue, relancez `discard` avec les mêmes identifiants. Si l’annulation correspond, le fil peut finir de supprimer son point de contrôle sans réécrire dans le journal.

Conservez l’enregistrement annulé sous l’identifiant initial pour que les nouvelles tentatives renvoient `cancelled`. Une décision périmée ou une opération déjà prise en charge ne peut être annulée ainsi. Rapprochez toute opération prise en charge avant d’en ouvrir une nouvelle. Fermer un flux ou refuser une nouvelle vérification d’approbation MCP n’annule pas une opération métier existante.
