---
title: "Référence de l’API des outils (Python)"
sourceRevision: 3deb1f6388c55adc9d1e56ab7df70102273f83d92a0a2e5e2f9e06d244250fbe
---

## Définition d’un outil

### Identifier un outil avec `id`

Par exemple, `booking.get` désigne la même opération d’une requête à l’autre. L’identifiant est facultatif pour une consultation et obligatoire pour un outil demandant une approbation. Le modèle et le client MCP utilisent le nom de la fonction pour l’appel.

### Expliquer dans la docstring quand appeler l’outil

Précisez « par identifiant » pour aider les modèles et clients MCP à distinguer la consultation d’une réservation d’une recherche de disponibilités. Pour les prix, indiquez la devise ou l’unité.

### Contrôler l’accès avec `enabled` et `context`

Le SDK passe le `context` de l’application à `enabled` avant la consultation. Si la vérification renvoie `False`, l’appel lève `PermissionError`. Déclarez `context` après `*` pour le séparer des arguments du modèle. Déduisez les droits de la requête authentifiée et contrôlez à nouveau l’accès dans votre service.

Omettez `enabled` pour autoriser par défaut les appels directs et le chat. Agent Inside exige une règle d’accès explicite avant d’exposer un outil aux clients MCP externes. Sans elle, la création du serveur échoue même pour une lecture.

| `enabled` | Lecture directe | Chat | MCP |
| --- | --- | --- | --- |
| Omis | Autorisée | Disponible | Échec de l’enregistrement |
| `True` | Autorisée | Disponible | Disponible |
| `False` | Refusée | Masqué | Masqué |
| Prédicat | Autorisée si vrai | Visible si vrai | Visible si vrai |

Utilisez `enabled=True` pour les données publiques. Pour les données privées, conservez le contrôle des droits même si l’application masque le bouton correspondant.

### Définir les entrées par les annotations des paramètres

Le SDK vérifie les arguments selon les types annotés avant d’exécuter la fonction. Le modèle voit `booking_id` comme une chaîne obligatoire. Cela l’aide à placer « B42 » dans le bon champ lorsqu’il propose un appel.

### Définir le résultat public par une annotation de retour

Pour une lecture, la description de l’outil comprend le schéma de retour. Le SDK omet les schémas génériques comme `Any` qui n’ajoutent ni contrainte ni description. La présence de `guests` et `total` aide le modèle à choisir cet outil pour une question sur le nombre de convives ou le prix. Incluez uniquement les champs que l’appelant a le droit de consulter.

Pour une action, le modèle voit la description et le schéma d’entrée. Le SDK exclut le schéma de retour de la requête au modèle et l’utilise pour valider le résultat après l’exécution de la fonction.

### Exécuter l’opération dans le corps de la fonction

Dans votre application, `find_booking` doit rechercher l’identifiant parmi les réservations accessibles au client. Une lecture synchrone renvoie directement une valeur. Utilisez `await` pour une lecture asynchrone.

### Nom de fonction, `id` et `action_id`

| Identifiant | Exemple | Rôle |
| --- | --- | --- |
| Nom de fonction | `update_booking` | Nom appelé par un modèle ou un client MCP. |
| `id` | `"booking.update"` | Identifiant stable de l’outil. Obligatoire pour les actions, facultatif pour les lectures. |
| `action_id` | `result.action_id` | Identifie une opération. Pour les décisions, utilisez l’identifiant que l’utilisateur a examiné. |

Conservez le nom et l’identifiant lors de la reprise d’une conversation. Les agents et serveurs MCP refusent les identifiants en double, y compris ceux des consultations.

## Options et appels

### Options de `@tool()` et annotations de fonction

