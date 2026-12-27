---
title: "Référence de l’API MCP (Python)"
sourceRevision: c55e8b59e26bba70ad0584ee997b7dbfcf5340e7152da81843d49ae7a5cc56c3
---

## Accès des clients MCP

Le SDK vérifie [`enabled`](python-tools.md#check-access-with-enabled-and-context) lorsqu’il dresse la liste des outils, puis avant leur exécution. Impossible d’appeler un outil masqué par son nom. L’hôte gère l’[autorisation](../python/authorization.md) à chaque requête. Les lectures n’appellent jamais la fabrique de stockage.

Si une consultation renvoie un tableau, les clients MCP 2026-07-28 le reçoivent directement.

### Autoriser l’exécution immédiate

L’[outil de modification d’une réservation](../python/approval.md#ask-for-approval-before-running-a-tool) exige une révision approuvée. Ne désactivez l’approbation que pour les gestionnaires qui acceptent les écritures sans révision. L’hôte peut utiliser l’identifiant `action_id` géré par le SDK pour rechercher un reçu. Les clients MCP ne reçoivent pas cet identifiant. Si toutes les modifications exposées par le serveur peuvent s’exécuter immédiatement, définissez `preview=False` lors de l’enregistrement et omettez `approve`. Conservez la fabrique de stockage par périmètre pour suivre les écritures. Les clients ne peuvent pas définir cette option via les arguments des outils.

## create_mcp_server

| Paramètre | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `name` | string | Oui | — | Nom du serveur. |
| `version` | string | Oui | — | Version du serveur. |
| `title` | string | Non | — | Nom affiché du serveur. |
| `description` | string | Non | — | Décrivez les services du serveur. |
| `icons` | Liste de `mcp.types.Icon` | Non | — | Chaque icône requiert `src` et peut inclure `mimeType`, `sizes` et `theme`. |
| `website_url` | string | Non | — | Site du serveur, exposé sous `websiteUrl`. |
| `tools` | Séquence d’outils | Oui | — | Définir `enabled` sur chaque outil. |
| `instructions` | string | Non | — | Indiquez aux clients comment utiliser ce serveur. |
| `tool_options` | Correspondance par nom d’outil | Non | — | Personnalisez la présentation d’un outil au client et la demande de saisie. |
| `configure` | Fonction | Non | — | Enregistrez ressources, prompts et complétions sur le `MCPServer` officiel. |
| `extensions` | Liste | Non | — | Installez des extensions du SDK officiel. |
| `subscriptions` | Bus d’événements | Non | — | Diffusez les changements aux clients à l’écoute via un bus partagé. |
| `cache_hints` | Correspondance par méthode | Non | — | Indiquez la durée de validité et les règles de partage des résultats pouvant être mis en cache. |
| `request_state_key` | `bytes` ou `str` | Non | Aléatoire par instance de serveur | Partagez un secret entre les réplicas qui traitent la même demande de saisie. |
| `streaming` | Booléen | Non | `False` | Définissez `True` pour autoriser les notifications intermédiaires via SSE avec MCP 2026-07-28. Les appels simples peuvent renvoyer du JSON. Pour les appels longs, le SDK Python peut passer à SSE pour maintenir la connexion par des pings même sans notification. Par défaut, seul le résultat final est envoyé. Les flux d’abonnement utilisent toujours SSE. |
| `logger` | [Enregistreur](logging.md) | Non | Aucune | Consigner les appels et les tours. |
| `storage` | Fonction | Actions | Aucune | Associer le contexte actuel au [stockage des fils](../python/storage.md). |
| `preview` | Booléen | Non | `True` | Règle d’approbation de l’hôte. |
| `approve` | Fonction | Actions avec aperçu | Aucune | Recevoir `offer` et `context` comme arguments nommés. Renvoyer un booléen directement ou de façon asynchrone. Omettre pour les écritures immédiates. |
| `allowed_hosts` | Liste de chaînes | Sans OAuth | Hôte et port de la ressource OAuth | Autoriser les en-têtes Host de confiance. |
| `context` | Fonction | Pour les outils privés | Aucune | Déduire le contexte de l’appelant de la requête, éventuellement de façon asynchrone. |
| `auth` | AuthSettings | Avec vérificateur de jeton | Aucune | [Paramètres OAuth](../python/authorization.md#protect-the-mcp-server-with-oauth). |
| `token_verifier` | TokenVerifier | Avec auth | Aucune | Vérifier le jeton d’accès. |

Les champs de `name` à `website_url` identifient le serveur. Les clients MCP 2026-07-28 les reçoivent dans `_meta["io.modelcontextprotocol/serverInfo"]`. Les clients utilisant l’ancienne procédure d’initialisation reçoivent `serverInfo` dans le résultat de `initialize`.

Un client qui [ignore la découverte](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle) en fixant la version du protocole doit disposer des capacités et instructions du serveur en cache ou envoyer une requête `server/discover` pour les récupérer. L’identité du serveur dans les métadonnées de la réponse ne les inclut pas.

La fabrique renvoie une application ASGI. Pour réutiliser un hôte actif, [enregistrez les outils sur son serveur](../examples/python-mcp.md#add-tools-to-an-existing-server).

## Personnaliser un outil pour MCP

Passez `tool_options` avec `tools`. Utilisez le nom enregistré comme clé.

```python
tool_options = {
    "tables": {
        "title": "Available tables",
        "annotations": {"openWorldHint": False},
    }
}
```

- `title`, `icons`, `annotations` et `_meta` décrivent l’outil dans `tools/list`. Agent Inside déduit `readOnlyHint` de l’outil et rejette les valeurs contradictoires. Les annotations n’accordent jamais l’accès.
- `request_input` reçoit le contexte de requête du serveur officiel avant l’exécution. Renvoyez `InputRequiredResult` pour demander des racines, un échantillonnage ou une saisie. Renvoyez `None` pour continuer. Ne faites confiance ni aux réponses ni à l’état retransmis. Seul le rappel `approve` de l’hôte peut approuver une modification en attente.
- `content` reçoit une copie du résultat validé. Renvoyez des blocs de contenu MCP comme du texte, des images, de l’audio, des liens vers des ressources ou des ressources intégrées. Le résultat original reste disponible sous `structuredContent`. Si le rendu lève une exception, le client reçoit le texte JSON par défaut et le résultat de l’opération.

## Protéger l’état de la requête

Quand une [requête en plusieurs tours](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr) renvoie `requestState`, `create_mcp_server()` le protège automatiquement. Le SDK Python chiffre et authentifie l’état. Lisez la valeur vérifiée avec `ctx.params.get("requestState")`. Revérifiez les droits de l’appelant à chaque tour.

L’état expire au bout de 10 minutes. Toute modification de la valeur, de la cible ou d’un argument entraîne `-32602` avant l’exécution de l’outil. Pour poursuivre après un redémarrage ou sur un autre réplica, utilisez le même nom de serveur et le même secret dans `request_state_key` (au moins 32 octets aléatoires). Les deux SDK ont des formats de transmission différents. Dirigez donc tous les tours vers le même langage.

Pour un serveur existant passé à `register_tools()`, installez le middleware officiel `RequestStateBoundary` sur l’hôte.

## Ajouter des capacités au serveur

Le SDK appelle `configure` une fois à la création de l’application ASGI. Enregistrez ressources, modèles d’URI, prompts et complétions avec les décorateurs officiels de `MCPServer`. Par exemple, passez `configure=configure` à `create_mcp_server()` pour exposer un menu du jour et un prompt.

```python
from mcp.server import MCPServer


def configure(server: MCPServer) -> None:
    @server.resource("menu://{day}")
    def daily(day: str) -> str:
        return f"Menu for {day}"

    @server.prompt(name="menu")
    def menu() -> str:
        return "What is on the menu today?"
```

Les extensions peuvent ajouter des outils natifs, ressources, middlewares et méthodes personnalisées. Le nom d’un outil natif doit différer de tous ceux des outils Agent Inside. L’hôte contrôle l’accès aux outils natifs, ressources et prompts. Pour réutiliser `enabled` et le processus d’approbation, enregistrez la fonction via `tools`.

Pour les notifications de changement, passez une instance de `InMemorySubscriptionBus` à `subscriptions` et publiez les événements sur cette instance. Limitez le bus aux appelants autorisés à voir les mêmes événements. Lors du réglage de `cache_hints`, gardez privés les résultats propres à chaque appelant.

L’adaptateur HTTP ne confirme que les types de notification pris en charge et demandés par le client. Les anciennes connexions n’annoncent pas d’abonnements et ne reçoivent pas d’indications de cache.

Quand `request_input` renvoie une demande de saisie, `create_mcp_server()` et `register_tools()` renvoient `isError: true` aux anciens clients sans exécuter l’outil. Les clients MCP 2026-07-28 sans la capacité requise reçoivent l’erreur JSON-RPC `-32021`.

Voir les [tests du protocole](../../test/protocol.py) pour une ressource de menu, un prompt, une complétion d’argument et un abonnement.

## register_tools

Passez un `Server` existant en premier argument. Les arguments nommés `tools`, `tool_options`, `context`, `storage`, `approve`, `preview` et `logger` jouent les mêmes rôles que ci-dessus. La fonction renvoie le serveur avec les gestionnaires installés. L’hôte gère le transport et l’authentification.

- [Référence Python](python.md#create_mcp_server)
- [Tests d’enregistrement](../../test/mcp_read.py)
