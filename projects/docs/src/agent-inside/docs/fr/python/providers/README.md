---
title: "Choisir une connexion"
sourceRevision: 6e371b72852323fad231f2ff12265f79737136a76af6401cf9fd7b505db4bb49
---

Conservez les [mêmes outils](../tools.md) lorsque vous changez de modèle. Utilisez l’adaptateur Chat Completions pour un point de terminaison compatible ou implémentez `generate` et `review` pour votre propre transport.

## Connecter un modèle Chat Completions

[Installez le `chat` supplémentaire](../README.md) et définissez `OPENROUTER_API_KEY` et `OPENROUTER_MODEL` sur le serveur. Passez la connexion à `Agent(model=model, tools=[tables])` comme dans la [recherche de table](../README.md). Les requêtes en direct peuvent être facturées.

```python
import os
from agent_inside.providers import openai_compatible

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
```

Le modèle doit prendre en charge les appels de fonction, la sélection forcée des fonctions et `parallel_tool_calls=False`. Chaque examen utilise une requête séparée avec la rubrique d'exécution. Définissez `reviewer="another-model-id"` pour examiner avec un modèle différent sur le même paramètre. Utilisez une racine HTTPS API de confiance incluant la version. L'adaptateur ajoute `/chat/completions`.

Voir [champs de résultats et utilisation](../api.md#result) pour les chiffres et les coûts.

## Progression et vérification indépendante

Pour les paramètres séparés, passez deux fournisseurs à `Agent(model=primary, reviewer=judge)`. Envoyez seulement la conversation et les preuves à un examinateur autorisé. Pour réutiliser les connexions HTTP, passez `client=` avec une application `httpx.AsyncClient` à `openai_compatible`. Fermez ce client dans l'application après avoir terminé tous les essais. Sans client, l'adaptateur crée et ferme un par demande.

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    agent = Agent(model=model, reviewer=reviewer)
    async for event in agent.stream(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

Seul l'événement de flux final contient le résultat réglé. Les événements antérieurs exposent les métadonnées de progrès. Utilisez `contextlib.aclosing` si vous pouvez quitter l'itération plus tôt. L'annulation des tâches Python soulève toujours `CancelledError`. Passez à nouveau un `run_id` opaque de confiance en corrélant un parcours récupéré. Gardez l'identité de l'opération séparée. Vérifiez `status` pour `interrupted` lorsque la confirmation est nécessaire ou `error` pour les défaillances du fournisseur. Le `finish_reason` détaillé reste disponible. Consultez `error_code` et `retry_after_ms` pour plus de détails.

## Implémenter le fournisseur

Les deux méthodes peuvent être synchrones ou asynchrones. Votre adaptateur appelle le modèle et convertit sa réponse en valeurs Python.

- `generate(question, *, tools, history, tier, system)` reçoit les outils proposés indexés par nom. Associez `tier` à votre modèle et transmettez-lui les instructions, la conversation et les outils. Retournez une proposition telle que `{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` ou `{"text": "12 red bottles"}`. Le moteur exécute les appels acceptés et fournit leurs résultats dans `history` lors de la génération suivante.
- `review(question, proposal, *, tools, history, rubric)` reçoit **un seul** appel (`{"name": "stock", "args": {"sku": "red"}}`) ou une réponse (`{"text": "..."}`). Vérifiez-le en regard de la question, de la grille d’évaluation et des éléments disponibles. Le dictionnaire `tools` contient uniquement les outils actuellement proposés. Les lectures annotées incluent `outputSchema`. Renvoyez `"accept"` ou un verdict de correction tel que `"retry"`. Réservez `"arguments"` pour les appels. L’[exemple SQLite](../examples.md) accepte toujours ses propositions fixes. Un adaptateur en direct a besoin d'un examen indépendant.

Pour une limite de tokens, enveloppez chaque génération et examinez dans `Metered(value, tokens)` de `agent_inside`. Sans nombre complet, le nombre total de tokens est inconnu. Voir le [référence contraignante](../../../runtime/README.md#use-the-installed-python-wheel) pour les types d'entrées, les verdicts, les prix, les défaillances du fournisseur et les tours précédents.
