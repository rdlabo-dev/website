---
title: "Contrat portable des outils"
sourceRevision: b14e59e411b6f7f84762a1fea992765b0aa0428796d70ce298b91ca01d318fc7
---

« Quelles tables sont libres ? » déclenche une lecture. « Inscris quatre personnes » prépare un formulaire. « Modifie ma réservation » peut entraîner une écriture. Déclarez cette distinction une seule fois pour que chaque adaptateur sache comment traiter la demande.

Pour des exemples d'implémentation, voir [Outils TypeScript](typescript/tools.md) et [Fonctions Python](python/tools.md).

## Exécution des appels

Une lecture récupère les données sans les modifier. Seules les lectures permettent la pagination. Une proposition renvoie les arguments validés à l’hôte sans exécuter de gestionnaire. Une action peut modifier l’état métier. Les adaptateurs des fournisseurs décrivent ces outils et traduisent les messages. Ils ne peuvent pas autoriser un appel.

1. Filtrez le catalogue selon toutes les autorisations requises. Refusez les listes d’autorisations absentes ou vides. Vérifiez de nouveau les accès lors des appels par nom, y compris via MCP.
2. Validez les entrées du fournisseur, appliquez les transformations de schéma une seule fois par appel et effectuez les contrôles d’entrée prévus. Arrêtez le traitement en cas d’échec. Conservez une copie JSON indépendante comme preuve et pour les reprises. Utilisez la valeur validée pour l’aperçu et l’exécution.
3. Déterminez si une approbation est nécessaire. Les actions déclarent required, not_required ou une fonction qui renvoie l’une de ces valeurs. L’hôte peut imposer une approbation supplémentaire. Toute décision invalide interrompt l’exécution.
4. Produisez un aperçu si la configuration le prévoit. Une approbation obligatoire ou dynamique exige un aperçu. Arrêtez le traitement si un aperçu requis ou un canal d’approbation fiable est indisponible.
5. Vérifiez de nouveau l’accès et l’annulation avant d’appeler le gestionnaire. Validez le résultat final avant de le transmettre au modèle. Un flux asynchrone ne fournit que la dernière valeur émise. Un flux vide ne fournit aucun résultat. Ignorez les valeurs partielles en cas d’interruption ou d’échec, y compris en cas de dépassement du délai.

## Aperçu et approbation

L’aperçu est en lecture seule. Il comprend une révision et un résumé non vides, un objet de modifications indexé par champ et, éventuellement, des avertissements sous forme de tableau de chaînes. Chaque modification contient une valeur JSON before, after ou les deux. Refusez toute sérialisation JSON avec perte, tout nombre non fini et tout aperçu dépassant 16 Kio de JSON compact encodé en UTF-8. L’aperçu ne remplace jamais les données d’entrée de l’exécution.

Excluez les preuves d’approbation et la révision interne des entrées du modèle et des résultats d’outils externes. Un droit d’aperçu dans le catalogue ou une lecture explicite `previewOf` expose un schéma d’affichage et ne renvoie que le résumé, les modifications et les avertissements. L’hôte doit autoriser la divulgation de chaque champ imbriqué. Une simulation ne consomme jamais l’approbation et n’appelle jamais le gestionnaire d’action. La fonction d’aperçu doit être sans effet de bord. Pour demander une décision au modèle, envoyez uniquement les champs d’affichage pertinents. L’accord du modèle pour poursuivre ne remplace pas l’approbation humaine.

Liez l’approbation à l’identité authentifiée, au locataire, au nom de l’outil, à la version du contrat, à l’entrée normalisée et à l’aperçu complet. À la reprise, vérifiez l’identité, les autorisations actuelles et l’expiration. Validez de nouveau l’entrée d’origine enregistrée et comparez le résultat normalisé. Recalculez l’aperçu avec les données actuelles. Comparez chaque champ récursivement en ignorant l’ordre des clés des objets et en conservant celui des tableaux. Un aperçu modifié exige une nouvelle approbation. Une autre identité ou un autre locataire ne peut pas réutiliser l’approbation enregistrée.

