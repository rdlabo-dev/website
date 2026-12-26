---
title: "Contexte et limites"
sourceRevision: 3458775c6ccb8d0e4069ee5340a24693aa7e6b33545d08fb52f91ffb34c2d12d
---

| Champ | Valeur à fournir | Visible par le modèle et l’évaluateur ? |
| --- | --- | --- |
| `context` | Services et droits de l’appelant actuel | Non, sauf si l’outil les renvoie |
| `ephemeral` | Informations publiques du tour, comme l’établissement sélectionné | Oui |
| `instructions` | Règles fiables comme « Indiquer les prix en JPY » | Oui |

Voir l’[exemple TypeScript de partage de l’état de l’écran](../typescript/agent.md#give-the-model-information-from-your-app) et l’[exemple Python de contrôle d’accès](../python/tools.md#2-pass-app-data-through-context).

## Historique des conversations

Utilisez le même stockage et le même identifiant de fil pour poursuivre une conversation en [TypeScript](../typescript/agent.md#run-the-agent), en [Python](../python/agent.md#run-the-agent) ou via [HTTP](http.md). Une consultation ponctuelle sans stockage ne crée aucun fil.

Définissez `context`, `instructions` et `ephemeral` à chaque tour qui en a besoin. Pour les requêtes HTTP, définissez-les sur le serveur lors de l’appel à `handle`. Le SDK ne conserve pas ces champs dans l’historique. Les informations visibles par le modèle peuvent réapparaître dans les réponses ou appels proposés.

Le SDK enregistre les nouveaux messages en entier même si le dernier tour dépasse la limite de l’historique. En commençant par la dernière question et sa réponse, `restore()` sélectionne autant de paires complètes que possible dans 16 Kio et les renvoie dans l’ordre chronologique. Le SDK mesure le tableau JSON compact en UTF-8 contenant `role` et `content` de chaque message. Des messages plus courts laissent de la place à davantage de tours. La limite concerne uniquement ce tableau et exclut le reste de la réponse HTTP.

Les résultats d’outils et les curseurs ne sont pas repris automatiquement. Le dernier reçu de modification fait exception. Le SDK peut le conserver même si l’historique dépasse toujours 16 Kio après suppression de la question. Il stocke les propositions en attente séparément.

Limitez le stockage à l’utilisateur et à la ressource même si plusieurs utilisateurs ont accès aux mêmes outils. Après une consultation, un modèle peut annoncer à tort une modification réussie. Vérifiez les faits importants auprès du service.

Les pièces jointes, traces d’outils et valeurs privées servant à vérifier les conditions d’approbation n’apparaissent pas comme messages distincts dans l’historique restauré. Les réponses typées reviennent sous forme de texte.

### Conversations longues

Au début de la prochaine question ordinaire, le SDK vérifie si les messages récents et notes précédentes dépassent 16 Kio. S’il peut résumer des paires plus anciennes tout en conservant la dernière, il demande des notes au même modèle avant de générer la réponse. Cela ajoute un appel au modèle et émet un événement de progression `compress`. L’approbation, le refus, la restauration et les appels avec budget de jetons explicite se passent de compression.

La sauvegarde suivante enregistre les notes avec le nouveau tour. Une annulation pendant la compression laisse intacte la réponse précédente. En cas de défaillance du fournisseur ou de notes invalides, le SDK revient aux originaux récents. Une validation concurrente déclenche le `thread_conflict` habituel.

La demande de compression inclut les anciens échanges et les notes existantes. Le SDK vise à conserver environ 8 Kio de messages récents à l’identique. Une seule paire ancienne peut dépasser 8 Kio. La requête sérialisée, instructions et échappements JSON compris, a la même limite de 64 Kio que les autres appels au modèle. En cas de dépassement, le SDK saute la compression pour ce tour.

Le SDK envoie les notes comme messages non vérifiés de l’assistant uniquement lors de la génération. Elles résument le contexte, les objectifs en suspens et les contraintes et peuvent survivre aux messages d’origine. Faute de vérification indépendante, elles peuvent répéter des instructions trompeuses ou influencer les propositions. Le vérificateur reçoit les originaux conservés. Si des détails importants ne subsistent que dans les notes, l’agent peut devoir les redemander. Les notes ne peuvent établir le consentement ni prouver la réussite d’une écriture. Ni la restauration ni HTTP ne les renvoient dans l’historique.

Le vérificateur peut encore voir les originaux conservés pendant le tour qui génère les notes. Après validation de ce tour, le fil enregistré et `restore()` excluent les messages couverts par les notes. Une [archive SQL](../../examples/storage/README.md#your-own-repository) peut conserver les messages plus anciens hors de cette fenêtre. Appliquez-lui votre politique de conservation et de suppression.

## Pagination

Calculez les nombres d’éléments et les totaux dans l’application. Pour parcourir une liste, définissez un outil de consultation renvoyant `{ items, nextCursor }` dans son schéma de sortie public. Validez le curseur et contrôlez l’accès à chaque page dans l’application.

- [TypeScript](../../test/agent.mjs)
- [Python](../../test/agent.py)

Un tour permet cinq générations. Après quatre lectures de pages, il reste une génération pour répondre si aucune correction n’a été nécessaire. La dernière génération ne propose que les modifications autorisées. Si le modèle demande encore une lecture, le traitement s’arrête avec `max_steps` avant vérification ou exécution. Une modification proposée peut encore passer par la vérification et l’aperçu pour approbation humaine. Les données accumulées peuvent atteindre `limit` plus tôt car la commande d’exécution sérialisée doit tenir dans 16 Kio avant ajout de l’historique du fil.

## Limites

Limitez à 16 Kio au total l’état de l’écran et l’historique antérieur de la conversation. Les consignes sérialisées, instructions comprises, peuvent occuper jusqu’à 64 Kio. La requête complète au modèle, définitions des outils comprises, doit aussi tenir dans 64 Kio avant ajout des pièces jointes.

Pour une exception [`AgentError`](errors.md#when-a-turn-stops) de motif `limit`, vérifiez `limitReason` en TypeScript ou `limit_reason` en Python. Les deux SDK consignent aussi `limitReason` et `totalTokens` si disponibles.

| Motif | Vérifications |
| --- | --- |
| `request_size` | Limitez la question à 16 Kio. Le plafond de 64 Kio s’applique séparément aux directives sérialisées et à chaque requête au modèle. Réduisez les instructions, l’historique ou les définitions d’outils. Paginez les résultats volumineux. Une vérification ou la génération suivante peut dépasser la limite même si la première requête la respecte. |
| `token_budget` | Vérifiez le budget et la consommation des générations et vérifications. Des décomptes manquants ou incorrects interrompent aussi l’inférence sous budget. |
| Absent | Les autres limites, notamment celles des données collectées et du contexte ci-dessus, consignent toujours `limit` sans motif. |
