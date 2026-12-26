---
title: "Authentification et autorisation MCP (Python)"
sourceRevision: 3dcd6cf801814d6e2c281a0e96c0994edb5b85d06d46de25ae68f29688a4c3eb
---

Permettez à tous ceux qui se connectent au serveur MCP de vérifier les disponibilités, mais réservez les détails de chaque réservation à son titulaire.

Quand un client MCP demande « Pour combien de personnes est la réservation B42 ? », comment le serveur identifie-t-il l’utilisateur et vérifie-t-il ses droits ?

## Fonctionnement de l’authentification et de l’autorisation

L’authentification établit qui a envoyé la requête. L’autorisation détermine ce que cette personne peut faire.

| Question | Où vérifier ? | Exemple de la réservation B42 |
| --- | --- | --- |
| Qui fait la demande ? | Système d’authentification de l’application | Associer l’identité vérifiée à U1 |
| Cet utilisateur peut-il consulter des réservations ? | `enabled` | Vérifier que U1 a le droit de lire les réservations |
| Peut-il voir cette réservation ? | corps de la fonction | Vérifier que U1 est titulaire de B42 |

Si votre application authentifie déjà les requêtes, passez les informations vérifiées directement aux outils. Si vous acceptez les jetons d’accès OAuth, [vérifiez d’abord le jeton](#protect-the-mcp-server-with-oauth).

## Transmettre aux outils les informations de l’utilisateur authentifié

### Identifier l’utilisateur

Gardez l’[outil `tables` de vérification des disponibilités](README.md#define-a-tool) et remplacez le code de création du serveur MCP.

`resolve_guest()` reçoit un identifiant vérifié par un système d’authentification de confiance et renvoie l’identifiant utilisateur et les droits actuels. Ici, trois utilisateurs fictifs remplacent votre base de données.

```python id=authorization-resolve-guest
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

guests = {
    "guest-1": Context("U1", "readonly"),
    "guest-2": Context("U2", "readonly"),
    "guest-3": Context("U3", "none"),
}

def resolve_guest(subject: str | None) -> Context:
    if not subject or subject not in guests:
        raise PermissionError("Unknown user")
    return guests[subject]
```

### Limiter les outils accessibles à un utilisateur

Pour l’outil `get_booking`, affectez à `enabled` la fonction `can_read`. Elle ne renvoie `True` que si l’utilisateur peut lire les réservations.

```python id=authorization-can-read
def can_read(context: Context) -> bool:
    return context.permission in ("readonly", "readwrite")
```

Pour U3, `tools/list` affiche uniquement `tables`. Même une demande directe de `get_booking` via `tools/call` ne peut exécuter l’outil.

### Vérifier le titulaire de la réservation

U1 et U2 peuvent tous deux lire les réservations. Pour ne renvoyer que celles de l’utilisateur actuel, recherchez chaque réservation à la fois par l’identifiant fourni par le client et par l’identifiant utilisateur établi par le serveur.

```python id=authorization-get-booking
from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=can_read)
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID."""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}

tools = [tables, get_booking]
```

Supposons que votre middleware d’authentification place l’identifiant vérifié dans `request.state.subject`. À chaque requête, `authenticated_guest()` retrouve l’utilisateur avec cet identifiant. Accepter l’identifiant utilisateur ou les droits comme arguments d’outil permettrait d’usurper une identité.

```python id=authorization-authenticated-request
from agent_inside.mcp import create_mcp_server

def authenticated_guest(request) -> Context:
    return resolve_guest(request.state.subject)

app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=authenticated_guest, allowed_hosts=["example.org"],
)
```

Avec `guest-1`, la recherche renvoie une réservation pour deux à 100 $ au total. Avec `guest-2`, le même identifiant ne donne rien. L’appelant ne découvre ni l’effectif ni le prix.

## Protéger le serveur MCP avec OAuth

Pour accepter les jetons d’accès d’applications d’IA externes, passez `auth` et `token_verifier` à `create_mcp_server()`.

```sh id=authorization-install-auth
python -m pip install "agent-inside[mcp]"
```

### Vérifier le jeton d’accès

Implémentez la vérification avec le système d’authentification de l’application. Ici, le module `auth` exporte un objet `verifier` qui implémente `TokenVerifier`.

`verifier.verify_token(token)` vérifie la signature du jeton Bearer ou utilise l’introspection. Elle contrôle la fiabilité de l’émetteur et la validité temporelle et rejette les jetons invalides. En cas de succès, elle renvoie un `AccessToken` avec ces champs.

| Champ | Exemple de valeur |
| --- | --- |
| `token` | Jeton d’accès vérifié |
| `client_id` | Identifiant client de l’application d’IA externe |
| `resource` | Ressource cible du jeton, `https://example.org/mcp` |
| `scopes` | Portées accordées, `['booking']` |
| `expires_at` | Expiration en secondes Unix |
| `subject` | Identifiant utilisateur vérifié, `"guest-1"` |

Lisez la ressource et les portées dans le résultat de la vérification. Rejetez tout jeton sans `audience`. Ne complétez jamais l’URL attendue à la place de l’appelant.

### Identifier l’utilisateur authentifié

Le SDK MCP contrôle la ressource cible et les portées requises. `client_id` identifie l’application cliente. Pour identifier l’utilisateur, utilisez la valeur enregistrée par le vérificateur dans `subject`.

```python id=authorization-protect-mcp
from mcp.server.auth.settings import AuthSettings
from auth import verifier

app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=lambda request: resolve_guest(request.user.access_token.subject),
    auth=AuthSettings(
        issuer_url="https://login.example.org/oauth",
        resource_server_url="https://example.org/mcp",
        validate_token_resource=True,
        required_scopes=["booking"],
    ),
    token_verifier=verifier,
)
```

### Se connecter au serveur MCP

Configurez le client MCP avec l’URL de `resource_server_url`. Le client obtient un jeton d’accès du serveur d’autorisation et l’envoie dans l’en-tête `Authorization`. Excluez le jeton des arguments d’outils, de l’historique et des entrées du modèle.

Ici, tout le point de terminaison exige la portée `booking`. Pour permettre des consultations sans authentification, exposez à une autre URL un serveur distinct où seul `tables` est enregistré.

## Configurer l’URL publique

L’application ASGI de cet exemple dessert deux chemins.

- `/mcp` accepte les requêtes MCP.
- `/.well-known/oauth-protected-resource/mcp` renvoie les métadonnées de la ressource et de son serveur d’autorisation.

Avec OAuth, le serveur autorise par défaut l’hôte et le port de `resource_server_url`. Passer `allowed_hosts` remplace cette valeur. Sans OAuth, `allowed_hosts` est obligatoire. Derrière un proxy, reconstruisez l’URL de la requête à partir d’une origine publique de confiance et conservez l’en-tête `Origin` initial. Limitez le débit et la taille des entrées dans l’application.

## Vérifier le déploiement

Connectez un client MCP à `https://example.org/mcp` et changez d’utilisateur. Listez les outils avec `tools/list` puis utilisez `tools/call` pour passer `{ "booking_id": "B42" }` à `get_booking`.

| Vérification | Résultat attendu |
| --- | --- |
| Envoyer une requête GET au chemin des métadonnées | URL publique de la ressource et URL du serveur d’autorisation |
| Omettre le jeton ou fournir un jeton pour une autre ressource | 401 |
| Envoyer un jeton valide sans la portée `booking` | 403 |
| Envoyer un jeton valide ne correspondant à aucun utilisateur connu | Aucun détail sur la réservation |
| Envoyer une requête authentifiée avec une autre origine dans l’en-tête `Origin` | 403 |
| U1 consulte B42 | Deux personnes, 100 $ au total |
| U2 consulte B42 | Erreur d’outil sans détail sur la réservation |
| U3 liste les outils | Seul `tables` apparaît |

Voir les [tests de vérification des jetons et des métadonnées](../../test/mcp_change.py).

## Résumé

Le serveur MCP passe aux outils les informations de l’utilisateur authentifié via `context`. Que l’application authentifie les requêtes directement ou accepte les jetons OAuth, `get_booking` vérifie le droit de lecture et le titulaire pour que chacun ne voie que ses réservations.
