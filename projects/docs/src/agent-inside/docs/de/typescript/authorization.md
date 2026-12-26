---
title: "MCP-Authentifizierung und -Autorisierung (TypeScript)"
sourceRevision: b129683508ca09f039ce0eee6be68942ef85d94dd24cef5cc7c80358b821a344
---

Alle mit Zugang zum MCP-Server dürfen die Verfügbarkeit prüfen. Buchungsdetails soll nur die Person sehen, die gebucht hat.

Wenn ein MCP-Client fragt „Für wie viele Gäste gilt die Buchung B42?“, wie identifiziert der Server den Nutzer und prüft dessen Rechte?

## So funktionieren Authentifizierung und Autorisierung

Die Authentifizierung klärt, wer die Anfrage gesendet hat. Die Autorisierung bestimmt, was dieser Nutzer tun darf.

| Frage | Ort der Prüfung | Beispiel für Buchung B42 |
| --- | --- | --- |
| Wer fragt an? | Authentifizierungssystem Ihrer App | Geprüfte Identität dem Nutzer U1 zuordnen |
| Darf dieser Nutzer Buchungen abfragen? | `enabled` | Leseberechtigung von U1 für Buchungen prüfen |
| Darf er diese Buchung sehen? | `execute` | Prüfen, ob die Buchung B42 U1 gehört |

