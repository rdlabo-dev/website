---
title: "Enregistrer des fonctions typées"
sourceRevision: 94c5e142a2098e237d4f3883ac86a31aada759c453979b365d25ea6d78578058
---

## Rechercher des tables disponibles

Utilisez l’établissement auquel le client a accès pour cette requête. Le modèle fournit le nombre de convives. Votre application choisit le restaurant à interroger.

```python
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected at least one guest")
    return venue.find_tables(guests)
```

Passez `tools=[tables]` à `Agent` ou [exposez la même recherche via MCP](mcp.md). La docstring décrit la recherche, les types des paramètres définissent les entrées et le type de retour définit le résultat public. N’enregistrez que les fonctions auxquelles l’appelant a accès. Les noms doivent être uniques.

## Prévisualiser une modification

Utilisez la même fonction d’aperçu pour un devis et pour une approbation. L’action déclare les entrées. Le paramètre `context`, à passer uniquement par mot-clé, reçoit les services privés de l’hôte. Réservez ce nom aux données de confiance. Avant la mise à niveau, renommez tout paramètre métier existant appelé `context` qui se passe uniquement par mot-clé.

```python
from agent_inside import Agent, action

def quote(guests, *, context):
    return context.booking.preview(guests)

@action(preview=quote, preview_enabled=lambda ctx: ctx.can_view)
def update(guests: int, *, context, expected_version):
    """Change the number of guests."""
    return context.booking.commit(guests, expected_version, context.operation_id)

def build_agent(model, approve):
    return Agent(model, actions=[update], contract_version="1", approve=approve,
                 enabled=lambda name, ctx: ctx.can_edit if name == "update" else ctx.can_view)
```

Pour « Combien coûteraient quatre places ? », appelez `await agent.run(question, context=ctx)`. La lecture disponible, `preview_update`, renvoie un résumé, les modifications et les avertissements éventuels. Elle ne peut pas consommer d’approbation. La fonction d’aperçu doit être sans effet de bord et ne renvoyer que les champs publics et une révision privée. Omettez `preview_enabled` pour garder tout l’aperçu privé.

Pour « Passez à trois places », ajoutez `operation=ctx.operation_id` et `journal=ctx.journal`. C’est seulement alors que l’action versionnée peut être proposée. L’hôte vérifie à nouveau le propriétaire, la version et l’idempotence dans la même transaction. Voir [Approbation et reprise](confirmation.md) et [Actions MCP](mcp.md#offer-a-change).

## Définir les entrées

Utilisez des paramètres nommés. Le SDK accepte `str`, `bool`, les entiers représentables exactement dans la plage sûre, les valeurs `Literal` d’un seul type, les listes et les objets `TypedDict` non récursifs. Un paramètre acceptant une valeur nulle, comme `sku: str | None`, reste obligatoire. Donnez-lui la valeur par défaut `None` pour permettre son omission. Vérifiez les règles métier dans le gestionnaire.

## Valider le résultat d’une lecture

Les résultats acceptent les types d’entrée, les mesures finies de type `float` et les collections de valeurs publiques `dict[str, T]`. Par exemple, `-> list[str]` vérifie chaque horaire renvoyé par `tables`. Déclarez les champs publics dans un `TypedDict` et sélectionnez-les dans la fonction. Tout champ inattendu fait échouer la validation avant la transmission au modèle ou à MCP. Le chat lève une exception `ValueError` et MCP renvoie une erreur d’outil.

Avant de partager une fonction existante, vérifiez toute l’annotation de retour. Les clients MCP voient les noms de tous les champs déclarés, même facultatifs, et chaque choix de `Literal`, même si aucun enregistrement ne correspond. Utilisez un type public dédié si un enregistrement interne contient des champs privés.

```python
from typing import TypedDict

class PublicStock(TypedDict):
    available: int
    price: float

def stock(sku: str) -> PublicStock:
    """Check availability and price."""
    row = inventory.get(sku)
    return {"available": row.available, "price": row.price}
```

Pour un enregistrement de structure fixe précédemment annoté `dict` ou `dict[str, Any]`, déclarez les champs publics comme ci-dessus. Pour une collection de quantités par magasin, par exemple, n’utilisez `dict[str, int]` que si chaque clé et chaque quantité peuvent être divulguées. Une annotation non prise en charge peut empêcher le chargement de tout le catalogue MCP.

Une fonction sans paramètres n’accepte qu’un ensemble vide d’arguments. Sans annotation de retour, le comportement existant des résultats JSON est conservé. Une annotation non prise en charge lève `TypeError` à l’enregistrement de la lecture. Les reçus d’action conservent leur propre [contrat d’approbation](confirmation.md).

En présence de plusieurs lectures dont au moins un résultat est annoté, l’évaluateur intégré de Chat Completions peut voir des signatures comme `tables(guests) -> string[]`. Seules les lectures proposées à cette étape comptent. Les deux SDK omettent le résumé entier au-delà de 4 096 unités de code UTF-16.

## Lire une base de données

Passez une connexion SQLite autorisée et un [modèle](providers/README.md) à `ask_stock`.

```python
from agent_inside import Agent

async def ask_stock(db, model, question):
    def stock(sku: str) -> int:
        """Count bottles on hand for one SKU."""
        row = db.execute(
            "SELECT coalesce(sum(quantity), 0) FROM inventory WHERE sku = ?",
            (sku,),
        ).fetchone()
        return row[0]

    result = await Agent(model=model, tools=[stock]).run(question)
    if result.finish_reason != "completed":
        raise RuntimeError(result.finish_reason)
    return result.text
```

Utilisez des gestionnaires asynchrones pour les entrées-sorties réseau. Les gestionnaires synchrones s’exécutent directement sur le fil courant. Renvoyez des valeurs compatibles JSON et copiez les tampons modifiables avant de les renvoyer.

[Exécutez l’exemple de stock SQLite](examples.md) pour observer deux lectures en un tour.

## Sélectionner les champs publics

Si votre fonction renvoie des champs privés, appliquez une projection au résultat avant de le valider, de le paginer ou de le communiquer au chat et à MCP. L’annotation de retour de la projection décrit le résultat public.

```python
from agent_inside import read

def public_names(rows) -> list[str]:
    return [row["name"] for row in rows]

@read(to_model_output=public_names, paginate=True)
def inventory(*, context):
    """List wines in the current shop."""
    return context.shop.inventory()
```

Dans votre application, un appel à `inventory` renvoie toujours les lignes d’origine. Avec la pagination, un premier résultat de petite taille reste inchangé. Pour un résultat plus volumineux, récupérez les extraits de texte JSON via `nextCursor` avec les mêmes filtres. Si `restarted` est vrai, supprimez les extraits précédents. Une page seule ne permet pas de déterminer le total. Chaque appel vérifie à nouveau les droits et lit les données actuelles. Pour un curseur natif, omettez `paginate`. Une action peut sélectionner une chaîne publique pour le reçu avec `@action(to_model_output=...)`. Si l’action utilise une projection, une fois l’opération terminée, `journal.reconcile` doit renvoyer sous `text` le reçu brut de même structure. Les deux chemins appliquent la même projection. Sans projection, le rapprochement doit renvoyer du texte public.

## Préparer une modification

```python
from agent_inside import Agent

def edit(guests: int):
    """Propose a party size for the user to review."""

def draft_agent(model):
    return Agent(model, proposals=[edit])
```

Après examen, la proposition est disponible dans `result.proposal` avec `name` et `args`. La fonction décrit le formulaire et n’est jamais exécutée. Affichez le brouillon dans votre application. L’écriture exige toujours sa propre autorisation et sa propre approbation.
