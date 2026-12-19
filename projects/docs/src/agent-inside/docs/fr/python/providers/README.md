---
title: "Choisir une connexion"
sourceRevision: 193f856a665f2368d66f614e8f72348116dc377df8d9a03315f42b7d3e446b7b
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

Avec des points de terminaison distincts, associez la génération et l’évaluation à leurs fournisseurs respectifs. N’envoyez la conversation et les preuves qu’à un évaluateur autorisé. Pour réutiliser les connexions HTTP, passez `client=` avec un `httpx.AsyncClient` appartenant à l’application à `openai_compatible`. Fermez ce client dans l’application après toutes les exécutions. Sinon, l’adaptateur crée et ferme un client par requête.

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    class Provider:
        generate = model.generate
        review = reviewer.review

    agent = Agent(Provider())
    async for event in agent.run_streamed(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

Seul l'événement de flux final contient le résultat réglé. Les événements antérieurs exposent les métadonnées de progrès. Utilisez `contextlib.aclosing` si vous pouvez quitter l'itération plus tôt. L'annulation des tâches Python soulève toujours `CancelledError`. Passez à nouveau un `run_id` opaque de confiance en corrélant un parcours récupéré. Gardez l'identité de l'opération séparée. Vérifiez `status` pour `interrupted` lorsque la confirmation est nécessaire ou `error` pour les défaillances du fournisseur. Le `finish_reason` détaillé reste disponible. Consultez `error_code` et `retry_after_ms` pour plus de détails.

## Implémenter le fournisseur

Les deux méthodes peuvent être synchrones ou asynchrones. L’adaptateur appelle le modèle et convertit sa réponse en valeurs Python. Les instructions de l’hôte propres au tour figurent dans `system` et `rubric["instructions"]`. Gardez-les distinctes des messages utilisateur.

- `generate(question, *, tools, history, tier, system)` reçoit les outils proposés indexés par nom. Déclarez un paramètre `max_parallel_reads` facultatif passé uniquement par mot-clé pour recevoir la limite du moteur. L’adaptateur intégré Chat Completions demande des appels en série si la limite vaut un. Associez `tier` à votre modèle et transmettez-lui les consignes, la conversation et les outils. Renvoyez une proposition comme `{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` ou `{"text": "12 red bottles"}`. Le moteur exécute les appels acceptés et transmet leurs résultats dans `history` à la génération suivante.
- `review(question, proposal, *, tools, history, rubric)` reçoit **un seul** appel (`{"name": "stock", "args": {"sku": "red"}}`) ou une réponse (`{"text": "..."}`). Vérifiez la proposition au regard de la question, de la grille d’évaluation et des preuves. Le dictionnaire `tools` contient seulement les outils proposés à cette étape. Les lectures annotées incluent `outputSchema`. Renvoyez `"accept"` ou une décision de correction comme `"retry"`. Réservez `"arguments"` aux appels. En production, l’adaptateur exige une évaluation indépendante.

Pour sélectionner le niveau, un fournisseur peut implémenter `classify(question)`. Le moteur saute la classification à la reprise ou si le budget du tour est épuisé. Définissez les tarifs fixes par niveau sur `provider.rates`.

Pour limiter les tokens, encapsulez chaque classification, génération et évaluation dans `Metered(value, tokens)` de `agent_inside`. Sans décomptes complets, le total reste inconnu. Voir la [référence des liaisons](../../../runtime/README.md#use-the-installed-python-wheel) pour les types d’entrée, les décisions, la tarification, les erreurs du fournisseur et les tours précédents.
