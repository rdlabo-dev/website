---
title: "Contexte"
sourceRevision: c861c96a708713b4e154806899913e1a3a99c2ae896c23c3a53bd925f33d35c1
---

Un client consulte l’établissement West et demande « Combien de places ? ». Le modèle a besoin du nom de l’établissement. Votre outil a besoin des droits du client authentifié.

| Champ | Valeur à fournir | Visible par le modèle et l’évaluateur ? |
| --- | --- | --- |
| `context` | Services et droits de l’appelant actuel | Non, sauf si l’outil les renvoie |
| `ephemeral` | Informations publiques du tour, comme l’établissement sélectionné | Oui |
| `instructions` | Règles fiables comme « Indiquer les prix en JPY » | Oui |
| `prior` | Paires question-réponse précédentes pour `agent.run` | Oui |

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## Historique des conversations

Pour l’historique géré par l’application, utilisez `prior`, par exemple `[["Dinner?", "How many guests?"]]`. Les fils et [HTTP](http.md) gèrent leur propre historique. Définissez `context`, `instructions` et `ephemeral` côté serveur lors de l’appel à `handle`.

Ces champs ne sont pas enregistrés dans l’historique de la conversation. Les réponses et les appels proposés peuvent reprendre des informations que le modèle a vues.

## Limites

Les données d’écran et la conversation antérieure ne doivent pas dépasser 16 Kio au total. Les consignes sérialisées, instructions comprises, sont limitées à 64 Kio. La requête complète au modèle, définitions des outils comprises, doit également tenir dans 64 Kio avant ajout des pièces jointes.
