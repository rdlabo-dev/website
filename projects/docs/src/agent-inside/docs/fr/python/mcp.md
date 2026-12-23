---
title: "Serveur MCP · Python"
sourceRevision: 0f1f4b6553ce941b23c4f982cb2e82a69945294604e9d17d64b074bb1551df03
---

Lancez un serveur local proposant une recherche publique. Le client MCP exécute sa propre boucle, vous n’avez donc besoin ni de modèle ni de clé d’API.

```sh
python -m pip install "agent-inside[mcp]" uvicorn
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

Passez un `Server` de bas niveau du SDK. Pour les outils privés, fournissez `context=resolve_guest`. Sur un transport local, le rappel de contexte peut ne recevoir aucune requête. L’enregistrement installe les gestionnaires de liste et d’appel et refuse un serveur qui gère déjà des outils. Pour les actions, fournissez une fabrique de stockage limitée à l’appelant et `approve`, et utilisez la version du contrat comme version du serveur.

Pour les paramètres `x-mcp-header`, laissez `Server.get_tool_input_schema` non défini afin que le SDK recherche le schéma parmi les outils visibles par l’appelant.

## Approuver une modification dans l’hôte

Pour MCP et la récupération, utilisez les mêmes [outils de réservation](approval.md#define-an-action), le même stockage délimité et la même version. L’interface de confirmation doit enregistrer l’identifiant de l’outil, la version, l’identifiant du fil et l’identifiant d’action affiché avant d’attendre l’utilisateur authentifié. `storage_for(context)` est l’adaptateur applicatif limité au propriétaire authentifié et à la ressource.

```python
async def approve(*, offer, context):
    return await confirm_in_app(context, offer.thread_id, offer.action_id, offer)

options = dict(tools=booking_tools, version="booking-v1")
app = create_mcp_server(
    "venue",
    **options,
    storage=storage_for,
    approve=approve,
    context=authenticated_guest,
    allowed_hosts=["example.org"],
)
```

Si toutes les modifications exposées par un serveur peuvent s’exécuter immédiatement, définissez `preview=False` à l’enregistrement et omettez `approve`. Conservez la fabrique de stockage délimitée pour suivre les écritures. Les clients ne peuvent pas définir cette option par les arguments de l’outil.

Si les conditions changent pendant l’approbation, MCP demande à l’utilisateur de revoir les nouvelles conditions dans l’application.
La décision initiale ne peut autoriser la nouvelle offre. Le SDK n’appelle le rappel d’approbation qu’une fois par requête.
Rouvrez le fil enregistré comme ci-dessous, affichez la dernière offre et [demandez une nouvelle décision](approval.md)
avec son nouvel identifiant d’action. Ne répétez pas `tools/call`.

### Récupérer une réponse perdue

Limitez le stockage du serveur MCP au propriétaire authentifié et à la ressource. Gardez le même périmètre pour la récupération. Après une déconnexion, ne répétez pas `tools/call`. Rouvrez le fil enregistré avec la même configuration et le contexte actualisé du propriétaire.

```python
access = dict(context=context, storage=storage_for(context), version=options["version"])
result = await update.restore(thread_id, **access)
```

Si l’offre est en attente, réaffichez-la. Après approbation explicite, utilisez `await update(approve=result.action_id, **access)`. En cas de doute sur le résultat, [vérifiez l’opération initiale](../guides/recovery.md#restore-the-operation).

[Référence Python](../reference/python.md#create_mcp_server) · [Tests d’enregistrement](../../test/mcp_read.py)
