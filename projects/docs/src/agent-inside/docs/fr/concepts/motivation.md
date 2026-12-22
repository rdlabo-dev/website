---
title: "Pourquoi Agent Inside ?"
sourceRevision: 749756a5fd851be71e2fe8bcd7c3be500f60177d1b9d4b184d0f1d92c5ac6780
---

En mars 2024, j’ai commencé à utiliser un grand modèle de langage pour lire les étiquettes de vin dans winecode, une application que je développe et que j’exploite. J’envoyais une photo et je recevais les informations en retour. Quelques ajustements du prompt ont suffi.

Puis j’ai ajouté le chat.

Il était difficile d’amener le modèle à utiliser le bon outil. Parfois, il n’en utilisait aucun.

Mon API REST avait déjà une couche de services. Pourquoi devais-je réimplémenter les mêmes opérations sous forme d’outils pour le chat ? Fallait-il aussi que je construise mon propre harnais pour vérifier les appels du modèle ?

En voyant les gens adopter des assistants comme Muse, je me suis dit qu’ils voudraient sans doute utiliser mes applications depuis leur assistant habituel. J’ai commencé à penser que chacune de mes applications métier aurait aussi besoin d’un serveur MCP.

Allais-je devoir tout reconstruire pour chaque application ?

C’est pour cela que j’ai créé Agent Inside. Dans chaque application, je peux [définir un outil une seule fois](tools.md) et l’appeler directement, depuis le chat ou via MCP. D’une application à l’autre, je peux réutiliser le [mécanisme qui vérifie les appels proposés au regard de la demande de l’utilisateur](agent-loop.md).
