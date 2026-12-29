---
title: "Migrer les fils enregistrés"
sourceRevision: 0b60fec8b1c88d5f39e811ddea303feb1d4b5270e94021031c8b05fc355a1866
---

## Ajouter des lectures à un chat enregistré

Conservez l’identifiant du fil, la version du contrat et le périmètre de stockage de l’utilisateur authentifié et de la ressource. Un chat sans proposition enregistrée, écriture réservée ni reçu peut reprendre avec des lectures supplémentaires si tous les noms d’outils auparavant autorisés restent disponibles.

- `restore` se limite à lire le chat. Le prochain enregistrement réussi mémorise l’ensemble élargi. Ensuite, réduire la liste d’outils, en renommer un ou en révoquer l’accès entraîne `thread_conflict`.
- Ouvrez un nouveau chat pour une action nouvellement autorisée. Ajouter une action à un chat enregistré déclenche `thread_conflict` pour `restore`, `run` et `stream`, même avec aperçu. Cela évite qu’une ancienne demande déclenche la nouvelle action lors d’un tour ultérieur. Vous pouvez poursuivre le chat initial avec les outils initiaux.
- Une proposition enregistrée, même expirée, une écriture réservée ou un reçu exige exactement les noms autorisés à l’origine. Utilisez la configuration initiale pour traiter ou récupérer ces opérations. Les outils disponibles doivent aussi rester identiques pendant tout le tour enregistré.

Le SDK voit les noms autorisés. Le nom seul ne permet ni de distinguer un nouvel enregistrement d’un octroi de droits ni de détecter un remplacement sous le même nom. Vérifiez l’accès dans l’application à chaque requête. Si une modification des droits compromet la réutilisation du contexte, démarrez un fil distinct. Changez la version du contrat si un outil est remplacé par un autre au comportement incompatible.

## Changer d’environnement en toute sécurité

