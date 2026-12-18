---
title: "Partager des outils entre le chat et MCP"
sourceRevision: 6b1281777f63ad3a74e05c5c9d075289329778f71d5bb1a73c516dd6faa109ba
---

Un assistant externe peut vérifier les disponibilités avec la même fonction Python que le chat intégré. L’assistant fournit le modèle. Le serveur utilise le [SDK Python officiel](https://github.com/modelcontextprotocol/python-sdk) pour Streamable HTTP sans état. Pour les mises à jour, [proposez une action versionnée](#offer-a-change). L’application contrôle [l’approbation et la validation de l’écriture](confirmation.md).

## Essayer hors ligne

Utilisez CPython 3.12+ sur Linux (x86_64, arm64), macOS arm64 ou Windows x86_64.

```sh
# A partir de la racine du dépôt avec Rust installé
python -m pip install './sdk/python[mcp]'
python -I examples/python/shared.py
```

Le [exemple](../../examples/python/shared.py) utilise le client officiel MCP en mémoire. Chat et MCP impriment `7 pm or 8 pm`. Aucune prise ou clé API n'est nécessaire. Pour un modèle Chat Completions en direct, installez `[chat,mcp]`.

## Partager une règle d’autorisation

Reliez le lieu à l'appelant authentifié. Utilisez l'adhésion actuelle et les champs d'application du titre de compétence de votre couche d'authentification. Aucune valeur ne provient d'arguments de modèle ou de métadonnées de requête MCP.

```python
from agent_inside import Agent, authorized_tools
from agent_inside.mcp import create_mcp_server

def tools_for(principal):
    def tables(guests: int) -> list[str]:
        """Find tables tonight"""
        if guests < 1:
            raise ValueError("Expected at least one guest")
        return principal.venue.find_tables(guests)

    return authorized_tools({tables: ["tables.read"]},
                            current=principal.permissions, scopes=principal.scopes)

def chat(model, principal):
    return Agent(model, tools=tools_for(principal))

app = create_mcp_server(
    "restaurant", allowed_hosts=["booking.example.com"],
    tools=lambda request: tools_for(request.state.user),
)
```

Exécutez l'application ASGI retournée avec la gestion du cycle de vie activée. Protégez `/mcp` avec votre intergiciel d'authentification. Vérifiez les identifiants et chargez l'utilisateur, le locataire, les permissions et les champs actuels dans `request.state.user` sur chaque demande. Rejeter les demandes non authentifiées avant l’exécution. Pour une application montée, lancez `app.router.lifespan_context(app)` dans la durée de vie des parents.

## Vérifier ce que l’appelant peut voir

- `tools(request)` peut être synchrone ou asynchrone. Renvoyez uniquement des fonctions autorisées sans effet de bord. Une liste vide masque toutes les lectures. Le catalogue est réévalué à chaque énumération et à chaque appel, même par nom.
- `authorized_tools` exige que les deux ensembles de droits contiennent toutes les autorisations requises. Si l’hôte filtre déjà les fonctions, renvoyez directement sa liste. Vérifiez les droits sur chaque objet dans le service. N’enregistrez pas de gestionnaires d’écriture en lecture.
- Le client voit les docstrings, les schémas des paramètres, les schémas de sortie déclarés et le [résultat public](tools.md#select-public-fields). Sélectionnez les champs publics lors de la recherche. L’adaptateur rejette les entrées invalides avant l’appel et masque les détails des exceptions du gestionnaire.
- Les réponses contiennent du texte JSON et des données structurées. Les anciennes versions du protocole conservent les enregistrements à la racine et placent les autres valeurs non objets sous `result`. Avec `PublicStock | None`, un enregistrement absent donne `{"result": null}`. Vérifiez [les champs publics](tools.md#validate-a-read-result) avant d’activer MCP. Les résultats sont limités à 1 Mio.
- Indiquez les noms d’hôte HTTP et les ports non standard dans `allowed_hosts`. Si nécessaire, ajoutez les origines de navigateur de confiance à `allowed_origins`. La limite par défaut est de 100 appels d’outils par seconde et par instance de serveur. Configurez `max_calls_per_second` localement et appliquez les quotas distribués à la passerelle.

## Proposer une modification

Reprenez [l’agent et l’aperçu](tools.md#preview-a-change) du chat. Le serveur attend qu’un middleware authentifie la requête et fournisse un identifiant d’opération fiable, un journal et des services propres à la requête.

```python
from agent_inside.mcp import create_mcp_server

def booking_server(agent):
    def operation(request, name, args):
        ctx = request.state.booking
        return ctx.operation_id, ctx.journal

    return create_mcp_server(
        "booking", tools=agent, allowed_hosts=["booking.example.com"],
        context=lambda request: request.state.booking, operation=operation,
    )
```

Sans résolveur `operation`, l’adaptateur masque les écritures. Seules les actions versionnées sont admissibles. Un appel direct évite l’inférence du modèle. Le résolveur doit associer un identifiant métier stable et un journal persistant au locataire et à l’utilisateur authentifiés ainsi qu’à l’opération prévue. Réutilisez-les en cas de nouvelle tentative. Ne déduisez jamais l’identité des arguments du modèle. Gardez les opérations en attente sur leur transport initial. Un appel différent avec le même identifiant provoque un conflit.

Sur `confirmation_required`, examinez l’enregistrement privé en attente dans l’application. Les clients prenant en charge la saisie par formulaire peuvent demander une nouvelle vérification. Leur réponse ne vaut pas approbation. Les autres clients peuvent répéter l’appel avec les mêmes arguments. L’application doit vérifier et réserver de façon atomique [l’approbation exacte](confirmation.md#resume-the-operation). Seul le statut transite par MCP. Si la réponse se perd, le serveur tente de retrouver le reçu. Un appel ultérieur peut reprendre ce rapprochement. Pour `outcome_unknown`, gardez l’identifiant initial et vérifiez l’enregistrement métier. Ne lancez jamais une seconde écriture. Pour `thread_conflict`, arrêtez-vous et vérifiez l’association de l’opération. Un statut `not_executed` confirmé impose une nouvelle opération.

## Ressources et prompts

Fournissez les informations du serveur à `create_mcp_server` via `title`, `description`, `website_url`, `icons` et `instructions`. Pour un outil, utilisez `tool_metadata={"tables": {"title": "Table availability"}}`. Seuls `title`, `icons` et `_meta` peuvent compléter les outils visibles.

Réutilisez les rappels asynchrones du SDK MCP installé pour `on_list_resources`, `on_list_resource_templates`, `on_read_resource`, `on_list_prompts`, `on_get_prompt` et `on_completion`. Chacun reçoit le contexte et les paramètres de la requête du SDK. Vérifiez l’identité authentifiée dans chaque rappel, y compris pour les lectures directes et les demandes de prompts. Les droits sur les outils ne donnent pas accès aux ressources ni aux prompts. Voir le [serveur et le client hors ligne](../../examples/python/shared.py).
