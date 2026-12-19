---
title: "Pourquoi nous avons créé Agent Inside"
sourceRevision: 69bf60bea2e5f93278b4b32fae1c2130cb6bec467ebd66ae1693224852cac18c
---

Un responsable de restaurant demande « Avons-nous une table pour quatre demain à 19 h ? » L’application sait déjà vérifier les disponibilités. Elle connaît le restaurant du responsable, la définition d’une journée de service et les tables libres.

La partie difficile était de décider **quand appeler cette fonction**. Un modèle peut fournir une date valide pour le mauvais jour. Un schéma vérifie le format de la date. Un examinateur peut signaler l'inadéquation. Seul le service de réservation peut vérifier la disponibilité en direct et les autorisations actuelles du gestionnaire.

Si une table a été prise pendant que le gestionnaire lisait l'aperçu, le service doit rejeter l’écriture fondée sur un état périmé. La confirmation enregistre ce que l'utilisateur a accepté. Elle ne réserve pas la table à elle seule. Voir [comment confirmer une action en version](typescript/confirmation.md).

[ToolLoopAgent d’AI SDK](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent) fournit des contrôles par étape. [Deep Agents](https://docs.langchain.com/oss/javascript/deepagents/overview) comprend la synthèse du contexte. Les [Boucle de tour Codex](https://github.com/openai/codex/blob/cc02805fc5bdf6690c3aae14678d5785c55909f8/codex-rs/core/src/session/turn.rs) et [gestionnaire d'historique](https://github.com/openai/codex/blob/cc02805fc5bdf6690c3aae14678d5785c55909f8/codex-rs/core/src/context_manager/history.rs) ont informé notre séparation d'un tour de sa conversation sauvegardée. Consultez le [Notes de conception TypeScript](../sdk/typescript/core/src/codex.md) pour la comparaison.

## Partager une action de réservation

Supposons que vous utilisiez déjà AI SDK pour le chat et le SDK MCP officiel pour HTTP. Une nouvelle règle permet à un invité de se renseigner sur les prix via MCP mais nécessite une confirmation dans votre application pour changer la réservation.

| Tâche | Avec des enregistrements distincts | Avec Agent Inside |
| --- | --- | --- |
| Proposer un devis | Reliez la même fonction de devis et le même schéma d’entrée aux deux enregistrements. | Partagez [une action](typescript/tools.md#ask-what-would-change) avec son aperçu automatique dans le chat. |
| Restreindre l’accès | Appliquez la règle au chat, à la découverte MCP et aux appels directs. | Partagez les outils. Évaluez `enabled` à partir du contexte de confiance de la requête. |
| Confirmer dans le chat | Enregistrez la modification proposée et comparez-la avec les termes actuels lors de l'approbation. | Fournissez un stockage de fils avec verrouillage. L’agent enregistre la commande et sollicite une nouvelle décision si l’aperçu change. |
| Enregistrer la réservation | Vérifiez la propriété, la version et l'idempotence dans le service. | Conservez ces vérifications. L’action reçoit la version approuvée et la clé d’idempotence. |

Si votre intégration existante centralise déjà ces vérifications, les économies peuvent être minimes. Vous pouvez également utiliser [exposer uniquement MCP](../sdk/typescript/mcp/README.md#connect-a-route) sans exécuter d'agent. Pour le chat, utilisez [mesurer les décisions supplémentaires](../eval/README.md#compare-with-ai-sdk) en fonction de vos propres limites de latence et de coût.

## Limites d’exécution

Un agent définit les opérations et le fournisseur disponibles. Un exécutable possède une tentative d'exécuter une commande. Un thread se connecte à une conversation autorisée. Un exécutable unique utilise la même politique, boucle et comptabilité sans lire ou enregistrer l'historique du chat. Chaque exécutable renvoie un `RunResult`.

| Limite | Contrat |
| --- | --- |
| Outils de l'hôte → | Résoudre l'identité et les services de confiance par demande. Vérifiez les règles métier à l'exploitation. |
| Outils de discussion et de MCP → | Validation du partage, permissions, approbation et projection des résultats publics. Les clients du MCP possèdent leur boucle. |
| Thread → lancer | Verrouiller par le propriétaire avant de résoudre l'accès actuel. Persist preuves et reçus sans objet de service ou de autorisations. |
| Exécuter → fournisseur | Vérifier les capacités du modèle avant l'acheminement. Conserver les détails du transport et du fournisseur hors de la politique d'exécution. |
| Exécuter → utilisation | Régler une fois même après l'annulation, un sauvegarde raté ou un flux fermé. Les observateurs n'autorisent jamais le travail ou régler les charges. |
| Exécuter → transport | Projeter les réponses publiques explicitement. Gardez les invites, les arguments et les ID d'exécution côté serveur. |
Un point de contrôle identifie l'opération originale. Chaque nouvelle tentative a son propre ID d'observation et ne comptabilise que pour de nouveaux travaux. La récupération revérifie la propriété, la version d'exécution et la portée de facturation. Réconciliez l'incertitude écrit avant de continuer. La durée de vie inclut la persistance et la libération de verrous même après l'envoi des en-têtes HTTP.

Un point de contrôle identifie l'opération originale. Chaque nouvelle tentative possède son propre identifiant d'observation et ne prend en compte que le travail nouveau. La récupération vérifie à nouveau la propriété, la version d'exécution et l'étendue de facturation. Elle réconcilie les écritures incertaines avant de poursuivre. La durée de vie comprend la persistance et la libération du verrouillage même après l'envoi des en-têtes HTTP.

Voir [recouvrement](typescript/execution.md), [Utilisation](typescript/usage.md) et [Essais de distribution](../test/README.md). L'exécution doit dépendre des contrats d'exploitation et de fournisseur. Les liaisons SDK, la conversion de schéma et l'exportation de télémétrie appartiennent aux bords. Le [matrice de pairs](typescript/api.md#compatibility-before-10) actuel décrit les dépendances installées.

## Une réservation sur plusieurs tours

| Situation actuelle                                                              | Ce que l'assistant doit faire                                               |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Peut-on nous asseoir à quatre heures à 19 heures?                               | Demander la date et attendre. Clarifier un fait manquant est un tour réussi. |
| Demain.                                                            | Préservez le temps et le nombre de personnes. Vérifiez la disponibilité en direct pour demain.        |
| Le modèle propose aujourd'hui                                               | Corriger la date avant d'appeler l'outil. Gardez le niveau actuel.           |
| Une source autorisée peut fournir un fait manquant | Lisez-le et conservez les preuves déjà obtenues. |
| L'invité demande pour demain mais le lieu ne rapporte que ce soir | Expliquez que demain ne peut pas être vérifié. Ne pas déduire que le lieu est plein. |
| Le modèle est mal calculé à partir de résultats valides                             | Réviser en utilisant ces résultats. Un modèle plus fort peut aider.                     |
| L'examen n'est pas disponible ou les arguments rejetés se répètent sans nouvelles preuves | Arrêtez avant l’exécution et comptabilisez les travaux terminés.                       |
L'assistant géré garde un index compact de la conversation complète et une fenêtre récente séparée dans la formulation originale. Un checkpoint examiné couvre les tours plus anciens. Les messages entre ce checkpoint et la fenêtre récente restent disponibles. Une recherche passée est un instantané. Vérifiez à nouveau la disponibilité actuelle avant de compter sur elle.

L'assistant géré conserve un index compact de la conversation complète et une fenêtre récente séparée dans le texte original. Un point de contrôle examiné couvre les échanges antérieurs. Les messages entre ce point de contrôle et la fenêtre récente restent disponibles. Une recherche passée est une capture d'écran. Vérifiez à nouveau la disponibilité actuelle avant de vous en fier.

## La boucle d’un tour

Une exécution conversationnelle produit un **tour**. Chaque échantillonnage du modèle de réponse constitue une **étape**. Pour les connexions directes, la connexion principale gère la classification. Si vous avez configuré un `reviewer` indépendant, il vérifie les propositions. Sinon, la connexion principale assure également cette vérification. Avec un seul modèle actif, sans classificateur explicite ni question de routage supplémentaire, la [connexion directe intégrée](typescript/providers/chat-completions.md#choose-a-reviewer) peut omettre la classification de la difficulté. Elle vérifie toujours la réponse proposée. Les vérifications par modèle consomment des tokens sans entamer le nombre d’étapes de génération disponibles.

Le [pilote Rust](../runtime/src/driver.rs) orchestre le tour. La [liaison TypeScript](../sdk/typescript/core/src/loop/turn.ts) appelle le modèle, les validateurs et les outils. Ce diagramme décrit le chat intégré avec des outils locaux. Les clients MCP contrôlent leur propre boucle. Dans les deux cas, votre application impose les règles d’accès et d’approbation humaine.

```mermaid
flowchart TD
  A["Restore recent history and bounded evidence"] --> B["Classify if needed"]
  B --> S["Select an eligible model"]
  S --> C["Sample at the current tier"]
  C --> D{"Proposal"}
  D -->|Tool calls| E{"One valid offered call or an allowed batch of reads?"}
  E -->|No| X["Record rejection"]
  E -->|Yes| F{"Did review accept every call?"}
  F -->|No| X
  F -->|Yes| G["Check access and apply the confirmation policy"]
  G -->|Rejected| X
  G -->|Reads including previews| H["Feed back results in proposal order"]
  G -->|Action or proposal| T["Return the host reply, status or confirmation request"]
  D -->|Answer| I{"Does the answer pass review?"}
  I -->|Yes| R["Return reply, history and usage"]
  I -->|No| X
  X --> J{"What needs repair?"}
  J -->|Missing detail or limitation| Q["Restrict the next proposal to a question or explanation"]
  J -->|Same lookup rejected twice or only one lookup step left| Q
  J -->|Arguments or lookup| P["Repair within authorized scope at the same tier"]
  J -->|Invalid output or faulty reasoning| M["Promote if a higher tier is available"]
  J -->|Missing review or repeated rejected arguments| L
  H --> K{"Step remaining?"}
  Q --> K
  P --> K
  M --> K
  K -->|Yes| C
  K -->|No| L["Return fallback and usage"]
  D -->|Unavailable| L
```

- **Commencez à moindre coût si la situation le justifie.** Lors de la classification, le niveau de routine nécessite une confiance d'au moins 0,8 par défaut. Un verdict incertain ou manquant fixe un minimum de raisonnement. Une décision avancée explicite l'emporte. Le classificateur reçoit du texte récent pour les suivis (jusqu'à six messages et 512 unités de code UTF-16 par message). La formulation seule ne force jamais un niveau.
- **Vérifiez avant d’exécuter.** La valeur par défaut est un appel local. Avec [lectures parallèles](typescript/execution.md#parallel-reads), le moteur valide l'ensemble du lot et examine chaque lecture séparément avant de commencer la moindre. Les lots mixtes de lecture/écriture sont rejetés. Le fournisseur a peut-être déjà exécuté des outils côté serveur. Leurs résultats sont rejoués.
- **Conservez les progrès réalisés.** Une lecture réussie, un argument corrigé, une nouvelle recherche, une clarification ou une explication reste au niveau actuel. Une sortie de modèle invalide, une tâche mal comprise, des faits non pris en charge ou une raisonnement erroné peuvent promouvoir un niveau supérieur. Un verdict `lookup` peut demander une autre lecture autorisée avant une écriture.
- **Comptez chaque génération.** Chaque tour est par défaut limité à cinq tentatives, y compris les ébauches, les corrections et les retentissements de transport. La visibilité de l'outil ne modifie pas cette limite. Lorsqu'une recherche requise ne laisse plus qu'une génération, l'agent l'utilise pour expliquer ce qui manque. L'évaluateur vérifie toujours cette explication.
- **Gérez les échecs sans risque.** Un avis manquant met fin au tour en le marquant comme indisponible. Répéter des arguments rejetés sans nouvelles preuves met fin au tour sans envoi. Jeter depuis un outil met fin au tour. Retourner `undefined` rejette l'appel, alors faites-le avant tout effet secondaire. L'hôte doit autoriser les opérations et rendre les écritures idempotentes.

Le classificateur reçoit la question, les messages récents et l'affichage du contexte antérieur. L'examen envoie des messages modélisés, y compris les résultats de l'outil, et la proposition. Seules les données autorisées pour les deux services. Les crochets `retain` et `references` de l'outil affectent l'historique ultérieur.

[Guide du développeur](README.md)
