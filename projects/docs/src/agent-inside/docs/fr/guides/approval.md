---
title: "Approbation"
sourceRevision: 09933a43706dfe39813bcfaf3032ed0387dca4e5249da2f636b638bcb4bdd068
---

## Qui demande la confirmation ?

| Mode d’appel de l’action | Comportement |
| --- | --- |
| Fonction, formulaire, chat ou MCP | Par défaut, le SDK enregistre une offre et en revérifie les conditions quand le client l’approuve. |
| L’hôte définit `preview: false` ou `preview=False` | Le gestionnaire s’exécute sans offre, révision approuvée ni identifiant d’approbation. L’hôte gère la confirmation et évite les doublons. |

Réservez cette option au code de confiance de l’application. Ne la copiez jamais depuis le corps d’une requête ou la sortie d’un modèle. Elle concerne toutes les actions disponibles pour cette exécution ou cet enregistrement MCP. Vérifiez l’identité, les permissions et les conditions métier susceptibles de changer dans la transaction d’écriture.

Utilisez [TypeScript](../typescript/approval.md#request-approval-from-a-form) ou [Python](../python/approval.md#request-approval-from-a-form) pour demander une approbation depuis un formulaire existant sans modèle.

## Approbation dans un fil

Un client a réservé pour deux. Une consultation du prix répond à la première question. L’action prépare l’offre selon les mêmes règles tarifaires.

| Déroulement | Ce que voit le client | Nombre de convives enregistré |
| --- | --- | --- |
| « Combien pour quatre ? » | Une estimation de 20 000 ¥ | 2 |
| « Passez ma réservation à quatre. » | Une offre à examiner | 2 |
| Le client confirme et le service valide la transaction | Un reçu de modification | 4 |

## Ce que l’utilisateur approuve

Pour chaque offre du fil, affichez la cible, les modifications, les avertissements et l’échéance. Les offres expirent par défaut après 15 minutes. L’hôte peut ajuster cette durée à chaque exécution en [TypeScript](../typescript/approval.md#set-the-approval-window) ou en [Python](../python/approval.md#set-the-approval-window). Un refus clôt l’offre sans lancer d’écriture.

Avant de personnaliser la durée, mettez à jour tous les workers pouvant rouvrir un fil. Les anciens environnements d’exécution refusent les offres en attente avec le nouveau champ de durée. Omettez l’option pour conserver le format de stockage existant.

Utilisez l’identifiant du fil pour rouvrir la conversation. Transmettez la décision avec l’identifiant d’action de **l’offre affichée à l’écran**.

### Mise à niveau des intégrations existantes

Les nouveaux identifiants d’action sont des chaînes opaques de 76 caractères actuellement, qui contiennent l’identifiant du fil. Utilisez des colonnes texte pour les clés d’idempotence et les reçus, vérifiez les limites de longueur en aval et excluez les identifiants des journaux. Aucun identifiant de fil ou d’action ne donne accès aux données. Avant de charger une ligne, limitez le stockage au propriétaire authentifié et à la ressource. Passez ce stockage à chaque requête. Pour les actions MCP, configurez une fabrique qui détermine ce périmètre à partir du contexte fiable de l’appelant. Un stockage partagé sans cloisonnement peut exposer l’historique et les approbations d’autres utilisateurs.

<a id="when-a-request-is-conditional"></a>
<a id="when-the-price-changes"></a>

## Demande conditionnelle ou changement de prix

Pour « Annulez uniquement si le remboursement est intégral », ne poursuivez que si l’aperçu confirme un remboursement intégral. Vérifiez-le à nouveau dans la transaction d’écriture.

Supposons que le prix pour quatre passe de 200 à 220 $ pendant que le client réfléchit.

Le SDK renouvelle l’aperçu et compare la révision, le résumé, les modifications et les avertissements. Présentez la nouvelle offre et redemandez l’approbation avec son nouvel identifiant d’action.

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
- **Gestion des versions.** Modifiez la version du contrat si le sens d’une opération enregistrée change. MCP utilise la version du serveur. Une divergence lève une exception. Si la journalisation des tours est activée, elle signale `thread_conflict`. Traitez les modifications en attente avec la version d’origine.
- **Approbation MCP.** Recueillez la décision de l’utilisateur authentifié dans l’hôte. Les arguments de l’outil et la demande de saisie MCP ne suffisent pas à établir l’approbation.
- **Déconnexions MCP.** Restaurez le fil avec les mêmes outils, le même propriétaire, le même stockage et la même version de contrat. Répéter `tools/call` crée une offre distincte.
