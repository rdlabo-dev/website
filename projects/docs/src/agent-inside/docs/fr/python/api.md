---
title: "API de l’agent Python"
sourceRevision: 0080293febec8005b16fd6ddc8f55d19016a97f1b9d6c958a3fd89857f33f663
---

Commencez par la [recherche de table](README.md#ask-about-a-table) pour un exemple exécutable. Consultez l’[index généré de l’API](reference.md) pour tous les imports publics.

## Agent

```python
from agent_inside import Agent

agent = Agent(model, tools=(),
              approve=None, contract_version=None)
```

Seul `model` peut être positionnel. Passez un [modèle Chat Completions](providers/README.md) ou un [fournisseur personnalisé](providers/README.md#implement-the-provider). La méthode `review` du fournisseur vérifie les propositions. `Agent(None)` peut reprendre un journal sans inférence et lève `TypeError` si une génération est nécessaire.

- `tools` enregistre ensemble les [fonctions de lecture](tools.md), les écritures et les brouillons. Associez chaque outil aux services autorisés pour l’appelant.
- Définissez `enabled` sur `@tool`. Le prédicat reçoit le contexte privé et peut être synchrone ou asynchrone. Renvoyez la valeur littérale `True` pour exposer l’outil et autoriser son exécution. Vérifiez l’accès à l’enregistrement visé dans le gestionnaire.
- Les fonctions ordinaires sont des lectures. Marquez les écritures avec `@tool(kind=ToolKind.ACTION)` et les [brouillons](tools.md#draft-a-change) avec `@tool(kind=ToolKind.PROPOSAL)`. Chaque nom doit être unique.
- `agent.threads(store)` renvoie un nouvel agent pour les [fils persistants](conversations.md#recover-after-a-restart) avec verrouillage par l’hôte.
- Pour exécuter une écriture non versionnée, `approve(name, args)` doit renvoyer `True`.
- Si `contract_version` est une chaîne non vide, chaque action accepte `expected_version` uniquement par mot-clé. Vérifiez l’aperçu exact avec [`approve(pending)` et un journal](confirmation.md).

## Agent.run

```python
result = await agent.run(question, context=None, instructions=None, output=None,
                         max_steps=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

Passez une question en texte. Tous les autres arguments sont par mot-clé seulement.

| Option | Rôle |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `context` | Services fournis par l’hôte pour cette exécution. Un outil, un aperçu ou un rappel d’approbation reçoit cette valeur via le paramètre `context` passé uniquement par mot-clé. |
| `instructions` | Consignes fiables de génération et d’évaluation pour ce tour uniquement. Conservez les services privés dans `context`. |
| `output` | Un [type de résultat public](tools.md#validate-a-read-result) pour la réponse finale du modèle. |
| `prior` | Fournissez les paires `(question, answer)` précédentes de cette conversation. |
| `max_steps`, `max_tokens`, `max_parallel_reads` | Limitez les étapes, les tokens et les lectures simultanées. Le décompte des tokens exige des fournisseurs qui en mesurent l’utilisation. |
| `steering` | Envoyez des corrections en cours d’exécution. Voir le [protocole de liaison](../../runtime/README.md#use-the-installed-python-wheel). |
| `operation`, `journal` | Réutilisez le même identifiant d’opération et le même journal pour [récupérer une réponse perdue](../../runtime/README.md#recover-a-lost-write-response). |
| `budget` | Réservez et réglez les frais sur un [compte de l’application](../../runtime/README.md#reserve-and-settle-a-private-test-account). |
| `on_event`, `run_id` | Suivez la progression et associez les événements. L’identifiant d’exécution désigne un appel. Utilisez `operation` pour reprendre une écriture. |

Par défaut, un tour permet cinq tentatives de génération, brouillons, corrections et nouvelles tentatives de transport compris. Définissez `max_steps=0` pour éviter les appels au modèle. Une approbation enregistrée peut toujours reprendre. Le maximum est `2**32 - 1`.

## Lectures parallèles

Une étape du modèle permet par défaut une seule lecture. Si vous comptiez sur l’ancienne valeur de deux lectures, passez `max_parallel_reads=2` à `agent.run()`. Choisissez un entier positif inférieur ou égal à `2**53 - 1` que vos services peuvent prendre en charge. Seules les lectures indépendantes peuvent s’exécuter ensemble. Le moteur vérifie tout le lot avant l’envoi. Un lot trop grand consomme une étape sans rien exécuter.

## Réponses structurées

```python
from typing import TypedDict

class StockCard(TypedDict):
    sku: str
    available: int

async def inventory_card(agent, shop):
    result = await agent.run("How many red bottles?", context=shop, output=StockCard)
    return result.output
```

Le modèle reçoit des consignes au format JSON. Si le JSON est invalide ou ne respecte pas le schéma, le moteur utilise le solde des étapes et des tokens pour demander une correction avant vérification. En cas d’épuisement, consultez `finish_reason`. La réponse invalide n’entre jamais dans l’historique. Si vous interceptiez `ValueError` pour réessayer une réponse mal formée, supprimez cette boucle. Pour une réponse valide, `text` contient le JSON et `output` sa valeur analysée. Une interruption pour approbation et un reçu d’écriture de l’application n’ont pas de réponse structurée du modèle. Vérifiez le motif de fin. La validation de la structure ne suffit pas à établir un fait métier.

Utilisez [un fil](conversations.md) pour réutiliser les réponses terminées dans les tours suivants.

## Agent.run_streamed

Parcourez les événements avec `async for event in agent.run_streamed(question, **options)`. Utilisez les mêmes options que pour `run` sauf `on_event`. Seul `run.completed` contient le résultat final `event["result"]`. Fermer l’itérateur annule les travaux inachevés. Voir l’[exemple de suivi](providers/README.md#progress-and-independent-review).

## Agent.handle

Après installation de Starlette, renvoyez `await agent.handle(request, context=shop)` depuis une route POST authentifiée. Envoyez un objet JSON contenant uniquement une chaîne `message`. L’adaptateur rejette les corps de plus de 1 Mio et les champs supplémentaires. Choisissez SSE avec `Accept: text/event-stream`. Seul le dernier événement contient la réponse.

Pour un résultat typé, fournissez `output` et une fonction synchrone `serialize` qui sélectionne un dictionnaire public. L’[exemple de stock](../../examples/python/screen.py) présente la même fiche de stock dans les deux formats. Pour afficher un brouillon, ne passez `serialize_proposal=lambda draft: draft["args"]` que si tous les arguments sont publics. Sinon, sélectionnez chaque champ. Par défaut, aucune valeur du brouillon ne quitte le serveur. L’hôte gère l’authentification, les limites de débit et l’analyse des requêtes propres à l’application. Pour un corps personnalisé, utilisez directement `run` ou `run_streamed`.

## Résultat

Vérifiez `result.status` avant d'afficher `result.text`. Une confirmation en attente a l'état `interrupted` et `finish_reason` de `confirmation_required`. Pour les défaillances, inspectez `finish_reason`, `error_code` et `retry_after_ms`. Utilisez `run_id` pour corréler le résultat avec les événements de progression.

Lisez `input_tokens`, `output_tokens`, `total_tokens` et `cost` dans `result.usage`. Chaque entrée de `result.usage.calls` indique l’étape, les tokens et, si le coût est connu, le montant en USD sous forme de chaîne décimale. `result.trace` contient les événements du moteur dans l’ordre. Gardez ces données côté serveur. Une valeur absente (`None`) indique un montant inconnu.
