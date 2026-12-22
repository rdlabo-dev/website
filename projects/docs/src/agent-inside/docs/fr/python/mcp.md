---
title: "Serveur MCP · Python"
sourceRevision: 88382e200c09f56bfa30dfec94eeca79356fbf08f2ff71b2a7707e6d8dc75030
---

Lancez un serveur local proposant une recherche publique. Le client MCP exécute sa propre boucle, vous n’avez donc besoin ni de modèle ni de clé d’API.

```sh
python -m pip install "agent-inside[mcp]==0.3.0" uvicorn
```

## create_mcp_server

Enregistrez ce code dans `restaurant.py` (Python 3.12 ou ultérieur). MCP exige un réglage explicite de `enabled`.

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Find tables tonight"""
    if guests < 1:
        raise ValueError("Expected a positive guest count")
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server("restaurant", version="1", tools=[tables],
                        allowed_hosts=["127.0.0.1:8000"])
```

```sh
python -m uvicorn restaurant:app --host 127.0.0.1 --port 8000
```

### Ce que voit le client

Dans un autre terminal, appelez `tables` pour six personnes. Vous devriez obtenir uniquement `20:00`.

```sh
curl -sS http://127.0.0.1:8000/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"tables","arguments":{"guests":6}}}'
```

Dans un client Streamable HTTP, connectez-vous à `http://127.0.0.1:8000/mcp` et listez les outils. Pour cet appel, MCP 2026-07-28 renvoie `["20:00"]` comme contenu structuré. Les anciens clients et la requête ci-dessus reçoivent `{"result":["20:00"]}`.

### ASGI

En production, utilisez l’hôte réel. Pour les outils privés, fournissez une fonction de rappel `context`.

## Partager les droits entre appelants

Réutilisez `tool` et `create_mcp_server` ci-dessus. L’appel au chat utilise votre modèle configuré et peut entraîner des frais. Le client de l’exemple peut consulter la réservation de 19 h. Dans votre application, identifiez le client à partir de la [requête authentifiée](../guides/authorization.md) et revérifiez ses droits dans le service.

```python
from types import SimpleNamespace
from agent_inside import Agent

@tool(enabled=lambda guest: guest.can_view)
def booking(*, context) -> str:
    """Read my booking time"""
    return context.time

tools = [booking]
guest = SimpleNamespace(can_view=True, time="19:00")
time = booking(context=guest)

async def ask(model, guest):
    return await Agent(model, tools=tools).run("When is my booking?", context=guest)

private_app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda request: request.state.guest)
```

Appelez `await ask(model, guest)` tant que le client du modèle est ouvert. Pour MCP, le middleware d’authentification doit définir `request.state.guest` à chaque requête.

Si l’accès est refusé, l’appel direct échoue et l’outil est masqué dans le chat et dans MCP.

## Ajouter des outils à un serveur existant

Enregistrez les outils avant de connecter le transport. L’hôte gère l’authentification, les limites de débit, la vérification des origines, les ressources et les prompts.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

Passez un `Server` de bas niveau du SDK. Pour les outils privés, fournissez `context=resolve_guest`. Avec un transport local, la fonction de rappel de contexte peut ne recevoir aucune requête. L’enregistrement installe les gestionnaires de liste et d’appel et refuse un serveur qui gère déjà des outils. Pour les actions, fournissez `storage` et `approve` et utilisez la version du contrat comme version du serveur.

Pour les paramètres `x-mcp-header`, laissez `Server.get_tool_input_schema` non défini afin que le SDK recherche le schéma parmi les outils visibles par l’appelant.

## Approuver une modification dans l’hôte

Utilisez les mêmes [outils de réservation](approval.md#define-an-action), le même stockage et la même version pour MCP et la reprise. L’interface de confirmation doit enregistrer l’identifiant du fil avant d’attendre la décision de l’utilisateur authentifié.

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

### Récupérer une réponse perdue

Après une déconnexion, ne répétez pas `tools/call`. Rouvrez le fil enregistré avec la même configuration et le contexte à jour du propriétaire.

```python
from agent_inside import Agent

actions = Agent(**options)
result = await actions.thread(id=thread_id).restore(context=context)
```

Si l’offre est en attente, affichez-la de nouveau. Si le résultat est incertain, [vérifiez l’opération d’origine](../guides/recovery.md#restore-the-operation).

[Référence Python](../reference/python.md#create_mcp_server) · [Tests d’enregistrement](../../test/mcp_read.py)
