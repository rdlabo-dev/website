---
title: "Serveur MCP · Python"
sourceRevision: 82abab9683a4dbad93a1eec086bfaf342ae63343b92ab7e9ee05097a015a036a
---

Exposez les [outils activés](README.md#context-and-permissions) à un client MCP. Le client exécute sa propre boucle. Le serveur n’a besoin d’aucun modèle.

`python -m pip install "agent-inside[mcp]==0.3.0"`

## create_mcp_server

Pour un outil public `tables` de l’application, remplacez `example.org` par votre hôte et montez `app` comme application ASGI.

```python
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("restaurant", version="1", tools=[tables], allowed_hosts=["example.org"])
```

[Authentifiez les requêtes](../guides/authorization.md) et, pour les outils privés, fournissez un contexte à jour via le rappel `context`.

## Ajouter des outils à un serveur existant

Enregistrez les outils avant de connecter un transport. L’hôte gère l’authentification, la limitation de débit, le contrôle des origines ainsi que les ressources et les prompts éventuels.

Importez `register_tools` depuis `agent_inside.mcp`. Appelez `register_tools(server, tools=tools, context=resolve_guest)` sur un Server de bas niveau du SDK. Le rappel reçoit la requête, qui peut être absente avec un transport local. L’adaptateur prend en charge les deux gestionnaires d’outils et refuse un serveur qui gère déjà des outils. Pour les actions, fournissez `storage` et `approve` et alignez la version du serveur sur celle du contrat.

Voir les [tests d’enregistrement](../../test/mcp_read.py).

Pour les outils avec des paramètres `x-mcp-header`, laissez `Server.get_tool_input_schema` non défini. Le SDK MCP vérifie la requête au regard des outils visibles par l’appelant. Une recherche personnalisée remplacerait ce contrôle.

## Approuver une modification dans l’hôte

Enregistrez l’identifiant du fil avant d’interroger l’utilisateur. Partagez les [outils de réservation](drafts.md#from-a-question-to-a-confirmed-change), le stockage et la version avec l’agent chargé de la reprise des modifications.

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

Après une déconnexion, ne rappelez pas l’outil. Pour la reprise, appelez `await Agent(**options).thread(id=thread_id).restore(context=context)` avec le même propriétaire autorisé.

[Approbation et reprise par l’hôte](../concepts/approval.md#mcp) · [Référence Python](../api/python.md#create_mcp_server)
