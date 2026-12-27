---
title: "Outils (Python)"
sourceRevision: 673c34ae634c1e549daeaae59c8c13d967a931d6bf1cd5834697127a8e20c09a
---

Un outil est une fonction de l’application avec une description et des schémas d’entrée et de sortie. Prenons `tables`, qui vérifie les disponibilités.

```python id=tools-define-tables
from agent_inside import memory_storage, tool
from pydantic import PositiveInt

storage = memory_storage()

@tool(enabled=True)
def tables(guests: PositiveInt) -> list[str]:
    """Check table availability tonight"""
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

Ce guide présente le décorateur `@tool`, les annotations de fonction et les méthodes pour étendre et tester un outil.

## Anatomie d’un outil

Le SDK génère les schémas d’entrée et de sortie à partir des annotations de types. Le paramètre `guests` utilise le type `PositiveInt` de Pydantic pour imposer un entier positif.

| Définition | Rôle | Exemple dans `tables` |
| --- | --- | --- |
| Docstring | Décrire l’outil aux modèles de chat et clients MCP | « Vérifier les disponibilités de ce soir » |
| `enabled` | Définir la disponibilité avec un booléen ou une fonction | `True` autorise tout le monde à vérifier les disponibilités |
| Annotation de paramètre | Valider les arguments avant exécution | Exiger un entier positif pour `guests` |
| Annotation de retour | Valider la valeur de retour | Attendre une liste de chaînes horaires. Une liste vide `[]` est valide si aucune table n’est libre |
| Corps de la fonction | Exécuter l’opération avec les arguments validés | Renvoyer `19:00` et `20:00` pour quatre, seulement `20:00` pour six |

## Étendre un outil

### 1. Réutiliser une fonction existante

Supposons que l’écran de recherche utilise déjà `find_tables`. Dupliquer les règles dans l’outil obligerait à modifier deux endroits à chaque changement d’horaires ou de capacité maximale.

```python id=tools-find-tables
def find_tables(guests: int) -> list[str]:
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
```

Dans `tables`, remplacez la logique de disponibilité par un appel à `find_tables`.

```diff id=tools-reuse-function
-     if guests > 6:
-         return []
-     return ["19:00", "20:00"] if guests <= 4 else ["20:00"]
+     return find_tables(guests)
```

### 2. Transmettre les données de l’application via `context`

« Avez-vous une table pour quatre ce soir ? » indique le nombre de convives. L’application décide si l’utilisateur peut consulter les disponibilités. Passez le nombre à `tables` et les informations de l’utilisateur authentifié séparément via `context`.

Définissez un type `Context` pour l’identifiant et les droits de l’utilisateur connecté. Annotez explicitement `context` pour détecter à la vérification des types les identifiants manquants ou les permissions mal orthographiées.

```python id=tools-context
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

context: Context = Context("U1", "readonly")
```

### 3. Contrôler l’accès avec `enabled`

Si `enabled` vaut `True`, même les utilisateurs avec la permission `none` peuvent consulter les disponibilités. Fournissez une fonction vérifiant le droit de lecture de chacun.

Le SDK transmet le `context` de l’application à la fonction fournie comme `enabled`.

```diff id=tools-restrict-access
- @tool(enabled=True)
+ @tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
  def tables(guests: PositiveInt) -> list[str]:
      """Check table availability tonight"""
      return find_tables(guests)
```

U1 a le droit `readonly`, donc le contrôle renvoie `True`. L’outil appelle `find_tables` et renvoie les horaires disponibles pour quatre.

```python id=tools-call-with-context
times = tables(4, context=context, storage=storage)
print(times)  # ['19:00', '20:00']
```

Avec le droit `none`, le contrôle renvoie `False`. Un appel direct de `tables` lève `PermissionError: Access denied` avant l’exécution de `find_tables`. Un résultat vide `[]` indique une recherche réussie sans table libre.

## Ne renvoyer que les champs publics

Supposons que l’application ait besoin de l’identifiant du fournisseur, alors que les personnes qui consultent le prix d’un vin n’ont besoin que de son nom et de son prix. Gardez la fiche complète dans l’application. Sélectionnez les champs autorisés dans l’outil de lecture avant de transmettre le résultat au chat ou à MCP. Un validateur peut accepter des champs supplémentaires et les laisser en place.

```python id=tools-public-fields
from typing import TypedDict