Le moteur Rust détermine les correspondances et les transitions. L’hôte fournit les données à jour et s’attribue une seule fois, de façon atomique, l’opération exacte qui a été approuvée. Passez la révision approuvée dans expectedVersion et conservez une clé d’idempotence par opération. L’API métier doit contrôler la version lors de la mise à jour et dédupliquer les écritures. Tout conflit impose un nouvel aperçu et une nouvelle approbation avant de réessayer. Le moteur seul ne garantit pas une livraison unique.

## Reprise

En cas d’annulation ou d’expiration du délai avant l’appel du gestionnaire, celui-ci n’est jamais invoqué. Après l’envoi, une réponse perdue ou une interruption sans résultat définitif donne le statut outcome_unknown. Vérifiez le résultat auprès du système métier avant de réessayer. Tant que le doute subsiste, le résultat reste inconnu. Un succès confirmé reste acquis même si la validation, la projection ou la transmission du résultat échoue. Ne rejouez jamais une écriture pour corriger la présentation du résultat.

En TypeScript, si un appel autonome ou via MCP lève une exception, la fonction `reconcile`, si elle est configurée, peut vérifier la clé métier d’origine dans la même requête. Une déconnexion peut empêcher cette vérification. Pour une requête ultérieure, conservez durablement la clé et le résultat et contrôlez l’accès à chaque consultation du statut. Les actions versionnées de Python utilisent le [journal de l’hôte](python/confirmation.md). Les deux liaisons ne s’échangent pas les enregistrements en attente.

## État de conformité

Exécutez `npm run conformance` après la compilation. Les [cas de test des stocks](../test/fixtures/stock.v1.json) vérifient la validation et l’exécution sur Workers, OpenRouter, AI SDK et MCP. Les tests des SDK couvrent la modification des arguments, la normalisation et la fin des flux.

Les [cas de test des approbations](../test/fixtures/tool-contract/approval.v1.json) distinguent les appels du gestionnaire des écritures conditionnelles réussies. Rejouez-les dans l’agent TypeScript, le journal natif Rust et la liaison Python. Vérifiez que toute modification de révision, de frais, de cible ou d’avertissement exige une nouvelle décision (T05 à T08), que le seul changement d’ordre des clés laisse l’approbation valide (T19) et qu’un conflit d’écriture conditionnelle impose une nouvelle approbation sans enregistrer de changement (T24).

## Coût de déclaration et d’inférence

Exécutez `node eval/tool-contract.mjs` après une construction. Il utilise les réponses scénarisées des modèles et les mêmes opérations d'inventaire pour les trois politiques. Le drapeau optionnel `--tokens` utilise un paquet `js-tiktoken` installé localement. Les comptes suivants utilisent la version 1.0.21 avec l'encodage o200k_base. Ils décrivent le tableau d'outils JSON, y compris les déclarations d'adaptateur. Ce ne sont pas des données de facturation de fournisseur.

| Opérations enregistrées | Octets SDK | Tokens SDK | Octets Workers | Tokens Workers |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 2,651 | 642 | 4,030 | 926 |
| 50 | 13,331 | 3,202 | 14,670 | 3,446 |
| 100 | 26,681 | 6,402 | 27,970 | 6,596 |
Le tableau initial était identique à octet-pour-octet pour les actions immédiates, les actions immédiates avec un aperçu et les actions nécessitant une approbation. Chaque lecture scénarisée a utilisé cinq appels de modèle, y compris la classification et la révision. Une action a utilisé trois. Aucun outil restreint à l'autorisation n'était visible par un directeur non autorisé. Le callback optionnel de l'hôte est désactivé dans cette comparaison.

Les [tests des fournisseurs](../sdk/typescript/core/test/media-providers.test.mjs) injectent des réponses dans les véritables sérialiseurs des SDK. Le [test Lambda](../sdk/typescript/core/test/lambda-approval.test.mjs) utilise des processus locaux avec un stockage de verrouillage partagé pour vérifier les démarrages à froid, l'isolement de l'identité et le CV simultané.
