---
title: "Pourquoi j’ai créé Agent Inside"
sourceRevision: 9ca7d7cd72151eebe843abca10298f69096a1629f4ae1c925e0e1fc86386d4af
---

En mars 2024, j’ai commencé à utiliser un grand modèle de langage pour lire les étiquettes de vin dans winecode, une application que je développe et exploite. Envoyez une photo et vous obtenez les détails du vin. Il m’a suffi d’ajuster un peu le prompt.

Je voulais aussi que chacun puisse utiliser l’application avec ses propres mots. J’ai donc entrepris d’ajouter un chat.

C’est là que j’ai découvert qu’il fallait réexposer comme « outils » pour le modèle des fonctions que je proposais déjà via une API REST.

Et même ainsi, le modèle ne choisissait pas toujours le bon outil. Un meilleur modèle ne résoudrait pas tout. Fallait-il vraiment que je crée aussi mon propre Agent Harness ?

Entre-temps, les utilisateurs commençaient à adopter des assistants IA comme Muse et il me fallait soudain prendre en charge MCP.

Allais-je devoir tout refaire une troisième fois ?

Application, chat ou MCP, l’opération sous-jacente reste la même. Je voulais réutiliser le code et les tests dans les trois cas. Et tant qu’à créer un Agent Harness, autant pouvoir le réutiliser dans les autres applications que je développe et exploite.

C’est pourquoi j’ai créé Agent Inside.

Avec Agent Inside, vous pouvez [définir un outil une seule fois](tools.md) et l’appeler directement depuis votre application, dans un chat IA ou via MCP. Un [Agent Harness](agent-loop.md) intégré vérifie si l’opération proposée par le modèle correspond à la demande de l’utilisateur.