class Wine(TypedDict):
    id: int
    name: str
    price: int
    supplier_id: str

def find_wine(id: int) -> Wine:
    return {"id": id, "name": "Riesling", "price": 3200, "supplier_id": "internal"}

class PublicWine(TypedDict):
    name: str
    price: int

@tool(enabled=True)
def wine(id: int) -> PublicWine:
    """Look up a wine and its public price in JPY."""
    record = find_wine(id)
    return {"name": record["name"], "price": record["price"]}

print(wine(1))  # {'name': 'Riesling', 'price': 3200}
```

Même lors d’un appel direct, l’outil ne renvoie que ces champs. Appelez la fonction d’origine dans la partie de l’application qui a besoin de la fiche complète et qui est autorisée à la consulter. Excluez les noms, exemples et valeurs par défaut privés du schéma public et de la description. Les clients MCP peuvent lire les résultats structurés même si vous personnalisez le texte affiché.

## Tester un outil

### 1. Tester sans modèle

Appelez `tables` directement pour tester chaque effectif sans modèle ni clé d’API.

```python id=tools-test-availability
from pydantic import ValidationError

assert tables(4, context=context, storage=storage) == ["19:00", "20:00"]
assert tables(6, context=context, storage=storage) == ["20:00"]
assert tables(7, context=context, storage=storage) == []
try:
    tables(0, context=context, storage=storage)
except ValidationError:
    pass
else:
    raise AssertionError("The tool accepted a party size of zero")
```

Pour sept personnes, le résultat est vide car aucune table n’est assez grande. Zéro est invalide, donc le test attend une exception.

### 2. Tester le contrôle d’accès

Le test précédent utilisait le droit `readonly`. Essayez la même demande pour quatre avec tous les droits (`readwrite`) puis sans aucun droit (`none`).

```python id=tools-test-permissions
editor: Context = Context("U1", "readwrite")
denied: Context = Context("U1", "none")

assert tables(4, context=editor, storage=storage) == ["19:00", "20:00"]
try:
    tables(4, context=denied, storage=storage)
except PermissionError:
    pass
else:
    raise AssertionError("The tool allowed a lookup without read access")
```

## Utiliser plusieurs outils

Permettez aux utilisateurs de consulter leurs propres réservations en plus des disponibilités. L’outil de recherche de réservations `get_booking` utilise le même type `Context` que `tables`.

Vérifiez le droit de lecture dans `enabled` et le titulaire de la réservation dans le corps de la fonction. Le paramètre exclusivement nommé `context` transporte les informations de l’utilisateur authentifié et reste hors du schéma d’entrée de l’outil.

```python id=tools-get-booking
from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID"""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}
```

Regroupez les deux fonctions dans `tools`. Le chat et MCP les exposent sous les noms `tables` et `get_booking`.

```python id=tools-collect-tools
tools = [tables, get_booking]
```

Passez `tools` à `Agent` ou `create_mcp_server()` pour enregistrer les deux outils. Cet exemple suppose un modèle de chat nommé `model` et une fonction `authenticated_guest` qui renvoie un `Context` par requête authentifiée.

```python id=tools-register-tools
from agent_inside import Agent
from agent_inside.mcp import create_mcp_server

agent = Agent(model, tools=tools)
app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=authenticated_guest, allowed_hosts=["booking.example.com"],
)
```

Puisque les outils partagent le même type `Context`, il suffit de fournir les informations de l’utilisateur authentifié une fois par requête.

- Pour le chat, passez `context` et `storage` comme arguments nommés à `agent.run()`.
- Pour MCP, la fonction `authenticated_guest` passée comme `context` renvoie les informations de l’utilisateur authentifié à chaque requête.

Avec le droit `readonly`, U1 voit `tables` et `get_booking` dans la réponse MCP `tools/list`. Avec `none`, aucun des deux outils n’apparaît et le modèle de chat ne reçoit ni l’un ni l’autre.

Pour vérifier le parcours complet du chat jusqu’à l’approbation, [testez votre agent hors ligne](../testing.md).

## Résumé

Vous avez réutilisé `find_tables`, validé les entrées et sorties et vérifié les droits par utilisateur. Vous avez testé ces trois comportements sans modèle ni clé d’API.

Chaque outil supplémentaire peut définir son comportement et ses règles d’accès. La même implémentation et les mêmes tests couvrent les appels directs, le chat et MCP.
