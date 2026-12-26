---
title: "MCP-Authentifizierung und -Autorisierung (Python)"
sourceRevision: 3dcd6cf801814d6e2c281a0e96c0994edb5b85d06d46de25ae68f29688a4c3eb
---

Alle mit Zugang zum MCP-Server dürfen die Verfügbarkeit prüfen. Buchungsdetails soll nur die Person sehen, die gebucht hat.

Wenn ein MCP-Client fragt „Für wie viele Gäste gilt die Buchung B42?“, wie identifiziert der Server den Nutzer und prüft dessen Rechte?

## So funktionieren Authentifizierung und Autorisierung

Die Authentifizierung klärt, wer die Anfrage gesendet hat. Die Autorisierung bestimmt, was dieser Nutzer tun darf.

| Frage | Ort der Prüfung | Beispiel für Buchung B42 |
| --- | --- | --- |
| Wer fragt an? | Authentifizierungssystem Ihrer App | Geprüfte Identität dem Nutzer U1 zuordnen |
| Darf dieser Nutzer Buchungen abfragen? | `enabled` | Leseberechtigung von U1 für Buchungen prüfen |
| Darf er diese Buchung sehen? | Funktionskörper | Prüfen, ob die Buchung B42 U1 gehört |

Authentifiziert Ihre App Anfragen bereits, übergeben Sie die geprüften Nutzerdaten direkt an Ihre Tools. Bei OAuth-Zugriffstokens [prüfen Sie zuerst das Token](#protect-the-mcp-server-with-oauth).

## Authentifizierte Nutzerdaten an Tools übergeben

### Nutzer identifizieren

Behalten Sie [das Verfügbarkeitstool `tables`](README.md#define-a-tool) und ersetzen Sie den Code zur Erstellung des MCP-Servers.

`resolve_guest()` erhält eine von einem vertrauenswürdigen Authentifizierungssystem geprüfte Kennung und liefert Nutzer-ID und aktuelle Rechte. Drei Beispielnutzer ersetzen hier Ihre Nutzerdatenbank.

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

### Aufrufbare Tools je Nutzer einschränken

Setzen Sie beim Tool `get_booking` die Option `enabled` auf `can_read`. Diese Funktion liefert nur dann `True`, wenn der Nutzer Buchungen lesen darf.

```python id=authorization-can-read
def can_read(context: Context) -> bool:
    return context.permission in ("readonly", "readwrite")
```

Für U3 zeigt `tools/list` nur `tables` an. Auch eine direkte Anfrage für `get_booking` über `tools/call` kann das Tool nicht ausführen.

### Buchungsinhaber prüfen

U1 und U2 dürfen beide Buchungen lesen. Damit nur die eigenen Buchungen erscheinen, suchen Sie jede Buchung anhand der vom Client übergebenen Buchungs-ID und der vom Server ermittelten Nutzer-ID.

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

Angenommen, Ihre Authentifizierungs-Middleware legt die geprüfte Kennung in `request.state.subject` ab. Bei jeder Anfrage ermittelt `authenticated_guest()` damit den Nutzer. Nutzer-ID oder Rechte als Toolargumente würden Aufrufern erlauben, sich als andere auszugeben.

```python id=authorization-authenticated-request
from agent_inside.mcp import create_mcp_server

def authenticated_guest(request) -> Context:
    return resolve_guest(request.state.subject)

app = create_mcp_server(
    "restaurant", version="1", tools=tools,
    context=authenticated_guest, allowed_hosts=["example.org"],
)
```

Mit `guest-1` ergibt die Abfrage eine Buchung für zwei Gäste zu insgesamt 100 $. Mit `guest-2` gibt dieselbe Buchungs-ID keinen Treffer, sodass der Aufrufer weder Gästezahl noch Preis erfährt.

## MCP-Server mit OAuth schützen

Übergeben Sie `auth` und `token_verifier` an `create_mcp_server()`, um Zugriffstokens externer KI-Apps zu akzeptieren.

```sh id=authorization-install-auth
python -m pip install "agent-inside[mcp]"
```

### Zugriffstoken prüfen

Implementieren Sie die Tokenprüfung mit der Authentifizierung Ihrer App. Hier exportiert das Modul `auth` ein Objekt `verifier`, das `TokenVerifier` implementiert.

`verifier.verify_token(token)` prüft die Signatur des Bearer-Tokens oder nutzt Token-Introspektion. Die Prüfung umfasst vertrauenswürdigen Aussteller und Ablaufzeit. Ungültige Tokens werden abgelehnt. Bei Erfolg erhalten Sie ein `AccessToken` mit diesen Feldern.

| Feld | Beispielwert |
| --- | --- |
| `token` | Geprüftes Zugriffstoken |
| `client_id` | Client-ID der externen KI-App |
| `resource` | Zielressource des Tokens, `https://example.org/mcp` |
| `scopes` | Gewährte Scopes, `['booking']` |
| `expires_at` | Ablaufzeit in Unix-Sekunden |
| `subject` | Geprüfte Nutzerkennung, `"guest-1"` |

Lesen Sie Ressource und Scopes aus dem Prüfergebnis. Lehnen Sie Tokens ohne `audience` ab. Ergänzen Sie nie selbst die erwartete URL für den Aufrufer.

### Authentifizierten Nutzer identifizieren

Das MCP SDK prüft Zielressource und erforderliche Scopes. `client_id` bezeichnet die Clientanwendung. Nutzen Sie zur Nutzeridentifikation den vom Prüfer in `subject` gespeicherten Wert.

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

### Verbindung zum MCP-Server herstellen

Richten Sie den MCP-Client auf die URL aus `resource_server_url` aus. Er bezieht ein Zugriffstoken vom Autorisierungsserver und sendet es im Header `Authorization`. Halten Sie das Token aus Toolargumenten, Gesprächsverlauf und Modelleingaben heraus.

Hier erfordert der gesamte Endpunkt den Scope `booking`. Bieten Sie für Verfügbarkeitsabfragen ohne Authentifizierung einen eigenen Server unter einer anderen URL mit nur einem registrierten Tool `tables` an.

## Öffentliche URL konfigurieren

Die ASGI-App im Beispiel bedient zwei Pfade.

- `/mcp` nimmt MCP-Anfragen an.
- `/.well-known/oauth-protected-resource/mcp` liefert Metadaten zur Ressource und ihrem Autorisierungsserver.

Mit OAuth erlaubt der Server standardmäßig Host und Port aus `resource_server_url`. Die Angabe von `allowed_hosts` überschreibt diese Vorgabe. Ohne OAuth ist `allowed_hosts` erforderlich. Rekonstruieren Sie hinter einem Proxy die Anfrage-URL anhand eines vertrauenswürdigen öffentlichen Ursprungs und behalten Sie den ursprünglichen Header `Origin` bei. Begrenzen Sie Anfragerate und Eingabegröße in Ihrer App.

## Bereitstellung prüfen

Verbinden Sie einen MCP-Client mit `https://example.org/mcp` und wechseln Sie zwischen Nutzern. Listen Sie mit `tools/list` die Tools auf und übergeben Sie mit `tools/call` den Wert `{ "booking_id": "B42" }` an `get_booking`.

| Prüfung | Erwartetes Ergebnis |
| --- | --- |
| GET-Anfrage an den Metadatenpfad senden | Öffentliche Ressourcen-URL und URL des Autorisierungsservers |
| Token weglassen oder Token für andere Ressource senden | 401 |
| Gültiges Token ohne Scope `booking` senden | 403 |
| Gültiges Token ohne Zuordnung zu einem bekannten Nutzer senden | Keine Buchungsdetails |
| Authentifizierte Anfrage mit anderem Ursprung im Header `Origin` senden | 403 |
| U1 fragt B42 ab | Zwei Gäste, insgesamt 100 $ |
| U2 fragt B42 ab | Toolfehler ohne Buchungsdetails |
| U3 listet die Tools auf | Nur `tables` erscheint |

Siehe [Tests für Tokenprüfung und Metadaten](../../test/mcp_change.py).

## Zusammenfassung

Der MCP-Server übergibt den Tools authentifizierte Nutzerdaten über `context`. Ob Ihre App direkt authentifiziert oder OAuth-Tokens akzeptiert, `get_booking` prüft Leserecht und Inhaber, sodass Nutzer nur eigene Buchungen sehen.
