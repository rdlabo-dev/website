---
title: "Exemples"
sourceRevision: fa3ca7bea217bdbcf661833407f2b09623d92d00723257b6f50c4f80e8723ebf
---

Les exemples de stock et de reprise fonctionnent avec l’[installation de base](README.md). Pour combiner le chat et MCP, installez le [complément MCP](mcp.md). Pour l’écran de stock, exécutez `python -m pip install starlette httpx2`. Ces exemples utilisent des réponses prédéfinies et ne nécessitent aucune clé API.

| Exemple | Commande à la racine du dépôt | Résultat attendu |
| --- | --- | --- |
| [Chat et MCP](../../examples/python/shared.py) | `python -I examples/python/shared.py` | Consultez les horaires publics, récupérez un prompt et vérifiez que le chat et MCP proposent tous deux 19 h ou 20 h. |
| [Fil persistant](../../examples/python/thread.py) | `python -I examples/python/thread.py` | La base SQLite se rouvre après une panne de connexion. Au tour suivant, le fil conserve le nombre de places (quatre). |
| [Stock](../../examples/python/inventory.py) | `python -I examples/python/inventory.py` | Deux lectures indiquent 12 bouteilles de rouge et 4 de blanc. |
| [Écran de stock](../../examples/python/screen.py) | `python -I examples/python/screen.py` | JSON et SSE renvoient la même fiche pour une boutique authentifiée. Nécessite Starlette et httpx2. |
| [Reprise](../../examples/python/recovery.py) | `python -I examples/python/recovery.py` | La réponse perdue est récupérée au redémarrage. SQLite contient une seule réservation. |

## Examiner une recherche

Changez le stock rouge dans le montage d'inventaire et recourez à l'exemple. La fonction typée interroge la base de données pour le compte. Le fournisseur scripté choisit les UGS et formate le résultat.

## Examiner une reprise

La réservation s'engage avant que le gestionnaire ne soulève une erreur. Après redémarrage, le journal rejette une requête différente avec le même ID. Pour la requête originale, il lit le reçu et imprime `Reserved red.` sans appeler un modèle.

L'exemple approuve toujours sa requête scriptée. Pour une vraie décision utilisateur, [lier l'approbation à un aperçu](confirmation.md).
