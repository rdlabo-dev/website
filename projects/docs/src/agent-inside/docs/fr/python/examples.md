---
title: "Exemples"
sourceRevision: e510b765ef63f6031774d54c77718ceb2ca3310ca6456b387dd2df3383a5bd62
---

Ouvrez le [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) et choisissez **Python** avec **Modèle simulé**. Aucune clé API n’est nécessaire.

**Restaurant** vérifie automatiquement les disponibilités pour quatre personnes. Sélectionnez **5 personnes** et comparez les deux appels dans **Inspector → Modèle**. L’argument `guests` passe de 4 à 5. Seul le créneau de 20 h reste disponible.

## Comparer deux lectures

Dans **Shared**, comparez **Stock de rouge** (12 bouteilles) et **Manque de rouge** (il en manque 8 pour atteindre 20). Les deux lectures utilisent la même autorisation simulée du personnel. Passez de **Chat** à **MCP** pour comparer les mêmes outils et leurs entrées et sorties publiques. Sélectionnez **Configuration du serveur** pour voir comment le serveur reçoit ces outils. Python affiche un aperçu des définitions de lecture sans envoyer de requête MCP. Revenez à **Chat** avant de poursuivre.

## Examiner une correction

Choisissez **Walkthrough**. La première question porte sur les bouteilles rouges. **Évaluateur** montre la proposition rejetée pour les bouteilles bleues, puis la correction en faveur des rouges. **Événements** indique que l’outil de stock ne s’est exécuté qu’une seule fois. Sélectionnez **Réserver** pour voir la requête s’arrêter avant l’enregistrement de toute modification.

## Examiner une recherche

Dans **Inventory**, comparez **Rouge** (12), **Bleu** (8) et **Rosé** (0). La fonction Python lit un ensemble de quantités fixes. Dans votre application, la même fonction typée peut interroger votre base de données de stock.

## Examiner une reprise

Après avoir [installé le SDK](README.md), exécutez `python -I examples/python/recovery.py` à la racine du dépôt. L’[exemple SQLite](../../examples/python/recovery.py) simule la perte d’une réponse après la validation d’une réservation. Après le redémarrage, recherchez l’identifiant de l’opération d’origine dans le journal. Rejetez toute requête différente portant le même identifiant. Pour la requête d’origine, renvoyez le reçu enregistré sans appeler le modèle ni réserver à nouveau.

Consultez [Confirmation et reprise](confirmation.md) pour comprendre le processus d’approbation et l’utilisation du journal.

## Exécuter en local

Une fois le SDK installé, exécutez ces commandes à la racine du dépôt.

- [Partagez une fonction entre le chat et un client MCP](../../examples/python/shared.py) avec `python -I examples/python/shared.py` après avoir installé le [complément MCP](mcp.md).
- [Rouvrez un fil persistant](../../examples/python/thread.py) avec `python -I examples/python/thread.py`.
- [Comparez JSON et SSE](../../examples/python/screen.py) avec `python -I examples/python/screen.py` après avoir exécuté `python -m pip install starlette httpx2`.
