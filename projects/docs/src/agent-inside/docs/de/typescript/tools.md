---
title: "Tools mit gemeinsamem Geltungsbereich definieren"
sourceRevision: 97206de0bb03a1c679e7dc5c11fb6528b6378b8332c8fc072a41dd7c2baec7fd
---

## Freie Tische suchen

Verwenden Sie für diese Anfrage das Restaurant, auf das der Gast zugreifen darf. Das Modell liefert die Gästezahl. Ihre App entscheidet, welches Restaurant abgefragt werden soll. Definieren Sie die Argumente mit `inputSchema` und das öffentliche Ergebnis mit `outputSchema`. Hier gibt der Aufrufer eine positive Gästezahl an und erhält eine Liste von Zeiten.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { z } from 'zod';

const tables = tool({
  kind: ToolKind.Read,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().min(1) }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => venue.findTables(guests),
});
```

`tools: { tables }` an `createAgent` oder [dienen dem gleichen Lookup über MCP](mcp.md) übergeben. Bei einem freigegebenen server lösen sie den veranstaltungsort bei jeder anfrage vom authentifizierten Aufrufer. Geben Sie nur die Zeiten zurück, die der Aufrufer sehen kann.

Wenn die Funktion keine Argumente akzeptiert, lassen Sie `inputSchema` weg. Core liefert ein leeres Objektschema und lehnt zusätzliche Argumente ab, bevor es die Funktion aufruft. Dieses Lookup benötigt keine Schemabibliothek.

```ts
import { ToolKind, tool } from '@agent-inside/core';

const listGroups = tool({
  kind: ToolKind.Read,
  description: 'List accessible groups.',
  execute: () => getGroups(),
});
```

## Ein Tool nur bei Verfügbarkeit anbieten

Bauen Sie die Tools einmal. Laden Sie die aktuelle Mitgliedschaft und den Veranstaltungsort einmal pro Anfrage und übergeben Sie sie im Host-Kontext. Sowohl chat als auch MCP schließen diesen kontext aus derselben karte.

```ts
import { ToolKind, tool, type Tools } from '@agent-inside/core';
import { z } from 'zod';

type Context = { canViewTables: boolean; venue: Venue };

const tools = {
  tables: tool({
    kind: ToolKind.Read,
    description: 'Find tables tonight',
    inputSchema: z.object({ guests: z.int().min(1) }),
    outputSchema: z.array(z.string()),
    enabled: ({ canViewTables }) => canViewTables,
    execute: ({ guests }, { context }) => context.venue.findTables(guests),
  }),
} satisfies Tools<Context>;
```

Verwenden Sie den Typ `Venue` Ihrer App. Übergeben Sie `tools` an beide Konstruktoren. Verwenden Sie für manuellen Zugriff `agent.run(message, { context })` und `mcp.handle(request, { context })`. Bei Authentifizierung stellen Sie Kontext über die bestehende Zugriffsrichtlinie bereit.

Setzen Sie für MCP `enabled` explizit. Verwenden Sie `true` für alle authentifizierten Mitglieder. Normale öffentliche Tools sind ohne Angabe aktiviert. Ein synchrones Prädikat kann mehrfach laufen. Halten Sie es frei von Ein-/Ausgabe und Nebenwirkungen. Deaktivierte Tools bleiben für Modell und MCP-Liste verborgen. Direkte Aufrufe werden blockiert. Prüfen Sie Autorisierung und Ziel im Dienst. Verfügbarkeit kann Zugriff nur einschränken.

Die effektive Toolmenge trennt Gesprächsverläufe. Blenden Sie bei Rechteänderungen das alte Transkript aus und beginnen Sie einen neuen Thread. Wenn dieselben Tools andere Datensätze zeigen, ändern Sie auch den [Bereich](http.md#per-user-tool-permissions).

Übergeben Sie dasselbe private `context` bei jedem Aufruf von `run` oder `handle`. Begrenzen Sie den Verlauf auf denselben autorisierten Benutzer. Die Verfügbarkeit wird vor Klassifizierung und Generierung geprüft.

## Änderungen vorab abfragen

Ein Gast fragt: „Was würden vier kosten? Der Buchungsservice zitiert 19.500 Yen für vier, bis 8.000 Yen von 11.500 Yen für zwei. Geben Sie auf dem Server Ihr bestehendes `BookingService` als `context.booking` für die ausgewählte Reservierung des Gastes an. Seine `quote`-Methode liest die aktuelle Buchung und berechnet die neue Summe, ohne etwas zu sparen.

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService; canChange: boolean }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  enabled: (context: BookingContext['context']) => context.canChange,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  async preview({ guests }, { context }: BookingContext) {
    const { revision, date, current, totalJPY } = await context.booking.quote(guests);
    return {
      revision, summary: `Change the booking for ${date}?`,
      changes: {
        guests: { before: current.guests, after: guests },
        totalJPY: { before: current.totalJPY, after: totalJPY },
      },
    };
  },
  execute({ guests }, { context, expectedVersion, idempotencyKey }) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing approval data');
    return context.booking.change(guests, { expectedVersion, idempotencyKey });
  },
  toModelOutput: receipt => ({ guests: receipt.guests, totalJPY: receipt.totalJPY }),
});

const bookingTools = { update: updateBooking };
```