Authentifiziert Ihre App Anfragen bereits, übergeben Sie die geprüften Nutzerdaten direkt an Ihre Tools. Bei OAuth-Zugriffstokens [prüfen Sie zuerst das Token](#protect-the-mcp-server-with-oauth).

## Authentifizierte Nutzerdaten an Tools übergeben

### Nutzer identifizieren

Behalten Sie [das Verfügbarkeitstool `tables`](README.md#define-a-tool) und ersetzen Sie den Code zur Erstellung des MCP-Servers.

`resolveGuest()` erhält eine von einem vertrauenswürdigen Authentifizierungssystem geprüfte Kennung und liefert Nutzer-ID und aktuelle Rechte. Drei Beispielnutzer ersetzen hier Ihre Nutzerdatenbank.

```ts id=authorization-resolve-guest
type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const guests = new Map<string, Context>([
  ['guest-1', { userId: 'U1', permission: 'readonly' }],
  ['guest-2', { userId: 'U2', permission: 'readonly' }],
  ['guest-3', { userId: 'U3', permission: 'none' }],
])

function resolveGuest(subject: unknown): Context | undefined {
  return typeof subject === 'string' ? guests.get(subject) : undefined
}
```

### Aufrufbare Tools je Nutzer einschränken

Setzen Sie beim Tool `getBooking` die Option `enabled` auf `canRead`. Diese Funktion liefert nur dann `true`, wenn der Nutzer Buchungen lesen darf.

```ts id=authorization-can-read
function canRead(context: Context) {
  return context.permission === 'readonly' || context.permission === 'readwrite'
}
```

Für U3 zeigt `tools/list` nur `tables` an. Auch eine direkte Anfrage für `getBooking` über `tools/call` kann das Tool nicht ausführen.

### Buchungsinhaber prüfen

U1 und U2 dürfen beide Buchungen lesen. Damit nur die eigenen Buchungen erscheinen, suchen Sie jede Buchung anhand der vom Client übergebenen Buchungs-ID und der vom Server ermittelten Nutzer-ID.

```ts id=authorization-get-booking
import type { ToolContext } from '@agent-inside/core'
import { createMcpServer } from '@agent-inside/mcp'

const bookings = [{ id: 'B42', userId: 'U1', guests: 2, total: 100 }]

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: canRead,
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute({ bookingId }, { context }: ToolContext<Context>) {
    const booking = bookings.find(b => b.id === bookingId && b.userId === context.userId)
    if (!booking) {
      throw new Error('Booking not found')
    }
    return { guests: booking.guests, total: booking.total }
  },
})

const tools = { tables, getBooking }
const server = createMcpServer({ name: 'restaurant', version: '1', tools })
```

<!-- text=authorization-middleware -->
Übergeben Sie nach Authentifizierung jeder Anfrage die Anfrage und die geprüfte Kennung an `handleAuthenticated()`. Nutzer-ID oder Rechte als Toolargumente würden Aufrufern erlauben, sich als andere auszugeben.

```ts id=authorization-authenticated-request
async function handleAuthenticated(request: Request, subject: unknown) {
  const context: Context | undefined = resolveGuest(subject)
  if (!context) {
    return new Response(null, { status: 403 })
  }
  return server.handle(request, { context })
}
```

Mit `guest-1` ergibt die Abfrage eine Buchung für zwei Gäste zu insgesamt 100 $. Mit `guest-2` gibt dieselbe Buchungs-ID keinen Treffer, sodass der Aufrufer weder Gästezahl noch Preis erfährt.

## MCP-Server mit OAuth schützen

<!-- text=authorization-install -->
Verwenden Sie `protectMcp()` aus `@agent-inside/auth`, um Zugriffstokens externer KI-Apps zu akzeptieren.

```sh id=authorization-install-auth
npm install @agent-inside/auth
```

### Zugriffstoken prüfen

Implementieren Sie die Tokenprüfung mit der Authentifizierung Ihrer App. Hier exportiert das Modul `./auth` ein Objekt `verifier`, das `OAuthTokenVerifier` implementiert.

<!-- text=authorization-verifier -->
`verifier.verifyAccessToken(token)` prüft die Signatur des Bearer-Tokens oder nutzt Token-Introspektion. Die Prüfung umfasst vertrauenswürdigen Aussteller und Ablaufzeit. Ungültige Tokens werden abgelehnt. Bei Erfolg erhalten Sie folgende Felder.

<!-- text=authorization-claims -->
| Feld | Beispielwert |
| --- | --- |
| `token` | Geprüftes Zugriffstoken |
| `clientId` | Client-ID der externen KI-App |
| `resource` | Zielressource des Tokens, `new URL('https://example.org/mcp')` |
| `scopes` | Gewährte Scopes, `['booking']` |
| `expiresAt` | Ablaufzeit in Unix-Sekunden |
| `extra` | Geprüfte Nutzerkennung in `{ sub: 'guest-1' }` |

Lesen Sie Ressource und Scopes aus dem Prüfergebnis. Lehnen Sie Tokens ohne `audience` ab. Ergänzen Sie nie selbst die erwartete URL für den Aufrufer.

### Authentifizierten Nutzer identifizieren

<!-- text=authorization-scopes -->
`protectMcp()` prüft Zielressource und erforderliche Scopes und entfernt das Rohtoken vor Übergabe des Prüfergebnisses an den Handler. `clientId` bezeichnet die Clientanwendung. Nutzen Sie zur Nutzeridentifikation den vom Prüfer in `extra.sub` gespeicherten Wert.

```ts id=authorization-protect-mcp
import { protectMcp } from '@agent-inside/auth'
import { verifier } from './auth'

const fetch = protectMcp({
  resource: new URL('https://example.org/mcp'),
  issuer: new URL('https://login.example.org/oauth'),
  verifier,
  scopes: ['booking'],
}, async (request, identity) => {
  return handleAuthenticated(request, identity.extra?.sub)
})
```

### Verbindung zum MCP-Server herstellen

<!-- text=authorization-resource -->
Richten Sie den MCP-Client auf die URL aus `resource` aus. Er bezieht ein Zugriffstoken vom Autorisierungsserver und sendet es im Header `Authorization`. Halten Sie das Token aus Toolargumenten, Gesprächsverlauf und Modelleingaben heraus.

Hier erfordert der gesamte Endpunkt den Scope `booking`. Bieten Sie für Verfügbarkeitsabfragen ohne Authentifizierung einen eigenen Server unter einer anderen URL mit nur einem registrierten Tool `tables` an.

## Öffentliche URL konfigurieren

<!-- text=authorization-paths -->
Leiten Sie beide Pfade an den `fetch` zugewiesenen Handler weiter.

- `/mcp` nimmt MCP-Anfragen an.
- `/.well-known/oauth-protected-resource/mcp` liefert Metadaten zur Ressource und ihrem Autorisierungsserver.

<!-- text=authorization-host -->
`protectMcp()` vergleicht die Anfrage-URL mit der öffentlichen URL. Rekonstruieren Sie hinter einem Proxy die URL anhand eines vertrauenswürdigen öffentlichen Ursprungs und behalten Sie den ursprünglichen Header `Origin` bei. Begrenzen Sie Anfragerate und Eingabegröße in Ihrer App.

## Bereitstellung prüfen

Verbinden Sie einen MCP-Client mit `https://example.org/mcp` und wechseln Sie zwischen Nutzern. Listen Sie mit `tools/list` die Tools auf und übergeben Sie mit `tools/call` den Wert `{ "bookingId": "B42" }` an `getBooking`.

<!-- text=authorization-checks -->
| Prüfung | Erwartetes Ergebnis |
| --- | --- |
| GET-Anfrage an den Metadatenpfad senden | Öffentliche Ressourcen-URL und URL des Autorisierungsservers |
| Token weglassen oder Token für andere Ressource senden | 401 |
| Gültiges Token ohne Scope `booking` senden | 403 |
| Gültiges Token ohne Zuordnung zu einem bekannten Nutzer senden | 403 |
| Authentifizierte Anfrage mit anderem Ursprung im Header `Origin` senden | 403 |
| U1 fragt B42 ab | Zwei Gäste, insgesamt 100 $ |
| U2 fragt B42 ab | Toolfehler ohne Buchungsdetails |
| U3 listet die Tools auf | Nur `tables` erscheint |

Siehe [Tests für Tokenprüfung und Metadaten](../../test/auth.mjs).

## Zusammenfassung

Der MCP-Server übergibt den Tools authentifizierte Nutzerdaten über `context`. Ob Ihre App direkt authentifiziert oder OAuth-Tokens akzeptiert, `getBooking` prüft Leserecht und Inhaber, sodass Nutzer nur eigene Buchungen sehen.
