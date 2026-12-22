---
title: "Contexte et historique"
sourceRevision: e9343072250d510a9fefc666e46c07acebb5e8ad34856d400ce3d2c1e6593b72
---

Un client consulte l’établissement West et demande « Combien de places ? ». Le modèle a besoin du nom de l’établissement. Votre outil a besoin des droits du client authentifié.

| Champ | Valeur à fournir | Visible par le modèle et l’évaluateur ? |
| --- | --- | --- |
| `context` | Services et droits de l’appelant actuel | Non, sauf si l’outil les renvoie |
| `ephemeral` | Informations publiques du tour, comme l’établissement sélectionné | Oui |
| `instructions` | Règles fiables comme « Indiquer les prix en JPY » | Oui |
| `prior` | Paires question-réponse précédentes pour `agent.run` | Oui |

Utilisez comme `context` le service autorisé pour l’appelant. Les exemples [TypeScript](../typescript/mcp.md#share-permissions-across-callers) et [Python](../python/mcp.md#share-permissions-across-callers) réutilisent le même contrôle des droits pour les appels directs, le chat et MCP.

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

Dans l’exemple de chat Python, placez cet appel dans `main()`, à l’intérieur du bloc `async with` après avoir créé `agent`.

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## Historique des conversations

Pour l’historique géré par l’application, utilisez `prior`, par exemple `[["Dinner?", "How many guests?"]]`. Les fils et [HTTP](http.md) gèrent leur propre historique. Définissez `context`, `instructions` et `ephemeral` côté serveur lors de l’appel à `handle`.

Ces champs ne sont pas enregistrés dans l’historique de la conversation. Les réponses et les appels proposés peuvent reprendre des informations que le modèle a vues.

Seules les questions et les réponses finales sont transmises aux tours suivants. Les résultats des outils et les curseurs ne sont pas transmis automatiquement. Le moteur supprime les paires les plus anciennes sans les résumer pour limiter l’historique à 32 paires et à 16 Kio après sérialisation. Le reçu de la dernière action fait exception. Le moteur peut supprimer la question et conserver le reçu même si l’historique sérialisé dépasse encore 16 Kio. Les demandes en attente d’approbation sont stockées séparément. Délimitez le stockage par client et par ressource même si les mêmes outils sont disponibles. Revérifiez les faits importants auprès du service. Après une lecture, le texte généré peut annoncer à tort une réussite.

## Pagination

Confiez les décomptes et les totaux à l’application. Pour parcourir les résultats, exposez un outil de lecture ordinaire qui renvoie `{ items, nextCursor }` selon son schéma de résultat public. Validez le curseur et l’accès à chaque page dans l’application. Voir les exemples [TypeScript](../../test/agent.mjs) et [Python](../../test/agent.py).

Un tour autorise cinq générations. Après quatre lectures de pages, il en reste une pour répondre si aucune correction n’a été nécessaire. La dernière génération ne propose que les modifications autorisées. Si le modèle demande encore une lecture ou une estimation, le tour s’arrête avec `max_steps` avant toute évaluation ou exécution. Une modification proposée peut encore être évaluée et présentée pour approbation humaine. L’accumulation de preuves peut déclencher `limit` plus tôt, car la commande sérialisée du moteur doit tenir dans 16 Kio avant l’ajout de la conversation antérieure.

## Limites

Les données d’écran et la conversation antérieure ne doivent pas dépasser 16 Kio au total. Les consignes sérialisées, instructions comprises, sont limitées à 64 Kio. La requête complète au modèle, définitions des outils comprises, doit également tenir dans 64 Kio avant ajout des pièces jointes.

## Suivi des appels

Encadrez `run`, `resume` et `restore` avec le traceur de l’hôte. Consignez l’opération, le motif de fin et le nombre de jetons indiqué. Utilisez `onProgress` ou `on_progress` pour les événements de génération, d’évaluation et de lecture. Ces événements ne mesurent pas la durée des écritures ni des récupérations. Excluez les données utilisateur des traces. Isolez les défaillances de l’exportateur dans l’observateur. Si la fonction de suivi lève une exception, l’opération est interrompue.
