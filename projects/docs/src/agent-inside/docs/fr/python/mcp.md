---
title: "Protéger un outil et demander une modification"
sourceRevision: f74dca4c5798c18cf86ba3f10d3c8b8552c9485c5e0f042198eaaba10032fcd9
---

Commencez par le [serveur en lecture seule](README.md#expose-the-same-lookup-over-mcp). Fournissez un contexte de confiance issu de l’hôte à chaque appel. Si votre application vérifie déjà les appelants, passez ce contexte directement et sautez la configuration OAuth.

## Utiliser un émetteur OAuth existant

Le vérificateur de l’émetteur doit contrôler la signature ou le résultat de l’introspection, l’émetteur, l’expiration et les revendications, puis renvoyer la ressource et les portées **réelles**. Ne complétez jamais un jeton sans audience avec l’audience attendue. Le SDK MCP contrôle la ressource et les portées requises. Associez l’identité vérifiée aux droits actuels dans l’application. Excluez les jetons des arguments d’outils, des données de fil et des entrées du modèle. Gardez la limitation de débit active sur l’hôte.

Utilisez le complément MCP du wheel. Le SDK Python officiel fournit le middleware et les métadonnées de ressource. Fournissez ensemble son TokenVerifier et ses AuthSettings.

```python
from mcp.server.auth.settings import AuthSettings
from agent_inside.mcp import create_mcp_server

app = create_mcp_server("venue", version="1", tools=tools,
    allowed_hosts=["example.org"], context=lambda req: resolve_guest(req.user.access_token.subject),
    auth=AuthSettings(issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp", validate_token_resource=True,
        required_scopes=["booking"]), token_verifier=verifier)
```

Utilisez un seul émetteur de confiance et refusez tout accès propre à un client si son identité manque. Testez la découverte à l’adresse `/.well-known/oauth-protected-resource/mcp`, une audience invalide (401) et une portée insuffisante (403). Voir les [tests ASGI](../../test/mcp_change.py).

## Approuver une modification dans l’hôte

Réutilisez les [outils de réservation](drafts.md#from-a-question-to-a-confirmed-change) du chat. Partagez les outils, le stockage et la version du contrat avec l’agent chargé de la reprise des modifications. Ici, l’hôte recueille l’[approbation](../concepts/approval.md).

```python
async def approve(*, thread_id, action_id, interrupt, context):
    return await confirm_in_app(context, thread_id, action_id, interrupt)

options = dict(tools=booking_tools, storage=storage, version="booking-v1")
app = create_mcp_server("venue", **options,
    approve=approve, context=authenticated_guest, allowed_hosts=["example.org"])
```

Pour la reprise, appelez `await Agent(**options).thread(id=thread_id).restore(context=context)` avec le même propriétaire autorisé. La version du serveur MCP identifie aussi le contrat enregistré. Une version différente renvoie `thread_conflict`. Résolvez les opérations en cours avec la version initiale avant de changer de version.

Avant d’attendre, l’hôte doit enregistrer l’identifiant du fil. Il présente l’offre complète dans une interface de confiance et renvoie un booléen correspondant à la décision de cet utilisateur authentifié. N’acceptez jamais d’indicateur d’approbation dans les arguments MCP. Ce parcours n’exécute aucun modèle. Un refus produit un reçu de refus. En cas d’approbation, les droits, la révision, les conditions et l’expiration sont revérifiés et la prise en charge est enregistrée avant l’envoi. Seuls le statut et le texte public du reçu transitent par MCP.

En cas d’erreur ou de déconnexion, **ne relancez pas tools/call**. Rouvrez le fil enregistré avec l’[agent de l’hôte](drafts.md#from-a-question-to-a-confirmed-change). Un nouvel appel MCP crée une autre offre. [Vérifiez d’abord le reçu initial](../concepts/recovery.md). Aucune réponse du client MCP, même à une demande de saisie, ne vaut à elle seule approbation liée à une identité. L’hôte gère la confirmation et la reprise.

## Ajouter des outils à un serveur existant

Enregistrez les outils avant de connecter un transport. L’hôte gère l’authentification, la limitation de débit, le contrôle des origines ainsi que les ressources et les prompts éventuels.

Importez `register_tools` depuis `agent_inside.mcp`. Appelez `register_tools(server, tools=tools, context=resolve_guest)` sur un Server de bas niveau du SDK. Le rappel reçoit la requête, qui peut être absente avec un transport local. L’adaptateur prend en charge les deux gestionnaires d’outils et refuse un serveur qui gère déjà des outils. Pour les actions, fournissez `storage` et `approve` comme ci-dessus et alignez la version du serveur sur celle du contrat.

Voir les [tests d’enregistrement](../../test/mcp_read.py).

Pour les outils avec des paramètres `x-mcp-header`, laissez `Server.get_tool_input_schema` non défini. Le SDK MCP vérifie la requête au regard des outils visibles par l’appelant. Une recherche personnalisée remplacerait ce contrôle.
