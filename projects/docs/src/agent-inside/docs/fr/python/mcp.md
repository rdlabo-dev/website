---
title: "Serveur MCP · Python"
sourceRevision: 21ca9c69da2c82090bf0450504ccf06aea626911bce22c40760e5653d2d9c432
---

Un client MCP peut découvrir et appeler [l’outil `tables`](README.md#read) sans passer par votre agent de chat. Il exécute sa propre boucle. Le serveur n’a besoin d’aucun modèle.

```sh
python -m pip install "agent-inside[mcp]==0.3.0"
```

## create_mcp_server

Passez les outils à exposer. La recherche publique `tables` définit `enabled=True`. Si vous omettez `enabled`, l’enregistrement échoue.

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

### ASGI

Pour un test local, définissez `allowed_hosts=["127.0.0.1:8000"]` et enregistrez l’outil et l’application dans `restaurant.py`. Après installation d’Uvicorn, exécutez `python -m uvicorn restaurant:app`. Connectez le client à `http://127.0.0.1:8000/mcp`.

En production, utilisez le nom d’hôte réel. Pour les outils privés, fournissez un rappel `context` qui identifie l’appelant authentifié à chaque requête.

Pour vérifier les appelants, voir [Autorisation MCP](../guides/authorization.md).

### Ce que voit le client

Dans la liste des outils, le client voit `tables` avec un argument entier `guests`. Dans cet exemple, un appel avec `{"guests": 6}` renvoie un seul créneau, `20:00`. Un client qui négocie la version MCP 2026-07-28 reçoit `["20:00"]` sous forme de contenu structuré. Les anciens clients reçoivent `{"result":["20:00"]}`.

## Ajouter des outils à un serveur existant

Enregistrez les outils avant de connecter le transport. L’hôte gère l’authentification, les limites de débit, la vérification des origines, les ressources et les prompts.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=tools, context=resolve_guest)
```

Passez un `Server` de bas niveau du SDK. Avec un transport local, le rappel de contexte peut ne recevoir aucune requête. L’enregistrement installe les gestionnaires de liste et d’appel et refuse un serveur qui gère déjà des outils. Pour les actions, fournissez `storage` et `approve` et utilisez la version du contrat comme version du serveur.

Pour les paramètres `x-mcp-header`, laissez `Server.get_tool_input_schema` non défini afin que le SDK recherche le schéma parmi les outils visibles par l’appelant.

## Approuver une modification dans l’hôte

Utilisez les mêmes [outils de réservation](drafts.md#define-an-action), le même stockage et la même version pour MCP et la reprise. L’interface de confirmation doit enregistrer l’identifiant du fil avant d’attendre la décision de l’utilisateur authentifié.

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

Si l’offre est en attente, affichez-la de nouveau. Si le résultat est incertain, [vérifiez l’opération d’origine](../concepts/recovery.md#restore-the-operation).

[Référence Python](../api/python.md#create_mcp_server) · [Tests d’enregistrement](../../test/mcp_read.py)
