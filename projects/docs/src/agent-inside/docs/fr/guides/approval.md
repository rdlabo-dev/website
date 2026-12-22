---
title: "Approbation"
sourceRevision: bb1caeee648a44abd4712f17a32611d1be68ec4be70332ce19d175fdfeb8b6ef
---

## Qui demande la confirmation ?

| Mode d’appel de l’action | Comportement |
| --- | --- |
| Appel direct | Le gestionnaire s’exécute immédiatement. Votre application recueille au préalable toute approbation nécessaire. |
| Appel direct en mode aperçu | Si l’empreinte manque ou ne correspond pas, l’appel renvoie un aperçu. Si elle correspond, le gestionnaire s’exécute sans nouvel aperçu. |
| Agent ou MCP | Le SDK enregistre une offre. Votre application demande au client de se prononcer. Le SDK revérifie les conditions lors de l’approbation. |

Après validation de l’entrée, le SDK calcule `hash` en appliquant SHA-256 au tableau JSON `[toolId, normalizedInput]`.

Un formulaire qui appelle `agent.run(proposal)` utilise l’approbation dans un fil, même sans modèle.

## Approbation dans un fil

Un client a réservé pour deux personnes.

| Déroulement | Ce que voit le client | Nombre de convives enregistré |
| --- | --- | --- |
| « Combien pour quatre ? » | Une estimation de 20 000 ¥ | 2 |
| « Passez ma réservation à quatre. » | Une offre à examiner | 2 |
| Le client confirme et le service valide la transaction | Un reçu de modification | 4 |

## Ce que l’utilisateur approuve

Pour chaque offre du fil, affichez la cible, les modifications, les avertissements et l’expiration. Les offres expirent après 15 minutes. Un refus clôt l’offre sans envoyer de demande d’écriture.

Utilisez l’identifiant du fil pour rouvrir la conversation. Transmettez la décision avec l’identifiant d’action de **l’offre affichée à l’écran**.

<a id="when-a-request-is-conditional"></a>
<a id="when-the-price-changes"></a>

## Demande conditionnelle ou changement de prix

Pour « Annulez uniquement si le remboursement est intégral », ne poursuivez que si l’aperçu confirme un remboursement intégral. Vérifiez-le à nouveau dans la transaction d’écriture.

Supposons que le prix pour quatre passe de 20 000 ¥ à 22 000 ¥ pendant que le client réfléchit.

- **Approbation dans un fil.** Le SDK régénère l’aperçu et compare la révision, le résumé, les modifications et les avertissements. Affichez la nouvelle offre et redemandez l’approbation avec son nouvel identifiant d’action.
- **Aperçu en appel direct.** Votre service vérifie la révision approuvée lors de la validation de la transaction. Si les conditions ont changé, affichez un nouveau devis et redemandez l’approbation.

[Implémentation TypeScript](../typescript/approval.md) · [Implémentation Python](../python/approval.md)

## MCP

Enregistrez l’identifiant du fil avant de demander une décision. Présentez l’offre complète dans une interface de confiance de l’application. Si les conditions changent, restaurez le fil d’origine dans votre application pour afficher la nouvelle offre et recueillir une nouvelle décision.

Aucun modèle ne s’exécute pendant la confirmation. Un refus donne lieu à un reçu de refus. Pour la décision, MCP ne reçoit que le statut et le texte public du reçu.

[Serveur TypeScript](../typescript/mcp.md#approve-a-change-in-the-host) · [Serveur Python](../python/mcp.md#approve-a-change-in-the-host)

<a id="what-the-host-guarantees"></a>

## Liste de contrôle pour la production

### Toutes les modifications

- **Accès.** Reconstituez le contexte authentifié à chaque appel. Limitez le service et les données enregistrées au propriétaire et à la ressource d’origine.
- **Validation de la transaction.** Dans une même transaction, revérifiez les droits et la révision approuvée, puis éliminez les écritures en double grâce à l’identifiant d’action ou à l’identifiant d’envoi de l’application. N’indiquez la réussite qu’après validation de la transaction. Le SDK vérifie le résultat par rapport au schéma de sortie.
- **Récupération.** Ne renvoyez `{"status":"version_conflict"}` que si aucune écriture n’a eu lieu. En cas d’incertitude, levez une erreur. Pour les appels directs, vérifiez le reçu du service à l’aide de l’identifiant d’envoi. Pour les agents et MCP, [restaurez le fil d’origine](recovery.md#restore-the-operation).

### Agents et MCP

- **Stockage.** Utilisez un stockage persistant avec un verrou exclusif par fil commun à tous les processus de travail. Chaque sauvegarde doit être validée avant de rendre la main, y compris celle qui consigne la prise en charge avant l’envoi. Les exemples SQLite séparent le verrou de la transaction sur les données.
- **Gestion des versions.** Modifiez la version du contrat lorsque le sens d’une opération enregistrée change. MCP utilise la version du serveur. Une incompatibilité renvoie `thread_conflict`. Réglez les modifications en attente avec la version d’origine.
- **Approbation MCP.** Recueillez la décision de l’utilisateur authentifié dans l’hôte. Les arguments de l’outil et la demande de saisie MCP ne suffisent pas à établir l’approbation.
- **Déconnexions MCP.** Restaurez le fil avec les mêmes outils, le même propriétaire, le même stockage et la même version de contrat. Répéter `tools/call` crée une offre distincte.
