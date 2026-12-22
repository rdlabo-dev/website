---
title: "Outils"
sourceRevision: 2406747c0710e80c8197170157147b578324d2140b2eed0099a7ecb7b2b85436
---

Une recherche de prix pour un dîner reçoit le nombre de convives et renvoie le total en yens. Définissez ce contrat une seule fois. Votre application appelle la fonction directement, un modèle de chat propose ses arguments et un client MCP peut l’appeler si vous lui accordez explicitement l’accès.

## Choisir les informations à exposer

- **Les entrées** décrivent ce que fournit l’appelant. Gardez l’identité, les droits et les clients des services privés dans le contexte de l’hôte.
- **Les sorties** décrivent le résultat public. Le modèle peut utiliser les descriptions des champs pour choisir un outil. Excluez les notes privées et validez les données qui quittent le service.
- **L’accès** dépend de l’appelant authentifié et de la ressource. Vérifiez-le à nouveau à l’exécution, même si l’outil était visible auparavant. Réservez l’accès inconditionnel aux données publiques.

## Distinguer un devis d’une modification

« Combien coûterait le repas pour quatre ? » demande une lecture. Un aperçu peut calculer le prix sans modifier la réservation. « Passez ma réservation à quatre » demande une proposition. Le client doit encore [approuver les conditions](approval.md) avant que le service effectue l’écriture.

La [boucle de l’agent](agent-loop.md) évalue les propositions dans le chat. Les lectures directes et les appels MCP n’exigent aucun modèle de chat.

[Guide de développement](../README.md)
