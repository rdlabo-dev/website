---
title: "Serveur et client MCP (Python)"
sourceRevision: 59c186044f13c276f8af4f5aebededf864cfe42a112eefa5584740f8e2343abf
---

## Démarrer un serveur local

Testez localement une recherche publique de disponibilités sans modèle ni clé d’API.

```sh
python -m pip install "agent-inside[mcp]"
```

```python
from agent_inside import tool
from agent_inside.mcp import create_mcp_server

@tool(enabled=True)
def tables(guests: int) -> list[str]:
    """Check table availability tonight"""
    if guests < 1:
        raise ValueError("Specify at least one guest")
    if guests > 6:
        return []
    return ["19:00", "20:00"] if guests <= 4 else ["20:00"]

app = create_mcp_server(
    "restaurant", version="1", tools=[tables],
    allowed_hosts=["127.0.0.1:8000"],
)
```

```sh
python -m pip install uvicorn
```

```python
import uvicorn

uvicorn.run(app, host="127.0.0.1", port=8000)
```

## Appeler l’outil

Connectez-vous à `http://127.0.0.1:8000/mcp` avec un client Streamable HTTP. Listez les outils et appelez `tables` avec `{"guests": 4}`. Vous devriez voir `19:00` et `20:00`. Passez à six convives et seul `20:00` reste.

Pour les données privées, [vérifiez l’accès](../python/tools.md#2-pass-app-data-through-context) à chaque requête.

## Ajouter des outils à un serveur existant

Enregistrez la recherche publique auprès d’une instance `Server` existante du SDK MCP avant de connecter le transport.

```python
from agent_inside.mcp import register_tools

register_tools(server, tools=[tables])
```

L’enregistrement installe les gestionnaires de liste et d’appel. Vous ne pouvez pas enregistrer d’outils sur un serveur qui en gère déjà.

Pour les paramètres `x-mcp-header`, laissez `Server.get_tool_input_schema` non défini. Le SDK cherche le schéma parmi les outils visibles de l’appelant.

## Authentifier les requêtes

Sur un serveur privé, [configurez OAuth pour vérifier l’appelant](../python/authorization.md#protect-the-mcp-server-with-oauth) et confiez au service de réservation la vérification du titulaire.

## Approuver les modifications dans l’hôte

[Enregistrez l’action de réservation et recueillez la décision de l’utilisateur](../python/approval.md#request-approval-over-mcp). Conservez la version du serveur et l’identifiant du fil avant d’afficher la proposition.

### Récupérer une réponse perdue

Utilisez la même action et la même version que le serveur. Limitez le stockage à l’utilisateur authentifié et à la réservation. Après déconnexion, rouvrez le fil enregistré avec les mêmes réglages et le contexte actualisé du titulaire. Ne renvoyez pas `tools/call`.

```python
access = dict(context=context, storage=storage_for(context), version=version)
result = await update_booking.restore(thread_id, **access)
```

Si l’approbation est en attente, réaffichez la proposition. Après approbation explicite, appelez `await update_booking(action_id=result.action_id, action="approve", **access)`. Si le résultat reste inconnu, [vérifiez l’opération initiale](../python/approval.md#recover-when-no-response-arrives-after-approval).

[Options du serveur MCP et règles d’accès](../reference/python-mcp.md)
