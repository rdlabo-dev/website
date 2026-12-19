---
title: "Conversations"
sourceRevision: 8ca1c07f76b758e9cec2eb9088c1c03891d1abc50421d440738f6e1c0c167f68
---

Après [la première vérification des disponibilités](README.md), « Pour six ? » prend tout son sens. Créez un fil une seule fois et appelez `await thread.run(question, context=shop)` à chaque tour. `thread.run_streamed` accepte les mêmes options. Chaque fil exécute ses tours en série et n’ajoute que les paires question-réponse terminées. Si l’utilisateur rectifie une demande en cours de tour, la question enregistrée inclut, dans l’ordre, chaque correction acquittée par la file de pilotage. Les corrections non consommées restent dans la file. Voir les [options d’exécution](api.md).

## Poursuivre une conversation

Associez le stockage une seule fois et utilisez une portée de propriétaire fiable fournie par votre application.

```python
async def reply(agent, store, owner, question, shop, thread_id=None):
    saved = agent.threads(store)
    thread = (saved.resume_thread(thread_id, scope=owner) if thread_id is not None
              else saved.start_thread(scope=owner))
    return thread.id, await thread.run(question, context=shop)
```

Utilisez une chaîne stable et non vide pour le propriétaire. N’acceptez jamais une portée fournie par le client. Modifiez la portée lorsque les mêmes outils exposent des enregistrements différents. Créez un fil si l’ensemble d’outils change. Définissez une politique de conservation des réponses enregistrées. Si vous gérez déjà l’historique, `agent.run(question, prior=pairs)` accepte les paires question-réponse dans l’ordre.

## Reprendre une action

Pour un fil enregistré, affichez l’aperçu en attente du [journal](confirmation.md) et liez la décision de l’utilisateur à la valeur `interrupt_id` renvoyée.

```python
async def decide(thread, pending, approved, journal, shop):
    return await thread.resume(pending.interrupt_id, approved=approved,
                               journal=journal, context=shop)
```

L’approbation exige toujours que le rappel `approve` de l’hôte vérifie l’enregistrement exact et les droits actuels. Un aperçu modifié impose une nouvelle décision. En cas de perte de la réponse, utilisez `recover`. Cette méthode ne peut pas approuver une modification en attente.

## Reprendre après un redémarrage

[Exécutez l’exemple SQLite](../../examples/python/thread.py) avec `python -I examples/python/thread.py`. Après une perte de connexion, il rouvre la base et répond à une question de suivi à partir du tour terminé.

Pour les conversations persistantes, utilisez `agent.threads(store)`. L’hôte fournit un gestionnaire de contexte asynchrone `store(scope, thread_id)` qui maintient un verrou exclusif pendant le tour. Il fournit un objet avec les méthodes asynchrones `load()` et `save(snapshot)`. Le chargement renvoie le dictionnaire enregistré ou `None` pour une nouvelle conversation. Chaque sauvegarde doit être validée indépendamment, même si le reste du tour est interrompu. Utilisez une portée de propriétaire fiable et un journal des opérations distinct de ce stockage.

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

Commencez par `agent.start_thread(scope=owner)`. Conservez l’identifiant du fil et passez un `run_id` unique généré par le serveur à `thread.run` avant de commencer. La reprise relance une lecture à partir de sa question enregistrée et de l’historique terminé. Fournissez à nouveau les droits actuels et le budget initial. Un budget persistant exige un `budget.scope` stable et non vide. La reprise et l’abandon exigent la même portée de compte. Conservez le solde dans un stockage fiable. Si le budget suspend l’approbation, la décision reste en attente. Le fil enregistre une correction avant de l’acquitter dans la file. Répéter l’inférence peut entraîner des frais. Pour les actions, utilisez un agent versionné et repassez les valeurs `operation` et `journal` d’origine aux deux appels. La reprise après prise en charge passe par un rapprochement. Ne créez jamais une nouvelle opération pour contourner un résultat incertain. Utilisez [écarter](confirmation.md#cancel-before-dispatch) pour arrêter une demande en attente. Les tours avec point de contrôle refusent `output`. Utilisez un fil local pour les tours typés.
