---
title: "Python · Démarrage rapide"
sourceRevision: ecb61c360ac6310c377f5416f1cdaaab53889c655244348449a889decafd6b79
---

Définissez un outil une fois, puis appelez-le directement, depuis un agent de chat ou via un serveur MCP. Les trois utilisent le même contrôle d’accès et les mêmes règles d’approbation.

## 1. Créer un outil

`@tool()` rend une fonction Python accessible aux agents et clients MCP. Le SDK vérifie les arguments et le résultat grâce aux annotations des paramètres et du retour.

Ici, un restaurant facture `$50` par convive. L’exemple fait passer une réservation en mémoire de deux à quatre personnes sans modèle ni clé d’API.

```sh
python -m pip install agent-inside
```

<!-- quickstart python -->

```python
from agent_inside import tool

booking = {"guests": 2}

def total(guests: int) -> int:
    return guests * 50

@tool(
    id="booking.update",
)
def update_booking(guests: int) -> str:
    """Change the number of guests on my booking."""
    booking["guests"] = guests
    return f"${total(guests)}"

result = update_booking(4)
print(result)  # $200
```

L’appel à `update_booking` modifie immédiatement la réservation et renvoie `$200`. Les deux étapes suivantes ajoutent un contrôle d’accès et la possibilité de vérifier le prix.

## 2. Contrôler l’accès avec `enabled`

Utilisez `enabled` pour déterminer qui peut exécuter un outil. À l’appel, votre application peut transmettre l’identifiant ou les droits de l’utilisateur connecté dans `context`. Le SDK appelle `enabled` avec ce contexte.

```diff
  @tool(
      id="booking.update",
+     enabled=lambda guest: guest.can_change,
  )
- def update_booking(guests: int) -> str:
+ def update_booking(guests: int, *, context) -> str:
```

Renvoyez `True` pour autoriser l’appel ou `False` pour le refuser. Ici, l’application a déjà vérifié le droit du client et l’a enregistré dans `context.can_change`.

```diff
- result = update_booking(4)
+ result = update_booking(4, context=context)
```

Si `can_change` vaut `False`, l’appel direct lève `PermissionError: Access denied` avant toute modification de la réservation.

## 3. Prévisualiser la modification

Un client autorisé à modifier une réservation peut vouloir vérifier le prix. Ajoutez `preview` pour attendre son approbation avant la modification.

```diff
+ def preview(guests, *, context):
+     return {
+         "revision": str(booking["guests"]),
+         "summary": "Change my booking?",
+         "changes": {"guests": guests, "total": total(guests)},
+     }

  @tool(
      id="booking.update",
      enabled=lambda guest: guest.can_change,
+     preview=preview,
  )
```

Renvoyez un bref `summary` et les `changes` proposés pour examen par le client. Le SDK détecte les modifications de la réservation avec la `revision` privée. Ici, seul le nombre de convives peut changer. Chaque exemple ci-dessous part de la réservation initiale pour deux.

| | Actuel | Proposé |
| --- | ---: | ---: |
| Convives | 2 | 4 |
| Total | $100 | $200 |

Pour une réservation réelle, incluez dans la révision toutes les conditions qui influent sur l’offre. [Revérifiez-la à l’enregistrement](approval.md#define-an-action) et écrivez au plus une fois par identifiant d’action.

## 4. Appeler l’outil directement

Un formulaire peut passer directement le nombre de convives à `update_booking`. Avec `preview` activé, le SDK utilise un [`storage` limité à ce client](approval.md#thread-storage) pour conserver l’offre jusqu’à la décision du client.

```python
result = await update_booking(4, context=context, storage=storage)
```

Si `result.status` vaut `pending`, la réservation reste pour deux. Affichez `result.summary`, `result.changes`, les avertissements éventuels et l’échéance. Si le client choisit Approuver, renvoyez l’`action_id` de l’offre affichée à la même fonction.

```python
result = await update_booking(
    action_id=result.action_id, action="approve", context=context, storage=storage
)
```

Utilisez `reject` si le client refuse. Si `result.status` vaut à nouveau `pending`, affichez la nouvelle offre et attendez une nouvelle décision avec son nouvel `action_id`. Seul `executed` confirme la modification.

## 5. Utiliser l’outil dans le chat

Enregistrez `update_booking` dans `tools` pour que le [modèle de chat](agent.md) puisse proposer un nombre de convives à partir d’un message. Votre application fournit toujours `context` et `storage`. Gardez la même `version` pour rouvrir les offres enregistrées.

```python
from agent_inside import Agent

agent = Agent(model, tools=[update_booking], version="booking-v1")
result = await agent.run("Change my booking to four.", context=context, storage=storage)
```

[Essayez dans le Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/?demo=restaurant&scenario=reapproval&sdk=py). Choisissez Approuver pour l’offre à `$200`. La démo porte le prix à `$220` juste avant que le SDK revérifie l’offre.

L’outil et ses arguments restent identiques. Le nouveau prix exige une approbation car le client a accepté `$200`. Le compteur d’écritures reste à 0 jusqu’à ce que le client choisisse Approuver $220.

## 6. Exposer l’outil via MCP

Enregistrez le même outil sur un [serveur MCP](mcp.md#approve-a-change-in-the-host) pour qu’un client MCP puisse demander une modification de réservation. Le client MCP fournit le nombre de convives. Votre application garde le contrôle de l’approbation.

```python
from agent_inside.mcp import create_mcp_server

server = create_mcp_server(
    "restaurant", version="booking-v1", tools=[update_booking],
    storage=storage_for, approve=confirm_booking_change,
    context=authenticated_guest, allowed_hosts=["example.org"],
)
```

Votre application fournit les rappels. `authenticated_guest` identifie l’appelant, `storage_for` sélectionne son stockage et `confirm_booking_change` demande au client d’approuver ou de refuser.

[Options des outils](tools.md) · [Approbation et stockage](approval.md) · [Environnements d’exécution pris en charge](../README.md#runtime-support)
