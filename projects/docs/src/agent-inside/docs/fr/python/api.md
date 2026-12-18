---
title: "API de l’agent Python"
sourceRevision: cdf7d02809a5397b2a84f29dd19529a1e6d6d0cb5cfb80ef0df93f2035b748ba
---

Vous trouverez un exemple exécutable dans la section [Rechercher une table](README.md#ask-about-a-table).

## Agent

```python
from agent_inside import Agent

agent = Agent(model, reviewer=None, tools=(), actions=(), proposals=(),
              approve=None, contract_version=None, enabled=None, storage=None)
```

Seul `model` peut être positionnel. Passez un [Modèle Chat Completions](providers/README.md) ou un [fournisseur personnalisé](providers/README.md#implement-the-provider). Le modèle examine les propositions par défaut. Passez `reviewer` pour utiliser un fournisseur séparé. `Agent(None)` peut reprendre une revue sans inférence et élève `TypeError` si une génération est nécessaire.

- `tools` enregistre [fonctions de lecture](tools.md). Reliez chacun à l'appelant des services autorisés.
- `enabled(name, context)` peut être synchrone ou asynchrone. Renvoyez la valeur littérale `True` pour exposer l’outil et autoriser son exécution. Vérifiez l’accès à l’enregistrement visé dans le gestionnaire.
- `actions` enregistre les écritures et `proposals` les [brouillons](tools.md#draft-a-change). Les noms doivent être uniques dans l’ensemble des collections.
- `storage` permet de conserver des [fils persistants](conversations.md#recover-after-a-restart) verrouillés par l’hôte.
- `approve(name, args)` doit retourner `True` pour un écriture non-versionnée à exécuter.
- Avec `contract_version` réglé sur une chaîne non vide, chaque action prend un `expected_version` uniquement par mot-clé. Utilisez [`approve(pending)` et un journal](confirmation.md) pour vérifier l'aperçu exact.

## authorized_tools

`authorized_tools(requirements, *, current, scopes)` sélectionne les fonctions d'un mappage de callables vers des listes d'autorisations non vides. L'appelant doit avoir toutes les permissions requises dans les champs d'adhésion et de reconnaissance actuels. Utilisez le résultat pour `Agent(..., tools=...)` ou [Serveur MCP](mcp.md).

## Agent.run

```python
result = await agent.run(question, context=None, output=None, max_steps=5, routing=None, max_tokens=None,
                         journal=None, prior=(), max_parallel_reads=None,
                         steering=None, operation=None, budget=None,
                         on_event=None, run_id=None)
```

Passez une question en texte. Tous les autres arguments sont par mot-clé seulement.

| Option | Objet |
| --- | --- |
| `context` | Services fournis par l’hôte pour cette exécution. Un outil, un aperçu ou un rappel d’approbation reçoit cette valeur via le paramètre nommé obligatoire en tant que mot-clé `context`. |
| `output` | [Type du résultat public](tools.md#validate-a-read-result) pour la réponse finale du modèle. |
| `prior` | Fournissez des paires de `(question, answer)` plus tôt dans cette conversation. |
| `max_steps`, `max_tokens`, `max_parallel_reads` | Limiter les étapes, l'utilisation du jeton et les lectures simultanées. La comptabilité du jeton exige des fournisseurs de compteurs. |
| `routing`, `steering` | Configurez la sélection du modèle ou les corrections de fourniture pendant un essai. Voir le [Protocole contraignant](../../runtime/README.md#use-the-installed-python-wheel). |
| `operation`, `journal` | Réutiliser la même opération ID et journal à [récupérer une réponse perdue](../../runtime/README.md#recover-a-lost-write-response). |
| `budget` | Réserve et règlement des charges contre un [compte d'application](../../runtime/README.md#reserve-and-settle-a-private-test-account). |
| `on_event`, `run_id` | Observez le progrès et les événements de corrélation. Un ID d'exécution identifie une invocation. Utilisez `operation` pour la récupération d'écriture. |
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

## Agent.stream

Itérer avec `async for event in agent.stream(question, **options)`. Utilisez les mêmes options que `run` sauf `on_event`. Seul `run.completed` porte le `event["result"]` final. La fermeture de l'itérateur annule le travail inachevé. Voir [exemple de progrès](providers/README.md#progress-and-independent-review).

## Agent.handle

Après installation de Starlette, renvoyez `await agent.handle(request, context=shop)` depuis une route POST authentifiée. Envoyez un objet JSON contenant uniquement une chaîne `message`. L’adaptateur rejette les corps de plus de 1 Mio et les champs supplémentaires. Choisissez SSE avec `Accept: text/event-stream`. Seul le dernier événement contient la réponse.

Pour obtenir un résultat typé, fournissez `output` et une fonction synchrone `serialize` qui sélectionne un dictionnaire public. L’[exemple de stock](../../examples/python/screen.py) montre la même fiche dans les deux formats. Pour afficher un brouillon, ne passez `serialize_proposal=lambda draft: draft["args"]` que si tous les arguments sont publics. Sinon, sélectionnez les champs individuellement. Par défaut, aucune valeur du brouillon ne quitte le serveur. L’hôte gère l’authentification, les limites de débit et l’analyse des requêtes propres à l’application. Pour un corps personnalisé, utilisez directement `run` ou `stream`.

## Résultat

Vérifiez `result.status` avant d'afficher `result.text`. Une confirmation en attente a l'état `interrupted` et `finish_reason` de `confirmation_required`. Pour les défaillances, inspectez `finish_reason`, `error_code` et `retry_after_ms`. Utilisez `run_id` pour corréler le résultat avec les événements de progression.

Lisez `input_tokens`, `output_tokens`, `total_tokens` et `cost` dans `result.usage`. Chaque entrée de `result.usage.calls` indique l’étape, les tokens et, si le coût est connu, le montant en USD sous forme de chaîne décimale. `result.trace` contient les événements du moteur dans l’ordre. Gardez ces données côté serveur. Une valeur absente (`None`) indique un montant inconnu.
