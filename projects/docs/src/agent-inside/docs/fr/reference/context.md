---
title: "Contexte et limites"
sourceRevision: 19165ec902bd6e9beeda22d98771090cafe2f867d6958fdf921fb8bcb9473017
---

| Champ | Valeur à fournir | Visible par le modèle qui répond ? |
| --- | --- | --- |
| `context` | Services et droits de l’appelant actuel | Non, sauf si l’outil les renvoie |
| `timeZone` / `time_zone` | Fuseau IANA facultatif pour la date, l’heure et le jour de la semaine sur place | Oui, pour la génération |
| `ephemeral` | Informations publiques du tour, comme l’établissement sélectionné | Oui |
| `instructions` | Règles fiables comme « Indiquer les prix en JPY » | Oui |

Voir l’[exemple TypeScript de partage de l’état de l’écran](../typescript/agent.md#give-the-model-information-from-your-app) et l’[exemple Python de contrôle d’accès](../python/tools.md#2-pass-app-data-through-context).

## Heure locale

Pour répondre à « Avez-vous une table pour demain ? », définissez une fois le fuseau horaire de l’établissement avec `createAgent({ model, timeZone: 'Asia/Tokyo' })` ou `Agent(model, time_zone="Asia/Tokyo")`. Omettez cette option pour ne transmettre aucune indication d’heure. En cas de changement d’établissement, passez la même option à `run`, à `stream` ou à la méthode `handle` du serveur pour cette seule question.

Le SDK consulte l’horloge une fois par question. Chaque génération reçoit les mêmes informations sur l’heure locale, le décalage UTC, le jour de la semaine et le fuseau. Le SDK préserve les données de l’écran et n’enregistre pas l’heure séparément dans l’historique. Le modèle peut la mentionner dans ses réponses. Vérifiez les dates de réservation et les échéances dans l’application avant de valider les modifications.

Un fuseau inconnu provoque une erreur avant l’inférence. Python utilise `zoneinfo`. Installez `tzdata` si l’hôte ne dispose pas de base de données IANA, comme c’est souvent le cas sous Windows.

## Historique des conversations

Utilisez le même stockage et le même identifiant de fil pour poursuivre une conversation en [TypeScript](../typescript/agent.md#run-the-agent), en [Python](../python/agent.md#run-the-agent) ou via [HTTP](http.md). Une consultation ponctuelle sans stockage ne crée aucun fil.

Définissez `context`, `instructions` et `ephemeral` à chaque tour qui en a besoin. Pour les requêtes HTTP, définissez-les sur le serveur lors de l’appel à `handle`. Le SDK ne conserve pas ces champs dans l’historique. Les informations visibles par le modèle peuvent réapparaître dans les réponses ou appels proposés.

Le SDK enregistre les nouveaux messages en entier même si le dernier tour dépasse la limite de l’historique. En commençant par la dernière question et sa réponse, `restore()` sélectionne autant de paires complètes que possible dans 16 Kio et les renvoie dans l’ordre chronologique. Le SDK mesure le tableau JSON compact en UTF-8 contenant `role` et `content` de chaque message. Des messages plus courts laissent de la place à davantage de tours. La limite concerne uniquement ce tableau et exclut le reste de la réponse HTTP.

Si le stockage est activé, le SDK enregistre automatiquement les consultations réussies dans `Message.tools` des messages de l’assistant. Une question de suivi peut ainsi faire référence à un identifiant de réservation omis dans la réponse précédente. Le modèle qui répond peut voir les entrées et sorties antérieures. Ces données peuvent augmenter le nombre de jetons d’entrée. Elles ne prouvent ni un fait actuel, ni un choix de l’utilisateur, ni une autorisation d’agir. Si le modèle répète une consultation lors d’un tour ultérieur, l’outil s’exécute de nouveau. Le SDK sélectionne les consultations récentes qui tiennent dans l’espace disponible, puis omet les anciennes copies identiques à une consultation du tour en cours. Il laisse l’espace ainsi libéré vacant pour éviter qu’un tour plus ancien ne prenne la place d’un autre résultat récent.

Le fournisseur TypeScript et l’adaptateur de chat Python encadrent les résultats de type chaîne de guillemets simples dans les requêtes au modèle. Sur les transports qui transmettent toutes les valeurs sous forme de texte, cela permet de distinguer un numéro de place comme `'12'` d’une quantité de `12`. Les guillemets et sauts de ligne à l’intérieur de la chaîne restent intacts. Les valeurs stockées conservent leur type et leur contenu d’origine.

Utilisez des chaînes pour les grands identifiants. TypeScript refuse les entiers de valeur absolue supérieure ou égale à 2⁵³ dans les arguments d’outils fournis par le modèle et dans les réponses structurées. Les deux SDK refusent les clés d’objet en double dans les arguments bruts du modèle et les réponses structurées. Si le fournisseur a déjà décodé le JSON, seules les valeurs restantes peuvent être vérifiées.

Utilisez des nombres finis pour les mesures. Le SDK s’arrête avant l’appel suivant au modèle s’il détecte une valeur non finie dans une consultation ou un résultat entier Python qui perd en précision ou change de type lors du transfert. En Python, le SDK refuse également la valeur `None` si un champ calculé ou un sérialiseur personnalisé déclare un type de retour numérique, même dans un modèle imbriqué. Si `None` est une valeur valide, déclarez un type de retour qui l’autorise. Vérifiez dans l’application les sorties dynamiques et les branches ambiguës des types union. Python valide les arguments du modèle selon les règles strictes du format JSON, y compris les champs imbriqués, les dates et les énumérations. Si l’application modifie des instances existantes de modèles Pydantic, utilisez `validate_assignment=True` ou `revalidate_instances="always"` pour faire respecter vos contraintes.

Le SDK copie `ephemeral` et les éventuelles pièces jointes avant de charger un fil. En Python, cette copie a lieu au démarrage de la coroutine `run` ou `handle`, ou à l’appel de `stream`. Les modifications de la sélection ou des pièces jointes s’appliquent à une nouvelle requête. L’application peut toujours révoquer l’accès via `context` pendant le traitement d’une requête.

L’instantané conserve les consultations des quatre derniers tours au maximum, en comptant aussi les tours sans consultation. En cas de doublons exacts, seule l’occurrence la plus récente est conservée. Ces données disposent d’une limite de stockage distincte de 16 Kio et utilisent à l’envoi l’espace restant pour le dialogue. Le SDK peut les omettre pour respecter la taille maximale d’une requête. Python peut réutiliser un modèle Pydantic de premier niveau enregistré avec des alias de sérialisation pour les champs. Si le schéma ou la plateforme actuels ne permettent pas de valider et de sérialiser une consultation enregistrée, la conversation peut se poursuivre sans ce groupe de consultations. Les tours avec pièces jointes ou `ephemeral` ne conservent pas les consultations. Le SDK n’enregistre pas non plus celles du tour si la valeur absolue d’un nombre atteint ou dépasse 2⁵³, ou si la validation modifie les arguments ou attribue des valeurs par défaut aux arguments omis. Une action en attente ou une écriture peut aussi effacer l’historique des consultations. Vérifiez de nouveau les données susceptibles de changer et conservez dans l’application tout curseur nécessaire.

Pour une proposition en attente ou expirée, ou pour une écriture dont le résultat est inconnu, `restore()` réserve de la place à la question restée sans réponse avant de sélectionner les paires plus anciennes. Si cette question à elle seule dépasse 16 Kio sous forme de tableau JSON de messages, l’historique renvoyé est vide. La restauration du fil laisse intactes la question et la proposition enregistrées.

Le SDK stocke séparément le dernier reçu de modification. Il peut le conserver même si l’historique dépasse toujours 16 Kio après suppression de la question.

Limitez le stockage à l’utilisateur et à la ressource même si plusieurs utilisateurs ont accès aux mêmes outils. Après une consultation, un modèle peut annoncer à tort une modification réussie. Vérifiez les faits importants auprès du service.

Les pièces jointes, les traces d’outils et les valeurs privées servant à vérifier les conditions d’approbation n’apparaissent pas comme messages distincts dans l’historique restauré. Les réponses structurées y figurent sous forme de texte JSON. Passez le schéma de sortie d’origine à `restore()` pour lire la dernière réponse structurée sous forme de valeur typée dans `output`.

### Conversations longues

Au début de la prochaine question ordinaire, le SDK vérifie si les messages récents et les notes précédentes dépassent 16 Kio. S’il peut résumer des paires plus anciennes tout en conservant la dernière, il demande au modèle unique ou au niveau `routine` de rédiger des notes avant de générer la réponse. Cela ajoute un appel au modèle et émet un événement de progression `compress`. L’approbation, le refus, la restauration et les appels avec budget de jetons explicite se passent de compression.

La sauvegarde suivante enregistre les notes avec le nouveau tour. Une annulation pendant la compression laisse intacte la réponse précédente. En cas de défaillance du fournisseur ou de notes invalides, le SDK revient aux originaux récents. Une validation concurrente déclenche le `thread_conflict` habituel.

La demande de compression inclut les anciens échanges et les notes existantes. Le SDK vise à conserver environ 8 Kio de messages récents à l’identique. Une seule paire ancienne peut dépasser 8 Kio. La requête sérialisée, instructions et échappements JSON compris, a la même limite de 64 Kio que les autres appels au modèle. En cas de dépassement, le SDK saute la compression pour ce tour.

Le SDK envoie les notes comme messages non vérifiés de l’assistant uniquement lors de la génération. Elles résument le contexte, les objectifs en suspens et les contraintes et peuvent subsister après la suppression des messages d’origine. Elles peuvent répéter des instructions trompeuses ou influencer les propositions. Si des détails importants ne subsistent que dans les notes, l’agent peut devoir les redemander. Les notes ne peuvent établir le consentement ni prouver la réussite d’une écriture. Ni la restauration ni HTTP ne les renvoient dans l’historique.

Une fois le tour qui a produit les notes enregistré, le fil sauvegardé et `restore()` excluent les messages résumés dans les notes. Une [archive SQL](../../examples/storage/README.md#your-own-repository) peut conserver les messages plus anciens hors de cette fenêtre. Appliquez-lui votre politique de conservation et de suppression.

## Pagination

Calculez les nombres d’éléments et les totaux dans l’application. Pour parcourir une liste, définissez un outil de consultation renvoyant `{ items, nextCursor }` dans son schéma de sortie public. Validez le curseur et contrôlez l’accès à chaque page dans l’application.

- [TypeScript](../../test/agent.mjs)
- [Python](../../test/agent.py)

Avec la limite par défaut de cinq étapes, l’agent peut lire jusqu’à cinq pages si aucune correction n’est nécessaire. Après la cinquième lecture, il dispose d’une génération supplémentaire pour répondre avec tous les outils désactivés. Pour autoriser davantage de pages, définissez [`limits.maxSteps`](../typescript/agent.md#limit-steps-per-question) ou [`limits["max_steps"]`](../python/agent.md#limit-steps-per-question) à la création de l’agent.

Une modification autorisée à la cinquième étape reste soumise au processus d’approbation configuré. Les données accumulées peuvent déclencher `limit` plus tôt car la commande d’exécution sérialisée doit tenir dans 16 Kio avant l’ajout de l’historique du fil.

## Limites

L’état de l’écran et l’historique de la conversation se partagent 16 Kio. Le SDK mesure la taille de l’objet JSON compact encodé en UTF-8 qui contient `ephemeral` et, le cas échéant, l’heure locale. Il y ajoute la taille de l’historique. Les libellés du prompt ne comptent que pour la limite de taille de la requête complète. Si l’ensemble dépasse les 16 Kio, le SDK omet d’abord les [notes](#long-conversations), puis les échanges les plus anciens. Le fil enregistré reste intact. Si même l’échange le plus récent ne tient pas dans l’espace disponible, le modèle ne reçoit aucun historique. Si l’état de l’écran dépasse à lui seul 16 Kio, le SDK interrompt le tour avec le motif `limit`. Les consignes sérialisées, instructions comprises, peuvent occuper jusqu’à 64 Kio. Chaque requête au modèle, définitions des outils comprises, doit aussi tenir dans 64 Kio. Le SDK mesure la taille des options du fournisseur ou des arguments du modèle personnalisé après sérialisation et avant l’ajout des pièces jointes. Le fournisseur peut produire un corps de requête HTTP plus volumineux lors de l’encodage. Si la requête dépasse 64 Kio, le SDK omet d’abord les résultats de consultation enregistrés. Si elle dépasse toujours la limite, il peut retirer avant l’envoi les schémas de sortie ajoutés aux descriptions des outils de consultation. Il conserve les schémas d’entrée, valide chaque résultat de consultation et laisse les schémas MCP inchangés.

Pour une exception [`AgentError`](errors.md#when-a-turn-stops) de motif `limit`, vérifiez `limitReason` en TypeScript ou `limit_reason` en Python. Les deux SDK consignent aussi `limitReason` et `totalTokens` si disponibles.

| Motif | Vérifications |
| --- | --- |
| `request_size` | Limitez la question à 16 Kio. Le plafond de 64 Kio s’applique séparément aux directives sérialisées et à chaque requête au modèle. Réduisez les instructions, l’historique ou les définitions d’outils. Paginez les résultats volumineux. Une génération ultérieure peut dépasser la limite même si la première requête la respecte. |
| `token_budget` | Vérifiez le budget configuré et la consommation lors de la classification, de la compression et de la génération. Un total inconnu ou invalide interrompt aussi l’inférence soumise à un budget. |
| Absent | Les autres limites, notamment celles des données collectées et du contexte ci-dessus, consignent toujours `limit` sans motif. |