Comparez les formats de stockage et contrats d’outils des deux environnements. S’ils sont compatibles et que [les mêmes utilisateurs ont toujours accès aux mêmes outils](#compatible-storage-formats), conservez la version du contrat pour reprendre l’historique et les propositions en attente.

Si les formats sont incompatibles, ou si le sens d’une entrée d’outil ou les conditions de mise à jour changent, procédez ainsi.

1. Refusez les nouvelles demandes de modification dans l’ancien environnement. Continuez d’y accepter les décisions sur les propositions déjà affichées.
2. Attendez les décisions sur les propositions en attente et terminez leur traitement, ou laissez les propositions expirer. Ne réutilisez jamais une approbation avec un contrat d’outil modifié.
3. Pour chaque résultat inconnu, recherchez le reçu par identifiant de proposition dans le service de réservation. Vérifiez le résultat de toute écriture commencée, même après expiration de l’approbation. Un conflit seul ne prouve pas l’échec de l’écriture.
4. Affectez une nouvelle version de contrat à la spécification modifiée de l’outil. Si les formats sont incompatibles, séparez les stockages ou les préfixes de clés des deux environnements.
5. Avant de basculer le trafic, vérifiez les contrôles d’accès, l’approbation, le refus et la récupération sur une réservation test dans le nouvel environnement.

### Formats de stockage compatibles

Conservez le périmètre du propriétaire et la version du contrat. Gardez les noms des outils autorisés, sauf pour [ajouter des lectures à un chat enregistré](#add-reads-to-a-saved-chat). Les propositions en attente et écritures déjà réservées exigent aussi l’identifiant d’outil initial. En cas de divergence, le SDK s’arrête avant aperçu, exécution ou récupération. Il lève une exception et consigne `thread_conflict` si un enregistreur est configuré. Pour une requête valide en conflit, le gestionnaire HTTP renvoie HTTP 409 ou un événement d’erreur SSE.

### Formats de stockage incompatibles

Le SDK actuel ne peut restaurer ni les instantanés sous forme de chaînes de la v0.6.1, ni les fils antérieurs, ni les enregistrements transitoires `{state, version}`. Il n’y a pas de conversion automatique. Récupérez ces données avec l’ancien SDK et le stockage initial, même pour les fils à identifiant personnalisé. Ne devinez jamais un identifiant d’outil manquant à partir de la liste actuelle.

Dans le nouvel environnement, limitez le stockage à l’utilisateur authentifié et à la ressource cible. Utilisez les UUID générés par le SDK ou [choisissez un nouvel UUID pour la première question](reference/http.md#requests). Le gestionnaire HTTP renvoie 400 pour les identifiants de fil autres que des UUID et les anciennes requêtes de décision.

Pour revenir en arrière, suspendez d’abord les écritures dans le nouvel environnement et vérifiez les opérations au résultat inconnu. Accédez à l’ancien stockage uniquement avec l’ancien code.

## Passer de la version 0.x à la version 1.x

Avant la mise à niveau, testez le nouveau SDK sur une copie de lignes représentatives
dans un environnement isolé avec des services simulés. Incluez une proposition en attente,
une opération réservée et un reçu définitif. Vérifiez que l’accès reste limité au même
utilisateur et à la même ressource, que la réouverture ne déclenche aucune écriture
et que seule une décision valide permet de concrétiser une proposition. La
[garantie de compatibilité des versions 1.x](compatibility.md) s’applique aux lignes écrites
à partir de la version 1.0.0. Les jeux de données de test des préversions ne couvrent que certaines versions antérieures.

Distinguez les versions suivantes.

| Valeur | Responsable et rôle |
| --- | --- |
| Version du SDK | Choisissez le paquet npm ou la distribution Python. |
| Format de stockage | Le SDK lit son état opaque et les enregistrements des messages. Conservez-les tels quels. |
| Version du contrat de l’agent | L’hôte indique les versions compatibles des règles métier. |
| Version du fil | À chaque enregistrement, le stockage vérifie et incrémente ce compteur de façon atomique. |
| Version du protocole MCP | Le client et le serveur s’accordent sur le format des échanges. |

Lors d’un déploiement progressif, confiez les écritures de chaque périmètre de stockage
à une seule génération d’instances compatibles. Empêchez les anciennes instances d’accéder
aux lignes mises à jour par le nouveau SDK, sauf si vous avez vérifié qu’elles peuvent encore les traiter.
Pour revenir en arrière, attendez la fin des opérations en cours, vérifiez les écritures en suspens
auprès du service métier et gardez les lignes récentes accessibles à un lecteur compatible.
N’écrasez jamais un reçu récent avec un ancien instantané et ne répétez pas une écriture
au seul motif que l’ancien SDK ne peut pas ouvrir le fil.

## Vérifier les entrées imbriquées des outils

Vérifiez les clés envoyées par les formulaires et les clients existants. Une faute de frappe dans un objet de réservation imbriqué pourrait entraîner l’utilisation du nombre de convives par défaut. Le SDK refuse désormais par défaut les clés inconnues dans les [objets d’entrée Zod](reference/typescript-tools.md) et les [modèles d’entrée Pydantic](reference/python-tools.md) imbriqués. Si votre application accepte délibérément des champs supplémentaires, indiquez-le sur l’objet imbriqué.

## Préserver les valeurs numériques fournies aux actions

Pour conserver la valeur exacte d’un montant décimal, utilisez une chaîne telle que `"70368744177664.01"` ou exprimez le montant en centimes sous forme d’entier dans la plage des entiers sûrs. Lorsque le SDK reçoit le JSON brut du modèle, il refuse les nombres décimaux dont la valeur change lors de la conversion ou dont l’arrondi varie d’un processus à l’autre. Il ne peut pas récupérer les chiffres déjà perdus lors d’un arrondi effectué par le fournisseur. Lorsqu’il vérifie à nouveau une proposition, le SDK considère que `100` et `100.0` représentent le même montant. Remplacer le nombre par une chaîne exige toujours une nouvelle décision.

Représentez les grands identifiants par des chaînes. Dans les arguments d’une action gérée par le SDK et dans les `changes` de l’aperçu, les nombres doivent être finis et avoir une valeur absolue strictement inférieure à 2⁵³. Les deux SDK peuvent ainsi préserver les entiers à l’identique quand un autre processus reprend une action. Par exemple, transmettez `"9007199254740993"` sous forme de chaîne dès la source, avant que JavaScript ne puisse l’arrondir.

Si une ancienne action en attente contient une valeur hors de cette plage, sa restauration ou son approbation renvoie `thread_conflict`. Refusez-la avec son identifiant d’origine ou laissez-la expirer. Si vous modifiez le schéma d’entrée, [mettez à jour la version du contrat](#switch-environments-safely) et demandez une nouvelle décision. Les réservations d’opérations et les reçus existants restent disponibles pour la récupération.

## Changements par SDK

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## Signaler une révision obsolète avant l’écriture

Modifiez les actions qui renvoient `{ status: 'version_conflict' }` pour bloquer une écriture. Importez `VersionConflictError` de `@agent-inside/core` et utilisez `throw new VersionConflictError()` en TypeScript. En Python, importez-la de `agent_inside` et utilisez `raise VersionConflictError()`. Retirez la variante de conflit du type de retour. Le SDK valide désormais toutes les valeurs renvoyées comme données applicatives, y compris les objets portant cet état.

Avant la mise à niveau, recherchez `version_conflict` et testez une révision obsolète à la validation en vérifiant qu’aucune écriture n’a lieu et que le reçu indique `not_executed`. Si l’ancien résultat satisfait le schéma de sortie, le SDK peut signaler `executed` même sans écriture.

N’utilisez cette exception que si la révision approuvée est obsolète et que l’application n’a rien modifié. Les actions gérées par le SDK signalent `not_executed`. Pour les appels directs à exécution immédiate avec `preview: false` ou `preview=False`, interceptez l’exception dans l’application. Si l’écriture a pu réussir, vérifiez l’opération initiale avant de réessayer.

## Vérifier l’approbation indépendamment de l’identifiant de l’opération

Avant la mise à niveau, repérez les gestionnaires qui considèrent que `actionId` ou `action_id` suffit à prouver l’approbation. Vérifiez aussi la `revision` approuvée, puis contrôlez de nouveau les droits et les conditions avant d’écrire. Conservez ensemble la révision et l’identifiant issus d’une même approbation. En Python, déclarez les deux paramètres ou omettez-les tous les deux. Pour les gestionnaires qui autorisent l’exécution immédiate, donnez-leur la valeur par défaut `None`.

| Exécution | Identifiant d’action fourni par le SDK | Révision fournie par le SDK |
| --- | --- | --- |
| Proposition approuvée | Identifiant de la proposition examinée | Révision approuvée |
| Immédiate via un agent ou MCP | Identifiant de l’opération enregistrée | Absente |
| Appel direct de la fonction avec exécution immédiate | Absent | Absente |

Stockez les reçus par périmètre de l’appelant et identifiant d’opération. Si une réponse se perd, restaurez le fil avec le SDK côté hôte. Un résultat `outcome_unknown` contient désormais l’identifiant enregistré. Ajoutez `actionId` aux simulations TypeScript de ce résultat du SDK. HTTP et SSE omettent toujours l’identifiant pour cet état. [Vérifiez l’écriture initiale](reference/errors.md#when-the-outcome-is-unknown) avant de réessayer. Pour les anciennes écritures immédiates, utilisez la clé initiale de l’application si le service n’a jamais reçu l’identifiant du SDK.
