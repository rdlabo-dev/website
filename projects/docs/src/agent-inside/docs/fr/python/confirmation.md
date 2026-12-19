---
title: "Suspendre et reprendre une action"
sourceRevision: 258ef6cea1c365c7d3cf7424432fe51fe5445113d8d43e8a61575013ca38ac68
---

Un client souhaite modifier sa réservation de deux à trois personnes. Affichez le passage de 11 500 à 15 500 yens avant d’enregistrer la modification. Si le prix change pendant la validation, demandez à nouveau son accord. Le service de réservation doit vérifier les droits de l’appelant et la version dans une même transaction.

## Définir l’action

Marquez les écritures avec `@tool(kind=ToolKind.ACTION)` et enregistrez-les dans `tools`. L’application gère la persistance et l’idempotence. Pour les [actions non versionnées](api.md#agent), seule la valeur littérale `True` renvoyée par `approve(name, args)` autorise l’exécution.

Définissez `contract_version` pour lier chaque action de cet agent à l’aperçu approuvé par l’utilisateur. Dans ce mode, `approve(pending)` reçoit l’aperçu complet. Le journal doit conserver l’aperçu et sa révision. Une reprise sans ces données pour un enregistrement en attente ou déjà pris en charge renvoie `thread_conflict`. Chaque action reçoit du moteur le paramètre `expected_version` uniquement par mot-clé. Le modèle ne fournit que les arguments métier.

Liez `reservations` et `journal` à l'appelant authentifié. À l'intérieur de votre gestionnaire d'async, utilisez le même `operation_id` pour l'écriture et la revue.

```python
from agent_inside import Agent, ToolKind, tool

async def change_booking(model, question, reservations, operation_id, journal, approve):
    @tool(kind=ToolKind.ACTION)
    async def update_reservation(reservation_id: str, guests: int, *, expected_version: str):
        return await reservations.update_if_current(
            reservation_id, guests, expected_version, operation_id
        )

    agent = Agent(model, tools=[update_reservation], contract_version="1", approve=approve)
    return await agent.run(question, operation=operation_id, journal=journal)
```

## Reprendre l’opération

Pour une conversation enregistrée, utilisez [thread.resume](conversations.md#resume-an-action). Pour un appel `agent.run` autonome, relancez avec la même question, le même identifiant et le même journal. Si vous fournissez un budget, donnez-lui une chaîne `scope` stable et non vide identifiant le compte et la politique de facturation. Modifier, supprimer ou ajouter une portée empêche l’approbation et le rapprochement d’une opération existante.

- Si l’action déclare un [aperçu](tools.md#preview-a-change), les deux chemins utilisent cette fonction. Sinon, `journal.preview(name, args)` lit la révision, le résumé et les modifications en cours.
- `approve(pending)` vérifie le consentement pour ce document exact. Retourne `False` à reporter. Après approbation, retournez le document sous `approved` avec les faits actuels `authorized`, `valid` et `revision`. Un aperçu modifié exige un nouveau consentement.
- `journal.pending(record)` stocke une requête différée ou vérifie un enregistrement en attente identique. Retourner `True` littéral en cas de succès. Tout autre résultat, y compris `None`, arrête l'exécution avec `thread_conflict`. Ne jamais écraser une revendication. Si l’aperçu change, vérifiez que l’enregistrement en attente pour la même opération correspond toujours à celui que vous avez lu et remplacez uniquement cet enregistrement de manière atomique.
- `journal.claim(record)` revérifie la permission et l'expiration, revendique atomiquement l'opération et renvoie l'enregistrement acquis sous `claimed` avec ces mêmes faits. Retournez `False` si la réclamation échoue.
- Revérifier l'autorisation au commit. Stocker le reçu avec la mise à jour. Retourner une chaîne de caractères sur le succès ou `{"status": "version_conflict"}` si la mise à jour conditionnelle a échoué. Démarrer une nouvelle opération pour un conflit confirmé. Si la réponse est perdue, `journal.load()` doit retourner la revendication enregistrée afin que `journal.reconcile(call)` puisse rechercher le reçu sans autre écriture.

L’[exemple de reprise](examples.md#inspect-a-recovery) montre comment retrouver une réponse perdue en vérifiant le reçu. Pour les écritures versionnées, consultez les [tests de réservation SQLite](../../sdk/python/tests/test_agent.py). Le [journal non versionné](../../runtime/README.md#resume-a-pending-approval) utilise un autre rappel `claim` qui renvoie `True` en cas de succès.

## Annuler avant exécution

Pour une requête avec point de reprise, appelez `await thread.discard(run_id, context=shop, operation=key, journal=journal)` depuis une route authentifiée. Le propriétaire de la conversation peut retirer cette demande précise même après la perte du droit d’exécution ou une modification du contrat de l’action. Il en va de même si le premier enregistrement a été sauvegardé mais que son accusé de réception a été perdu. Le fil conserve une clé de comparaison avant l’écriture dans le journal. Cette clé n’autorise aucune exécution.

Pour un chat autonome ou une opération MCP, l’hôte gère l’annulation. Avec un budget, fournissez aussi la valeur `budget` d’origine à `discard`. Pour `discard` comme pour une réponse négative de `resume`, `journal.cancel(expected, replacement)` doit comparer atomiquement tout l’enregistrement en attente et ne sauvegarder son remplacement annulé qu’en cas de correspondance exacte. Renvoyez la valeur littérale `True` en cas de succès. Vérifiez à nouveau le propriétaire dans cette transaction.

Si un fil s’arrête avant toute entrée dans le journal, `discard` appelle `journal.cancel(None, replacement)`. Dans la même transaction, vérifiez le propriétaire et insérez l’annulation uniquement si l’identifiant de l’opération est encore libre. Tout enregistrement en attente ou toute prise en charge existante est prioritaire sur cette insertion.

Si le journal enregistre l’annulation mais que la sauvegarde du fil échoue, relancez `discard` avec les mêmes identifiants. Si l’annulation correspond, le fil peut finir de supprimer son point de contrôle sans réécrire dans le journal.

Conservez l’enregistrement annulé sous l’identifiant initial pour que les nouvelles tentatives renvoient `cancelled`. Une décision périmée ou une opération déjà prise en charge ne peut être annulée ainsi. Rapprochez toute opération prise en charge avant d’en ouvrir une nouvelle. Fermer un flux ou refuser une nouvelle vérification d’approbation MCP n’annule pas une opération métier existante.