Übergeben Sie `bookingTools` als `tools` und bei jeder Runde [Kontext](http.md#per-user-tool-permissions). Bei „Auf drei ändern“ [warten Sie auf Bestätigung](confirmation.md) und zeigen die zurückgegebenen Änderungen. Binden Sie die Revision an Buchung und Angebotspreis. Bei Freigabe muss `booking.change` in derselben Transaktion Zugriff erneut prüfen, Revision verifizieren und die Änderung einmal pro Idempotenzschlüssel anwenden. Der Dienst liefert bestätigte Gästezahl und Gesamtbetrag in Yen. Nur diese beiden Belegfelder werden zur Ausgabevalidierung projiziert.

Mit `preview` allein bietet der Chatagent eine Abfrage mit derselben `enabled`-Prüfung an und verlangt für die Änderung eine Freigabe. Ein Angebot erzeugt keine offene Freigabe. Eine explizite Änderungsanfrage erhält ein neues Angebot.

Lassen Sie `approval` nur weg, wenn jedes Anzeigefeld für Modell und Aufrufer unbedenklich ist. Behalten Sie `approval: 'required'` für eine reine Bestätigungsvorschau. Jede explizite Freigaberichtlinie deaktiviert automatische Veröffentlichung. MCP und `bindTools` zeigen nur registrierte Einträge.

Registrieren Sie für separate Schätzungen eine Lesefunktion mit eigener Zugriffsprüfung und teilen Sie die Preislogik mit der Aktion. So können auch MCP-Clients Schätzungen anfordern. Siehe [Projektzugriff](../../examples/typescript/access.mjs). Der Chat stellt dem Aktionsnamen `preview_` voran und behält die ersten 64 Zeichen. Wählen Sie innerhalb dieser Grenze eindeutige Namen.

Da beide Operationen verfügbar sind, erklärt das Framework, dass eine explizite Änderung direkt zur Aktion führen kann und dass eine vorherige Vorschau nicht erforderlich ist. Es erwähnt die erforderliche Bestätigung, wenn bekannt. Mit nur dem Lesen gibt es keine Einladung, eine versteckte Aktion aufzurufen. Es ist keine schnelle Konfiguration erforderlich. Diese Beschreibungen leiten die Auswahl. Sie können die Absicht des Benutzers nicht feststellen. Sofortiges Schreiben zurückhalten, bis der Host eine Ausführungsanforderung erstellt hat. Behalten Sie die Folgeänderungen hinter der Genehmigung.

Die Lesefunktion verwendet Eingabevalidierung und Vorschau der Aktion. Sie liefert nur Zusammenfassung, Änderungen und Warnungen. Sie verbraucht nie eine Freigabe und ruft nie `execute` auf. Behandeln Sie die Anzeigefelder für jeden Empfänger als öffentlich. Stellen Sie der Vorschau schreibgeschützte Dienste bereit. Ein Callback ist App-Code. Die Bibliothek kann weder E-Mail-Versand noch Kartenbelastungen verhindern.

Verwenden Sie `summary` für das Ziel. Setzen Sie Fakten, die eine Entscheidung beeinflussen, in `changes` ein. Jeder Eintrag hat einen `before`, einen `after` oder beides. Ein verschachtelter Wert hält eine Frist zusammen mit seiner Zeitzone und Gebühr. Verwenden Sie `warnings` für Unsicherheiten, z. B. für eine Lieferung, die nicht garantiert werden kann. Lassen Sie unbekannte Werte weg, anstatt sie als Null zu behandeln. Fügen Sie alle Nebenwirkungen hinzu, die der Gast vor der Bestätigung kennen sollte.

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

Vergleichen Sie die Ausgabenlimits mit der angegebenen Summe von 19.500 Yen im Host, auch wenn das Modell eine andere Zahl meldet.

## Integrierte Lesezugriffe

Bei Daten, die von der aktuellen Anforderung abhängen, wählen Sie explizit aus.

```ts
import { currentSelection, previousRead } from '@agent-inside/core/tools';

type Context = { shop: string | null; counts: ReadonlyMap<number, { total: number }> };
const tools = {
  selectedShop: currentSelection((ctx: Context) => ctx.shop),
  explainCount: previousRead({
    description: 'Explain a count from a past reply.',
    history: (ctx: Context) => ctx.counts,
    project: row => row ? String(row.total) : 'Count unavailable.',
  }),
};
```

Übergeben Sie nur für diese Anfrage autorisierte Beobachtungen. Ein unbekannter `readTurn`-Index oder explizites null übergibt `undefined` an `project`. Fehlt das Feld, scheitert die Validierung. Es wird keine andere Runde eingesetzt. Behalten Sie privaten Verlauf im Chat. Begrenzen Sie mit `enabled` die Abfrage auf den aktuellen Benutzer.

## Portable Tools

Definieren Sie freigegebene Operationen mit `tool` aus `@agent-inside/core`. Importieren Sie `bindTools` nur dann aus `@agent-inside/core/tools`, wenn ein Adapter sie direkt aufrufen muss. Dieser Helfer-Einstiegspunkt lädt Zod. Verwenden Sie die gleiche Tools Map mit `createAgent`. Der Map Key gibt den Namen an. Beide verwenden das gleiche Schema und die gleiche Bestätigungsprüfung.

```ts
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { bindTools } from '@agent-inside/core/tools';
import { z } from 'zod';

type Services = { inventory: { count(sku: string): Promise<number> } };
const inventory = tool({
  kind: ToolKind.Read,
  description: 'Look up current stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});

export const tools = { inventory };
export const operations = bindTools(tools);
```

Setzen Sie mit [Agent Inside Auth](../../sdk/typescript/auth/README.md) bei jedem Tool `enabled`. Direkte Adapter filtern mit `operation.enabled(context)` und übergeben dasselbe vertrauenswürdige `context` an `operation.execute`. Der Vorgang prüft erneut vor Validierung, Freigabe oder Ausführung.

Übergeben Sie `tools` direkt an `createAgent({ model, tools })` oder `createMcpServer({ name, version, tools })`. Vermeiden Sie in gemeinsamen Zuordnungen die reservierten Agentennamen `ask_user`, `answer_question` und `explain_blocker`. Reine MCP-Zuordnungen reservieren diese Namen nicht.

Deklarieren Sie mit `ToolContext<Services>` die Abhängigkeiten jedes Handlers. Bei Bestands- und Preishandlern in einer Zuordnung verlangt TypeScript beide Dienste im Ausführungskontext. Beide Pfade beschreiben die Eingabe vor Zod-Transformationen und validieren einmal pro Aufruf. Strikte Modellschemata können explizite Werte erfordern, wo MCP-Clients Standardwerte nutzen dürfen.

Bei Modellaufrufen weist ein einfaches `z.object()` nicht deklarierte Felder zurück, bevor Zod sie entfernen kann, einschließlich Feldern für verschachtelte Objekte und Array-Elemente. Verwenden Sie `z.discriminatedUnion()` mit einem Literal- oder Enum-Tag für überlappende Objektvarianten. In einem regulären `z.union()` kann ein Validator sogar einen Literalwert erzwingen oder ersetzen. Ein Aufruf wird abgelehnt, wenn ein Kandidatenzweig ein bereitgestelltes Feld verwerfen könnte. Bei Unions ohne Tag muss auch das Parsergebnis alle übergebenen Felder enthalten. Ein Fallback darf etwa `[{ booking: "K8" }]` nicht in `["current"]` umwandeln. Benennen Sie Felder im Handler um. Wird ein Batch vor der Validierung abgelehnt und enthält eine Union ohne Tag ein Objekt oder Array mit nicht überprüfbaren Feldern, fragt der Agent nach. Verwenden Sie `z.looseObject()` oder `.catchall()` für absichtlich geöffnete Objekte.

Wenn eine Aktion oder ein Vorschlag ein nicht deklariertes Feld enthält, kann der Agent um Klärung bitten. Es kann die Operation nicht wiederholen, indem es dieses Feld fallen lässt, bis der Benutzer neue Eingaben bereitstellt. Ein Lookup oder ein falscher Wert für ein deklariertes Feld kann noch innerhalb der Gesprächsrunde korrigiert werden.

Adapterautoren können stattdessen `operations` verwenden, um auf den Namen jeder Operation, `kind`, Beschreibung, JSON Schema in `parameters` und `execute(args, { context, abortSignal })` zuzugreifen. Ungültige Argumente geben `undefined` zurück, ohne den Handler aufzurufen. Passen Sie einen optionalen `onInvalidArguments(fields)` in den Ausführungsoptionen, um diesen Fall von einem Handler zu unterscheiden, der `undefined` zurückgibt. Der Callback erhält nur deklarierte Feldnamen auf oberster Ebene und kann ein leeres Array für einen Fehler auf Objektebene erhalten. Aktionen erzwingen die Genehmigung und den [gleiche Outputpolitik](conversations.md#actions-and-existing-tools). Adapter müssen Aufrufer authentifizieren und autorisierte Tools selbst auswählen. Für Streamable HTTP übergeben Sie die gleiche Karte an [createMcpServer](../../sdk/typescript/mcp/README.md). Der MCP-Adapter überlässt die Modellausführung und -abrechnung dem externen Client.

Verwenden Sie `tool` aus `@agent-inside/core`, um jede lokale Operation zu definieren. Der AI SDK-Adapter verarbeitet Modellaufrufe und Schemakonvertierung. Core validiert die vorgeschlagenen Argumente und behält die Ausführung im Host. Wählen Sie ein [Aktion](conversations.md#actions-and-existing-tools) für Writes.

Von Anbietern gehostete Tools wie die Websuche können remote ausgeführt werden. Senden Sie nur die Provider-Fähigkeiten, die der Aufrufer möglicherweise verwendet. Die Registrierung lehnt Provider-Tools mit einer SDK-Genehmigungsanforderung ab, da die App diese Überprüfung vor der Fernausführung nicht durchsetzen kann.

Der Root `tool` akzeptiert Standardschema-Validatoren, die auch ein JSON-Eingabeschema freigeben. Es funktioniert ohne Zod oder AI SDK. Der `pageCursor`-Export aus `@agent-inside/core/tools` bleibt ein Zod-Schema für die Verwendung in Zod-Objekten.

## Datumsangaben in portablen Tools

Verwenden Sie `z.iso.date()` für ein Reservierungsdatum. Chat und MCP übergeben denselben ISO-Wert, etwa `2026-12-20`. Zeigen Sie ihn in der Vorschau, damit die freigebende Person den betroffenen Tag genau kennt.

Übergeben Sie bei relativen Anfragen das Geschäftsdatum des gewählten Restaurants aus vertrauenswürdigem App-Zustand. Ein Restaurant, das nach Mitternacht noch Samstagsgäste bedient, kann etwa folgenden Kontext verwenden.

```ts
await agent.run('How many bookings tomorrow?', {
  instructions: 'Business date: 2026-12-19 (Saturday). Weeks start Monday.',
});
```

Fragen Sie bei unklarem Geschäftsdatum oder Bezug vor der Buchungssuche nach. Das Schema prüft das Datumsformat. Verfügbarkeit und weitere Geschäftsregeln muss die App selbst durchsetzen.

### Benutzereingaben mit der Quelle abgleichen

Beschreiben Sie jedes Feld und wann es im Werkzeugschema leer bleiben soll. Unterscheiden Sie beispielsweise den tatsächlichen Bestand von einem Ziel oder einer vorgeschlagenen Änderung. Die Operation Review überprüft die vorgeschlagenen Werte mit der Konversation vor der Ausführung. Für sensible Eingaben fragen Sie auch nach dem Quellenauszug. Validieren Sie, dass es in der Anforderung auftritt, und überprüfen Sie die Datensatz-, Einheiten- und Geschäftsbeschränkungen im Tool.

## Tools für mehrere Anfragen verwenden

Verwenden Sie dieselbe `tools`-Zuordnung für Chat und MCP. Ermitteln Sie Dienste und Rechte aus der aktuellen Anfrage. Binden Sie gemeinsamen Verlauf an einen serverseitig ermittelten Eigentümerbereich. Ändern Sie bei Rechteänderungen die Mitgliedschaftsrevision.

```ts
const agent = createAgent({ model, tools });
await agent.run(message, {
  context: services,
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

Importieren Sie für direkte Aufrufe `bindTools` aus `@agent-inside/core/tools`.

```ts
const [lookup] = bindTools({ stock });
const result = await lookup.execute({ sku: 'red' }, { context: services });
```

Prüfen Sie Datensätze im Dienst. Paginierte Abfragen prüfen den Zugriff pro Seite erneut. Für Änderungen siehe [Freigabe und Wiederherstellung](confirmation.md).

### Ein bestehendes AI SDK-Modell und eine Nachrichtentabelle verwenden

Verwenden Sie `aiSdkDecisions(model)` aus `@agent-inside/core/ai-sdk`, wenn der Anbieter strukturierte Ausgaben unterstützt. Klassifizierung und Überprüfung nennen dieses Modell und tragen zur Nutzung der Runde bei.

Für eine app, die bereits über ihr chat-transkript verfügt, laden sie autorisierte zeilen in chronologischer reihenfolge. Erstellen Sie einen Adapter pro Anfrage. Jede Zeile hat eine eindeutige Zeichenfolge-ID, eine Benutzer- oder Assistentenrolle und Textinhalt.

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools }).threads({ conversations: history.conversations })
const turn = await agent.run(message, { threadId: history.threadId, scope: [session.tenantId, session.userId] })
if (turn.finishReason === 'completed') {
  await appendPair(message, turn.text, history.checkpoint())
}
```

Die temporäre Thread-ID gehört zu dieser Anforderung. Speichern Sie das neue Nachrichtenpaar und jeden neuen Checkpoint atomar gegen die Version, die Sie gelesen haben. Behalten Sie den vorherigen Checkpoint, wenn kein Ersatz zurückgegeben wird. Der Checkpoint verweist auf eine Assistenten-Zeilen-ID. Laden Sie komplette Paare einschließlich dieser Zeile. Verwenden Sie einen langlebigen ThreadStore für Unterbrechungen oder Wiederherstellung.

### Ein langes Dokument lesen

Verwenden Sie `textPage(source, offset)` aus `@agent-inside/core/context` in einem Lesewerkzeug. Akzeptieren Sie einen optionalen ganzzahligen Offset, der bei Null beginnt. Sagen Sie dem Modell, dass es das zurückgegebene `nextOffset` unverändert für die nächste Seite übergeben soll, wobei die gleiche Dokumentversion und die gleichen Filter beibehalten werden. Ein Null Cursor markiert das Ende. Überprüfen Sie den Zugriff bei jedem Lesen erneut. Das standardmäßige 8 KiB-Budget enthält JSON-Ausstieg und den Cursor. Verwenden Sie das dritte Argument, um Raum für andere Beweise zu lassen. Eine Seite ist ein Auszug und kann keine Summen für die gesamte Quelle festlegen.

Wenn das Routing einen Read auf dem AI SDK-Pfad auswählt, hält ein nicht leeres `nextCursor` oder eine positive Ganzzahl `nextOffset` diesen Read für einen anderen Aufruf bereit. Das Modell kann von der aktuellen Seite aus antworten. Jeder zusätzliche Aufruf erfordert noch eine Überprüfung und zählt zu den Turn-Limits.

Zum Ändern von Listen verwenden Sie `pageToolResult(await search(filters), cursor)` aus `@agent-inside/core/tools`. Autorisieren und abrufen auf **jeder Aufruf**. Kleine JSON Ergebnisse gehen durch. Größere geben einen JSON-Auszug in `text` und einen opaken `nextCursor` zurück. Sagen Sie dem Modell, dass es die Filter fixiert halten soll, verwerfen Sie frühere Auszüge, wenn `restarted` wahr ist, und stoppen Sie bei einem Null-Cursor. Verwenden Sie deterministische Ordnung. Der Cursor erkennt Inhaltsänderungen und gewährt keinen Zugriff.

Verwenden Sie den Eingabenamen `cursor` für automatische Neustarts. Innerhalb einer Runde ersetzt ein Neustart in Modelleingabe und gespeicherten Gesprächsnachweisen frühere Seiten desselben Tools mit denselben Filtern. Das Ausführungsjournal erfasst weiterhin jede Abfrage. Fünf Schritte erlauben ohne Wiederholungen vier Seitenanfragen und eine Antwort. Die Zahl sichtbarer Tools ändert das Schrittlimit nicht. Geben Sie für größere Vergleiche eine kompakte Projektion oder ein Aggregat zurück. Fehlt eine Seite, ist keine vollständige Summe möglich.

Setzen Sie `paginate: true` in der Definition einer Abfrage mit großem JSON-Ergebnis. Chat- und MCP-Tools akzeptieren dann optional `cursor` und liefern dieselben Seiten wie eine direkte Bindung. Lassen Sie die Option bei nativen Cursorn aus. Verwenden Sie für eigene Lesefunktionen `pageCursor` aus `@agent-inside/core/tools` als Schema des Felds `cursor`. Automatische Paginierung akzeptiert geschlossene oder unbekannte Felder entfernende Objektschemata mit Feldprüfungen. Verwenden Sie für Prüfungen ganzer Objekte, offene Objekte oder eigene Cursor explizit `pageToolResult`, damit Transportfelder keine Geschäftsregel erfüllen können.

### Aktionsidentität und Benachrichtigungen

Bewahren Sie genehmigte Aktionseingaben nach Schematransformationen auf JSON auf. Verwenden Sie Arrays für Sammlungen und ISO-Strings für Daten. Object Key Order kann zwischen Genehmigung und Versand variieren. Die Array-Ordnung ist signifikant. Eine Quittung ist Single-Use. Die optionale `onActionStart` bei einer gebundenen Operation ist eine Best-Effort-Benachrichtigung. Ausnahmen und abgelehnte Versprechungen davon stoppen ein Schreiben nicht. Setzen Sie alle Zulassungsentscheidungen in die Autorisierungs- und Genehmigungsrückrufe ein.

## Öffentliches Ergebnis validieren

Setzen Sie `outputSchema` für eine portable Abfrage, um ihr Ergebnis vor Paginierung, Verlaufsspeicherung oder Übergabe an Chat und MCP zu validieren oder zu transformieren. Alle Standard Schema-Validatoren einschließlich asynchroner sind zulässig. Bei fehlgeschlagener Validierung wird das Ergebnis zurückgehalten.

```ts
const stock = tool({
  kind: ToolKind.Read,
  description: 'Check warehouse stock',
  inputSchema: z.object({ sku: z.string() }),
  execute: ({ sku }) => inventory.find(sku),
  outputSchema: z.object({ quantity: z.number().int() }),
});
```

Bei Aktionen validiert `outputSchema` nur die von `toModelOutput` explizit ausgewählten Felder. Wenn die Projektion oder Validierung nach dem Schreiben fehlschlägt, erhalten Standalone- und MCP-Aufrufe nur `{ status: 'completed' }`. Verwenden Sie für den Chat ein [Klagebeantwortung](conversations.md#actions-and-existing-tools). Vorschläge können kein Output-Schema haben.

## Bildschirm auf das aktuelle Geschäft beschränken

Eine Servicekraft kann Bestände prüfen, die Leitung zusätzlich Flaschen reservieren. Teilen Sie eine Tool-Zuordnung zwischen Chat und MCP. Prüfen Sie mit `enabled` die aktuelle Shopzugehörigkeit. [Bestehende Tools migrieren?](tool-migration.md)

Definieren Sie den Vorgang einmal. Für Schreibzugriffe siehe [Freigabe und Wiederherstellung](confirmation.md).

Geben Sie einem Tool optional ein lesbares `title`. Verwenden Sie `event.title ?? event.name` auf `tool.started` und `tool.completed`. Zeigen Sie `interrupt.title`, falls vorhanden, über Freigabezusammenfassung, Änderungen und Warnungen. Verwenden Sie für Aufrufe weiter den Zuordnungsschlüssel. MCP-Clients erhalten denselben Titel in `tools/list`.

Übergeben Sie vertrauenswürdige Dienste pro Durchlauf in `context`. Eine Ansicht kann bei eigenem Anfrageschema, typisierter Antwort oder Autorisierung pro Anfrage portable Abfragen nutzen. Der Server stellt nach Authentifizierung einen vertrauenswürdigen Shop bereit.

```ts
import { createAgent } from '@agent-inside/core';
import { tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

type Shop = { name: string; canReadInventory: boolean; count(item: string): Promise<number> };
const stock = tool({
  enabled: (context: Shop) => context.canReadInventory,
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

// Resolve access from the trusted request context on every turn.
type CurrentAccess = () => Promise<{ shop: Shop } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  const agent = createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock },
  });
  return async (request: Request) => {
    const access = await currentAccess();
    if (!access) return new Response('Forbidden', { status: 403 });
    return agent.handle(request, { context: access.shop });
  };
}
```

Der authentifizierte Shopdienst übernimmt die Abfrage. Registrieren Sie sie nur für den aktuellen Shop als Ziel. Kann die Anfrage einen anderen Shop benennen, prüfen Sie vor der Bestandsrückgabe das Ziel mit der vorhandenen App-Prüfung.

Die Ansicht nutzt das validierte `{ stock: 12 }` als Nachweis für eine geprüfte Antwort. Dasselbe Tool liefert den Datensatz direkt über MCP. Übergeben Sie in jeder Runde aktuellen Kontext an `handle`. Siehe [eigene Anfragen](screen.md#custom-requests).

### Zusammengehörige Lesezugriffe prüfen

Eine Gruppenliste kann einen `groupId` zurückgeben, den ein Store-Lookup akzeptiert. Beschreiben Sie, was die Tools tun und deklarieren Sie ihre Inputs und öffentlichen Outputs. Zum Beispiel kann der Prüfer diese Signaturen für die in einem Schritt angebotenen Lesevorgänge sehen.

```text
listGroups() -> { groupId, name }[]
listStores(groupId) -> { storeId, name }[]
getStock(storeId) -> number
listTags() -> string[]
```

Direkte und AI SDK-Agenten leiten diesen Kontext ab, wenn mehrere Lesevorgänge verfügbar sind und mindestens einer ein öffentliches Ausgabeschema deklariert. Die Zusammenfassung zeigt Feldnamen, primitive Typen und Arrays. Es werden Rekordwerte weggelassen. Ein schreibgeschützter Katalog, der diese Bedingungen erfüllt, lässt die erste Wahl der Generation, so dass das Modell mit einer Voraussetzung beginnen kann. Gemischte Kataloge behalten ihre übliche Klassifizierung.

Der Prüfer erhält die Zusammenfassung nur, wenn sie innerhalb von 4.096 UTF-16-Codeeinheiten passt und jede JSON-kodierte Signatur plus einen Trenner zählt. Das Weglassen einer großen Zusammenfassung ändert weder die erste Wahl noch das Schrittlimit.

Passende Feldnamen verleihen keine Berechtigungen. Validieren Sie den angeforderten Datensatz in der Anwendung. Wenn keine autorisierte Quelle eine Tatsache feststellen kann, kann der Agent diese Einschränkung erklären. Wiederholte Ablehnungen derselben Lektüre und Argumente führen zu einer überprüften Erklärung. Ein erforderlicher Lookup mit einer Generation hat Reserven hinterlassen, die zur Erklärung führen.
