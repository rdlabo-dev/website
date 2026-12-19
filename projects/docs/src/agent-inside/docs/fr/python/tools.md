---
title: "Enregistrer des fonctions typées"
sourceRevision: deb761ee80419a1d375f8f49e7ae23896f345924c1c8be7069d25cf6fe021901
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

Utilisez une seule liste pour tous les rôles, par exemple `tools=[tables, edit, update]`. Les fonctions ordinaires sont des lectures. Si vous migrez une liste d’écritures ou de brouillons, marquez chaque fonction avec `@tool(kind=ToolKind.ACTION)` ou `@tool(kind=ToolKind.PROPOSAL)` avant de l’enregistrer.

Passez `tools=[tables]` à `Agent` ou [exposez la même recherche via MCP](mcp.md). La docstring décrit la recherche, les types des paramètres définissent les entrées et le type de retour définit le résultat public. N’enregistrez que les fonctions auxquelles l’appelant a accès. Les noms doivent être uniques.

## Dates dans les outils portables

Utilisez la même date ISO précise pour le chat et MCP. Pour « demain », passez à chaque tour la date d’activité de l’établissement sélectionné à partir de l’état de confiance de l’application.

```python
result = await thread.run(
    "How many bookings tomorrow?",
    instructions="Business date: 2026-12-19 (Saturday). Weeks start Monday.",
)
```

La recherche attendue est `2026-12-20`. Une annotation `str` ne valide pas les dates à elle seule. Vérifiez la valeur ISO et les règles métier dans l’application. À la reprise d’une lecture, fournissez à nouveau la date d’activité initiale, même après minuit. Pour une modification, indiquez la date précise dans l’aperçu.

## Prévisualiser une modification

Utilisez la même fonction d’aperçu pour un devis et pour une approbation. L’action déclare les entrées. Le paramètre `context`, à passer uniquement par mot-clé, reçoit les services privés de l’hôte. Réservez ce nom aux données de confiance. Avant la mise à niveau, renommez tout paramètre métier existant appelé `context` qui se passe uniquement par mot-clé.

```python
from agent_inside import Agent, ToolKind, tool

def quote(guests, *, context):
    return context.booking.preview(guests)

@tool(kind=ToolKind.ACTION, enabled=lambda ctx: ctx.can_edit, preview=quote)
def update(guests: int, *, context, expected_version):
    """Change the number of guests."""
    return context.booking.commit(guests, expected_version, context.operation_id)

def build_agent(model, approve):
    return Agent(model, tools=[update], contract_version="1", approve=approve)
```

Pour « Combien coûteraient quatre places ? », appelez `await agent.run(question, context=ctx)`. Le chat propose `preview_update` sous le contrôle d’accès de l’action. Cette lecture renvoie un résumé, les modifications et les avertissements éventuels. La révision reste privée. Un devis ne crée pas d’approbation en attente. L’aperçu doit rester sans effet de bord et sans pagination. Renvoyez directement le contenu à afficher. Un aperçu public ne peut pas utiliser `to_model_output`, car cela modifierait le devis sans changer l’affichage de l’approbation.

La lecture du chat hérite du contrôle d’accès de l’action. Ne renvoyez que les champs visibles par l’appelant et le modèle. Pour une estimation indépendante, définissez une lecture avec son propre contrôle d’accès et partagez la fonction de tarification avec l’action. Le chat limite les noms automatiques à 64 caractères et refuse les doublons.

L’autorisation d’appliquer la modification est distincte. Utilisez `@tool(kind=ToolKind.READ, enabled=...)`, `@tool(kind=ToolKind.ACTION, enabled=...)` ou `@tool(kind=ToolKind.PROPOSAL, enabled=...)` pour les contrôles applicatifs. Passez un booléen ou un prédicat synchrone ou asynchrone recevant le contexte privé. Les fonctions ordinaires restent disponibles. Si les outils disponibles changent, créez un nouveau fil. Modifiez la portée du fil lorsque les mêmes outils exposent des enregistrements différents.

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

Comparez les [recherches de stock](examples.md#inspect-a-lookup) dans le Playground.

## Sélectionner les champs publics

Si votre fonction renvoie des champs privés, appliquez une projection au résultat avant de le valider, de le paginer ou de le communiquer au chat et à MCP. L’annotation de retour de la projection décrit le résultat public.

```python
from agent_inside import ToolKind, tool

def public_names(rows) -> list[str]:
    return [row["name"] for row in rows]

@tool(kind=ToolKind.READ, to_model_output=public_names, paginate=True)
def inventory(*, context):
    """List wines in the current shop."""
    return context.shop.inventory()
```

Dans votre application, un appel à `inventory` renvoie toujours les lignes d’origine. Avec la pagination, un premier résultat de petite taille reste inchangé. Pour un résultat plus volumineux, récupérez les extraits de texte JSON via `nextCursor` avec les mêmes filtres. Si `restarted` est vrai, supprimez les extraits précédents. Une page seule ne permet pas de déterminer le total. Chaque appel vérifie à nouveau les droits et lit les données actuelles. Pour un curseur natif, omettez `paginate`. Une action peut sélectionner une chaîne publique pour le reçu avec `@tool(kind=ToolKind.ACTION, to_model_output=...)`. Si l’action utilise une projection, une fois l’opération terminée, `journal.reconcile` doit renvoyer sous `text` le reçu brut de même structure. Les deux chemins appliquent la même projection. Sans projection, le rapprochement doit renvoyer du texte public.

## Préparer une modification

```python
from agent_inside import Agent, ToolKind, tool

@tool(kind=ToolKind.PROPOSAL)
def edit(guests: int):
    """Propose a party size for the user to review."""

def draft_agent(model):
    return Agent(model, tools=[edit])
```

Après examen, la proposition est disponible dans `result.proposal` avec `name` et `args`. La fonction décrit le formulaire et n’est jamais exécutée. Affichez le brouillon dans votre application. L’écriture exige toujours sa propre autorisation et sa propre approbation.
