---
title: "Tool schützen und Änderung anfordern"
sourceRevision: fc98b6a687aac3e91e26d7ac55325fe0da08b694b7c08ac6faaaf9ca6f97cb48
---

Beginnen Sie mit dem [schreibgeschützten Server](README.md#expose-the-same-lookup-over-mcp). Übergeben Sie bei jedem Aufruf vertrauenswürdigen Hostkontext. Prüft Ihre App Aufrufer bereits, übergeben Sie diesen Kontext direkt und überspringen die OAuth-Einrichtung.

## Vorhandenen OAuth-Aussteller verwenden

Der Prüfer des Ausstellers muss Signatur oder Introspektion, Aussteller, Ablauf und Claims validieren und die **tatsächliche** Ressource und die **tatsächlichen** Berechtigungsbereiche zurückgeben. Ergänzen Sie bei einem Token ohne Zielgruppe niemals die erwartete Zielgruppe. Das MCP-SDK prüft Ressource und erforderliche Bereiche. Ordnen Sie die verifizierte Identität den aktuellen App-Berechtigungen zu. Halten Sie Token aus Tool-Argumenten, Thread-Daten und Modelleingaben heraus. Lassen Sie die Ratenbegrenzung des Hosts aktiviert.

Führen Sie für diesen Prüfer `npm install @agent-inside/auth@0.3.0` aus. Leiten Sie sowohl die Ressource als auch ihren Metadatenpfad an diesen Fetch-Handler. Verwenden Sie den offiziellen OAuthTokenVerifier-Vertrag. Geben Sie bei ungültigen Anmeldedaten im Prüfer den SDK-Fehler für ungültige Token zurück.

```ts
import { protectMcp } from '@agent-inside/auth'

const fetch = protectMcp({
  resource: new URL('https://example.org/mcp'),
  issuer: new URL('https://login.example.org/oauth'),
  verifier, scopes: ['booking'],
}, async (request, identity) => {
  const context = await resolveGuest(identity)
  return server.handle(request, { context })
})
```

Verwenden Sie einen einzigen vertrauenswürdigen Aussteller und verweigern Sie gastspezifischen Zugriff bei fehlender Benutzeridentität. Testen Sie die Erkennung unter `/.well-known/oauth-protected-resource/mcp`, eine ungültige Zielgruppe (401) und unzureichende Berechtigungen (403). Siehe [Fetch-Tests](../../test/auth.mjs).

## Änderung im Host freigeben

Verwenden Sie die [Buchungstools](drafts.md#from-a-question-to-a-confirmed-change) aus dem Chat. Teilen Sie Tools, Speicher und Vertragsversion mit dem Agenten, der Änderungen wiederherstellt. Hier holt der Host die [Freigabe](../concepts/approval.md) ein.

```ts
const tools = bookingTools
const version = 'booking-v1'
const server = createMcpServer({
  name: 'venue', tools, storage, version,
  async approve({ threadId, actionId, context, ...interrupt }) {
    return await confirmInApp(context, threadId, actionId, interrupt)
  },
})
```

Rufen Sie zur Wiederherstellung `await createAgent({ tools, storage, version }).thread({ id: threadId }).restore({ context })` mit demselben autorisierten Eigentümer auf. Die MCP-Serverversion kennzeichnet auch den gespeicherten Vertrag. Eine andere Version liefert `thread_conflict`. Klären Sie vor dem Wechsel offene Vorgänge mit der ursprünglichen Version.

Der Host muss vor dem Warten die Thread-ID aufzeichnen, das vollständige Angebot in einer vertrauenswürdigen Oberfläche zeigen und die Entscheidung dieses authentifizierten Benutzers als booleschen Wert zurückgeben. Akzeptieren Sie niemals ein Freigabeflag in MCP-Argumenten. Hier läuft kein Modell. Bei Ablehnung erhalten Sie einen Ablehnungsbeleg. Bei Freigabe werden Berechtigung, Revision, Bedingungen und Ablauf erneut geprüft und die Beanspruchung vor Ausführung gespeichert. Nur Status und öffentlicher Belegtext werden über MCP übertragen.

Bei Fehler oder Verbindungsabbruch **kein weiteres tools/call senden**. Öffnen Sie den aufgezeichneten Thread mit dem [Agenten des Hosts](drafts.md#from-a-question-to-a-confirmed-change) erneut. Ein neuer MCP-Aufruf erzeugt ein separates Angebot. [Prüfen Sie zuerst den ursprünglichen Beleg](../concepts/recovery.md). Keine Antwort eines MCP-Clients, auch keine reine Formularabfrage, gilt als identitätsgebundene Freigabe. Bestätigung und Wiederherstellung liegen beim Host.

## Tools zu einem vorhandenen Server hinzufügen

Registrieren Sie die Tools vor dem Verbinden eines Transports. Der Host übernimmt Authentifizierung, Ratenbegrenzung, Herkunftsprüfung sowie Ressourcen und Prompts.

Rufen Sie `server.register(existingMcpServer, { context })` am obigen Adapter auf. Verwenden Sie pro autorisiertem Bereich einen SDK-Server. Sichtbare Tools werden bei der Registrierung ausgewählt und der Zugriff bei Verwendung erneut geprüft. Erstellen Sie den Server bei Bereichsänderungen neu. Verwenden Sie neben nativen Tools eindeutige Namen.

Siehe [Registrierungstests](../../test/mcp-read.mjs).
