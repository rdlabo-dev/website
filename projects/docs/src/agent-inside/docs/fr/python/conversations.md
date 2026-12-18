---
title: "Conversations"
sourceRevision: 575c8b660a941c9b3bdd66b1e56996a6e268e1dd8673978c69f3239afe46ac60
---

La question « Et pour six ? » prend son sens après [la première recherche de disponibilités](README.md). Créez un fil une seule fois et appelez `await thread.run(question, context=shop)` à chaque tour. `thread.stream` accepte les mêmes options. Chaque fil exécute ses tours en série et n’ajoute que les paires question-réponse terminées. Si la demande est corrigée en cours de tour, la question enregistrée contient chaque correction confirmée par la file de pilotage, dans l’ordre. Les corrections non consommées restent dans la file. Voir les [options d’exécution](api.md).

## Poursuivre une conversation

Enregistrez un instantané dans un stockage de confiance. Retrouvez-le à partir du locataire et de l’utilisateur authentifiés. Chargez séparément les services actuels de l’appelant à chaque requête.

```python
async def reply(agent, question, shop, owner, saved=None):
    thread = (agent.resume_thread(saved, scope=owner) if saved is not None
              else agent.start_thread(scope=owner))
    result = await thread.run(question, context=shop)
    return result, thread.snapshot()
```

Utilisez une chaîne stable et non vide pour identifier le propriétaire. Un autre périmètre ne peut pas restaurer cet instantané. N’acceptez jamais d’instantané ni de périmètre du client. L’instantané contient l’identifiant du fil, le périmètre et la transcription, sans service ni pouvoir d’approbation. Si plusieurs processus gèrent la même conversation, verrouillez le stockage durant le chargement, l’exécution et la sauvegarde. Définissez une politique de conservation des réponses. Si vous gérez déjà l’historique, `agent.run(question, prior=pairs)` accepte des paires question-réponse ordonnées.

## Reprendre une action

L’historique donne du contexte au modèle. Une approbation en attente ou une écriture incertaine exige aussi [l’identifiant et le journal de l’opération initiale](confirmation.md).

## Reprendre après un redémarrage

[Exécutez l’exemple SQLite](../../examples/python/thread.py) avec `python -I examples/python/thread.py`. Après une perte de connexion, il rouvre la base et répond à une question de suivi à partir du tour terminé.

Pour conserver les conversations, passez `storage=store` à `Agent`. L’hôte fournit un gestionnaire de contexte asynchrone `store(scope, thread_id)` qui maintient un verrou exclusif pendant le tour. Il fournit un objet doté des méthodes asynchrones `load()` et `save(snapshot)`. Le chargement renvoie le dictionnaire enregistré ou `None` pour une nouvelle conversation. Chaque sauvegarde doit être validée indépendamment, même si la suite du tour est interrompue. Utilisez un périmètre de propriétaire fiable et un journal d’opérations distinct de ce stockage.

```python
async def resume(agent, owner, thread_id, run_id, shop):
    thread = agent.resume_thread(thread_id, scope=owner)
    return await thread.recover(run_id, context=shop)
```

Commencez par `agent.start_thread(scope=owner)`. Conservez l’identifiant du fil et passez à `thread.run` un `run_id` unique généré par le serveur avant de commencer. La reprise relance une lecture avec la question enregistrée et l’historique terminé. Fournissez à nouveau les droits actuels et le budget initial. Un budget persistant exige un `budget.scope` stable et non vide. La reprise et l’abandon exigent le même périmètre de compte. Conservez le solde dans un stockage fiable. Si le budget interrompt une approbation, la décision en attente reste disponible. Le fil enregistre chaque correction avant d’en accuser réception auprès de la file. Répéter une inférence peut entraîner des frais. Pour les actions, utilisez un agent versionné et transmettez les mêmes `operation` et `journal` aux deux appels. La reprise d’une opération déjà prise en charge passe par un rapprochement. Ne créez jamais une nouvelle opération pour contourner un résultat incertain. Utilisez [discard](confirmation.md#cancel-before-dispatch) pour arrêter une requête en attente. Les tours avec point de reprise refusent `output`. Pour les tours typés, gérez le fil par instantanés.