| Définition | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `id` | string | Actions | Aucune | Identifiant stable, unique dans un registre. |
| Docstring | str | Chat et MCP | Aucune | Indiquer quand appeler l’outil. |
| `enabled` | Booléen ou prédicat | MCP | [Selon l’appelant](#check-access-with-enabled-and-context) | Vérifier le contexte de l’appelant actuel. |
| Annotations des paramètres | Types Python | Entrées | — | Valider les arguments. Définir des valeurs par défaut pour les paramètres facultatifs. |
| Annotation de retour | Type Python | Oui | — | Valider le résultat public. |
| `preview` | Fonction | Actions | Aucune étape d’approbation | Calcule une [proposition](../python/approval.md#ask-for-approval-before-running-a-tool) sans écrire. |

Passez `id`, `enabled` et `preview` au décorateur. La docstring et les annotations de la fonction fournissent la description et les schémas. Examinez le modèle d’entrée avec `inputs`. Voir la [référence Python](../reference/python.md#tool).

### Arguments de `preview` et de la fonction de l’outil

L’aperçu reçoit les entrées nommées et `context`. Si vous utilisez les paramètres injectés `context`, `revision` et `action_id`, exigez qu’ils soient passés par mot-clé. Déclarez à la fois `revision` et `action_id` ou omettez les deux. Les écritures approuvées reçoivent les deux valeurs. Les écritures immédiates via un agent ou MCP reçoivent uniquement `action_id` s’il est déclaré. Les appels directs à exécution immédiate ne reçoivent ni l’une ni l’autre. Un identifiant seul ne prouve pas l’approbation. Le SDK vérifie à l’exécution si des paramètres d’approbation obligatoires empêchent l’exécution immédiate.

### Options des appels directs

Passez les paramètres de contrôle des actions par nom. Activez DEBUG sur le journaliseur `agent_inside.tools` pour suivre les lectures et actions directes. Les gestionnaires asynchrones utilisent l’annulation des tâches Python.

| Argument | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `context` | Défini par l’application | Au besoin | Aucune | Permissions et services actuels. |
| `storage` | [Stockage des fils](../python/storage.md) | Proposition, décision et restauration | Aucune | Limiter à l’appelant et à la ressource. |
| `version` | string | Non | `id` de l’outil | Version du contrat des actions enregistrées. |
| `preview` | Booléen | Non | `True` | Demander l’approbation d’une nouvelle proposition. |
| `approval_timeout_ms` | Entier | Non | 900000 | Durée de validité positive en millisecondes par proposition. |
| `action_id` | string | Décision | — | Identifie la proposition en attente. |
| `action` | string | Décision | — | `approve` ou `reject`. |

### Arguments et valeurs de retour des appels directs

Attendez toujours la fin de l’exécution des actions. Les vérificateurs de types contrôlent les options de stockage et de décision et déduisent le type de retour de `preview`. Le SDK vérifie à l’exécution les entrées métier de l’action et le contexte requis. Utilisez le `context` authentifié actuel et le même périmètre de `storage` pour la proposition enregistrée, la décision et la restauration.

#### Consulter une réservation

`get_booking("B42", context=context, storage=storage)` renvoie la réservation validée. Les lectures acceptent `context` s’il est déclaré et conservent le mode d’appel synchrone ou asynchrone d’origine. Une lecture directe ignore l’argument facultatif `storage` sauf si la fonction le déclare comme entrée. Omettez `storage` si vous ne l’utilisez pas pour permettre aux vérificateurs de types de contrôler les arguments d’origine et le `context` requis. En Python, `ParamSpec` ne peut pas ajouter un argument exclusivement nommé à une signature quelconque. Même avec `storage=` en plus, le SDK valide les entrées et exige tout `context` déclaré obligatoire à l’exécution.

#### Demander une approbation

`await update_booking(4, context=context, storage=storage)` renvoie un [Result](python-agent.md#result). Affichez la proposition si le statut vaut `pending`. Envoyez des arguments JSON. Les validateurs peuvent produire des modèles Pydantic, des dates, des dates avec heure et des décimaux finis.

#### Approuver ou refuser

`await update_booking(action_id=action_id, action="approve", context=context, storage=storage)` renvoie un [Result](python-agent.md#result). Omettez les arguments d’origine. Utilisez `"reject"` pour refuser. Un nouveau résultat `pending` exige une nouvelle décision. Seul `executed` confirme l’écriture.

#### Restaurer

`await update_booking.restore(thread_id, context=context, storage=storage)` prend l’identifiant du fil en premier argument et renvoie le résultat enregistré ou `None` en l’absence d’opération en cours.

#### Exécuter immédiatement

Le rappel `preview` calcule la proposition. Seul le code de confiance de l’hôte peut passer `preview=False` pour sauter l’approbation si l’application autorise l’exécution immédiate. Donnez des valeurs par défaut à `revision` et `action_id` et gérez leur absence. Omettez `version` et `approval_timeout_ms`. L’appel renvoie la sortie validée. Si le gestionnaire lève `VersionConflictError`, interceptez l’exception dans l’application. Pour une récupération durable, utilisez l’[approbation avec stockage](../python/approval.md).

### Schémas

Pour les enregistrements, un [TypedDict](../../test/tools.py) permet d’exposer les créneaux et les tarifs disponibles tout en excluant les notes privées.

Le SDK conserve les contraintes `Annotated`, validateurs et sérialiseurs Pydantic. Les appels Python directs utilisent les noms des paramètres et renvoient des valeurs Python validées. Les appelants agent et MCP utilisent les alias d’entrée du schéma et reçoivent des résultats sérialisés. Les validateurs et fabriques de valeurs par défaut doivent rester sans effets de bord car le SDK peut répéter la validation pendant l’approbation.

Utilisez pour chaque alias d’entrée une chaîne unique non vide et non composée uniquement d’espaces. Par exemple, `quantity: Annotated[int, Field(validation_alias="units")]` accepte `quantity=2` en Python et `{"units": 2}` via MCP. Le processus d’approbation enregistre le JSON d’origine et le valide à nouveau lors de l’approbation de la proposition. Les chemins et choix d’alias ne sont pas pris en charge.

Par défaut, les modèles d’entrée Pydantic imbriqués refusent les clés inattendues. Ainsi, une faute de frappe dans la clé du nombre de convives ne peut pas entraîner l’utilisation silencieuse du nombre par défaut. Le SDK respecte toute valeur de `extra` définie explicitement sur le modèle imbriqué. Le filtrage des sorties est indépendant de cette vérification des entrées.

Dans `OnErrorOmit` ou dans un mécanisme qui fournit une valeur par défaut en cas d’erreur de validation, le SDK conserve les règles du modèle concernant les champs supplémentaires. Une erreur de validation ajoutée à ce stade pourrait faire disparaître une réservation valide d’une liste sans avertissement. Lorsque vous remplacez une liste entière, évitez d’omettre les entrées invalides. Avec `request_input`, MCP vérifie toujours le schéma annoncé avant de demander une saisie et peut refuser une requête contenant des champs supplémentaires.

Pour les montants exacts, passez une chaîne décimale à un paramètre de type `Decimal`. Le SDK refuse les entrées numériques dont l’arrondi varie lors de la conversion depuis JSON, y compris les arguments fournis par un client MCP ou un modèle personnalisé.

Gardez le paramètre `context` de l’appelant accessible uniquement par mot-clé. Le SDK le fournit séparément des arguments du modèle.
