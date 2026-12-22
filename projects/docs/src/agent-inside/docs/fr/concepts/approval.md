---
title: "Approbation"
sourceRevision: a980ec220868759077abe25bad235756a77eb5d0a93f4d61d18aff47ee525e48
---

Un client demande de passer de deux à quatre personnes. Affichez le nouveau nombre de convives, le prix total, la date d’expiration et les avertissements éventuels. Laissez le client accepter ou refuser l’offre affichée.

L’identifiant du fil désigne la conversation. Celui de l’action désigne cette offre précise. Liez la décision à l’identifiant affiché à l’écran. Ne chargez jamais un identifiant plus récent au moment du clic.

## Garanties à apporter par l’hôte

- Utilisez un contexte authentifié à jour à chaque appel. Limitez le stockage et le service au client et à la ressource autorisés. Un identifiant et une liste d’outils concordante ne suffisent pas à établir l’identité.
- Une action exige un verrou exclusif sur le fil, un stockage persistant et une version de contrat. Changez cette version si le sens d’une opération enregistrée change. Chaque sauvegarde doit valider sa transaction avant de rendre la main, même si une étape ultérieure échoue. Les exemples SQLite séparent le verrou de la transaction de données.
- Affichez l’interruption complète, avertissements et expiration compris. Le moteur fixe un délai de 15 minutes. À l’approbation, il recalcule l’aperçu puis compare la révision, le résumé, les modifications et les avertissements. Tout changement de conditions exige une nouvelle interruption. Un refus clôt l’offre sans exécuter l’action.
- Le service métier doit vérifier les droits actuels et la révision attendue et garantir l’unicité de l’identifiant d’action dans une seule opération atomique. La réussite du rappel doit signifier que la modification est validée. Ne renvoyez `{status: "version_conflict"}` que si le service a exclu tout effet. Toute autre défaillance ambiguë doit lever une exception. Les résultats réussis sont validés selon le schéma de sortie de l’action.

## Si le prix change

Si le prix augmente avant confirmation, la décision précédente ne peut pas autoriser le nouveau montant. Affichez les nouvelles conditions et attendez une nouvelle décision. Le modèle ne peut pas approuver l’offre.

Même si l’écran change, gardez le service limité au client et à la réservation d’origine. En cas de perte de la réponse, [récupérez l’opération initiale](recovery.md) avant de proposer une autre modification.

[Guide de développement](../README.md)
