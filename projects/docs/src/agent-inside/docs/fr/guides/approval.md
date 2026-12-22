---
title: "Approbation"
sourceRevision: 2469deb5969fb71c2ce235a9bd4d4dd7778d8b56a582d64f737ec777b62d43b6
---

Un client ayant réservé pour deux demande combien coûterait un dîner pour quatre. L’[exemple de réservation](../../test/booking.ts) utilise la même fonction de tarification pour un devis et pour une modification.

| Déroulement | Ce que voit le client | Nombre de convives enregistré |
| --- | --- | --- |
| « Combien pour quatre ? » | Une estimation de 20 000 ¥ | 2 |
| « Passez ma réservation à quatre. » | Une offre à examiner | 2 |
| Le client confirme et le service valide la transaction | Un reçu de modification | 4 |

## Ce que l’utilisateur approuve

Affichez l’aperçu complet avec la cible, les modifications, les avertissements et l’expiration. Le moteur laisse au client 15 minutes pour se décider. Un refus clôt l’offre sans exécuter l’action.

L’identifiant du fil désigne la conversation. L’identifiant d’action désigne **l’offre affichée à l’écran**. Envoyez cet identifiant avec la décision. Rechercher la dernière offre au moment du clic risquerait d’appliquer la décision à d’autres conditions.

## Demande assortie d’une condition

Pour « Annulez seulement si je suis intégralement remboursé », vérifiez le remboursement actuel dans l’aperçu. Si son montant est inconnu ou partiel, arrêtez-vous même si l’évaluateur accepte la demande. Répétez la vérification dans la transaction d’écriture au cas où les conditions auraient changé depuis le dernier aperçu.

## Si le prix change

Supposons que le prix augmente pendant que l’écran de confirmation est ouvert. L’approbation recalcule l’aperçu et compare la révision, le résumé, les modifications et les avertissements. Si les conditions diffèrent, présentez la nouvelle offre et attendez une nouvelle décision.

## Garanties à apporter par l’hôte

- **Accès.** Reconstruisez le contexte authentifié à chaque appel. Limitez le service et le stockage au propriétaire et à la réservation d’origine, même si l’écran change.
- **Stockage.** Fournissez un verrou exclusif sur le fil et un stockage persistant. Chaque sauvegarde doit être validée avant de rendre la main, y compris celle de la prise en charge précédant l’envoi. Les exemples SQLite séparent le verrou de la transaction de données.
- **Gestion des versions.** Changez la version du contrat si le sens d’une opération enregistrée change.
- **Validation de la transaction.** Vérifiez les droits actuels et la révision approuvée et imposez l’unicité de l’identifiant d’action dans une seule opération atomique. Ne signalez la réussite qu’après la validation de la transaction. Le SDK vérifie le résultat selon le schéma de sortie.

Ne renvoyez `{status: "version_conflict"}` que si le service a exclu tout effet. Si le résultat est incertain, levez une erreur et [vérifiez le reçu d’origine](recovery.md).

[Implémentation TypeScript](../typescript/approval.md) · [Implémentation Python](../python/approval.md)

## MCP

Enregistrez l’identifiant du fil avant d’attendre une décision. Montrez l’offre complète dans une interface de confiance de l’application. Les arguments de l’outil et la saisie demandée via MCP ne suffisent pas à établir l’approbation de l’utilisateur authentifié.

La confirmation n’exécute aucun modèle. Un refus produit un reçu de refus. Pour la décision, seuls le statut et le texte public du reçu transitent par MCP.

La version du serveur identifie le contrat enregistré. Une différence renvoie `thread_conflict`. Résolvez les modifications en attente avec la version d’origine. Après une déconnexion, **ne répétez pas `tools/call`**. Un nouvel appel crée une autre offre. [Restaurez le fil initial](recovery.md#restore-the-operation) avec les mêmes outils, propriétaire, stockage et version du contrat.

[Serveur TypeScript](../typescript/mcp.md#approve-a-change-in-the-host) · [Serveur Python](../python/mcp.md#approve-a-change-in-the-host)
