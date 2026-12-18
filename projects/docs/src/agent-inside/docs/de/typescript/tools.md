---
title: "Tools mit gemeinsamem Geltungsbereich definieren"
sourceRevision: 4892036d0fdfeaa8c992d11a83de69583ac794308caf450fd9b9328c6473f843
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

Verwenden Sie den `Venue`-Typ Ihrer Anwendung. `tools` an beide Konstruktoren übergeben. Für den manuellen Zugriff verwenden Sie `agent.run(message, { context })` und `mcp.handle(request, { context, allowedTools: ['tables'] })`. Mit der Authentifizierung, liefern Kontext durch die bestehende Zugangsrichtlinie.

Lassen Sie `enabled` für das übliche Verhalten aus oder verwenden Sie `false`, um ein Tool zu deaktivieren. Ein synchrones Prädikat kann mehr als einmal laufen. Halten Sie es frei von I / O und Nebenwirkungen. Deaktivierte Tools werden aus der Modell- und MCP-Liste ausgeblendet und direkte Aufrufe werden blockiert. Bewahren Sie die Autorisierungs- und Zielüberprüfungen in Ihrem Dienst auf. Verfügbarkeit kann nur den Zugang verengen.

Mit [manuelle Genehmigung](http.md#per-user-tool-permissions) lässt das Ändern von `enabled` allein frühere Tool-Ergebnisse in der Konversation. Wenn sich der Zugriff ändert, aktualisieren Sie `allowedTools`, verstecken Sie das alte Transkript und starten Sie einen neuen Thread. Wenn die gleichen Tools unterschiedliche Datensätze anzeigen, ändern Sie auch die Berechtigungsversion in `scope`. Die Partitionshistorie der authentifizierten Agenten nach der Liste der effektiven Tools.

Für ein [Custom Screen](screen.md) übergeben Sie den gleichen Host-Kontext an `prepare`. Geben Sie für einen Antwortplan bei jedem Aufruf dasselbe `context` an `run` oder `handle` an. Erfassen Sie die Historie auf denselben autorisierten Benutzer. Die Verfügbarkeit wird vor der Klassifizierung und Erzeugung überprüft.

## Änderungen vorab abfragen

Ein Gast fragt: „Was würden vier kosten? Der Buchungsservice zitiert 19.500 Yen für vier, bis 8.000 Yen von 11.500 Yen für zwei. Geben Sie auf dem Server Ihr bestehendes `BookingService` als `context.booking` für die ausgewählte Reservierung des Gastes an. Seine `quote`-Methode liest die aktuelle Buchung und berechnet die neue Summe, ohne etwas zu sparen.

```ts
import { ToolKind, tool, createToolCatalog, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type BookingContext = ToolContext<{ booking: BookingService }>;

const updateBooking = tool({
  kind: ToolKind.Action,
  description: 'Change the party size of the selected booking',
  inputSchema: z.strictObject({ guests: z.int().min(1) }),
  outputSchema: z.object({ guests: z.int(), totalJPY: z.int() }),
  approval: 'required',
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

const bookingTools = createToolCatalog({
  update: {
    tool: updateBooking,
    permissions: ['booking.change'],
    preview: { permissions: ['booking.view'] },
  },
});
```

Übergeben Sie `bookingTools` als `tools` mit Ihrem [Authentifizierungsrichtlinie](../../sdk/typescript/auth/README.md#in-app-conversations). Für "Ändern Sie es zu drei", [Pause für die Bestätigung](confirmation.md) und zeigen Sie die zurückgegebenen Änderungen an. Binden Sie die Revision an die Buchung und den angegebenen Preis. Nach der Genehmigung muss `booking.change` den Zugriff erneut überprüfen, diese Überarbeitung überprüfen und die Änderung einmal pro idempotency-Schlüssel in derselben Transaktion anwenden. Der Service gibt die bestätigte Gästezahl und Gesamtsumme in Yen zurück. Nur diese beiden Felder des Empfangs werden für die Outputvalidierung projiziert.

Für einen wiederverwendbaren Eintrag verwenden Sie `satisfies ToolRegistration` aus `@agent-inside/core`, um beide Grants zu überprüfen und gleichzeitig den abgeleiteten Vorschaunamen beizubehalten. Inline-Einträge benötigen keine Anmerkungen.

Der Callback auf die Aktion berechnet die Effekte. Die `preview`-Richtlinie des Katalogs veröffentlicht ein Lesezeichen mit dem Namen `preview_update`. Lassen Sie die Richtlinie weg, um eine Genehmigungsanzeige privat zu halten. Namenskollisionen scheitern an der Registrierung. Geben Sie in einem Scoped-Katalog dem Read seine eigenen Scopes und überprüfen Sie das Ziel im gemeinsamen `authorize`-Callback für beide Namen. Siehe [Projektzugang](../../examples/typescript/access.mjs).

Da beide Operationen verfügbar sind, erklärt das Framework, dass eine explizite Änderung direkt zur Aktion führen kann und dass eine vorherige Vorschau nicht erforderlich ist. Es erwähnt die erforderliche Bestätigung, wenn bekannt. Mit nur dem Lesen gibt es keine Einladung, eine versteckte Aktion aufzurufen. Es ist keine schnelle Konfiguration erforderlich. Diese Beschreibungen leiten die Auswahl. Sie können die Absicht des Benutzers nicht feststellen. Sofortiges Schreiben zurückhalten, bis der Host eine Ausführungsanforderung erstellt hat. Behalten Sie die Folgeänderungen hinter der Genehmigung.

Für einen benutzerdefinierten Namen, eine Standalone-Prognose oder einen Read, der an `catalog.read` übergeben wurde, leiten Sie `quote: previewOf(updateBooking)` ab, bevor Sie Berechtigungen registrieren. Importieren Sie `previewOf` aus `@agent-inside/core/tools`. Explizite Aliase haben unabhängige Beschreibungen.

Das Lesen führt die gleiche Eingabevalidierung, Genehmigungsrichtlinie und Vorschau aus. Es gibt nur Zusammenfassungen, Änderungen und Warnungen zurück. Es verbraucht niemals eine Genehmigung oder ruft ausgeführt auf, auch wenn die Genehmigung optional ist. Behandeln Sie diese Anzeigefelder für jeden Empfänger als öffentlich. Lassen Sie die Lektüre überall dort aus, wo sie unsicher ist. Liefern Sie Read-Only-Services für die Richtlinie und Vorschau. Ein Callback ist Anwendungscode und die Bibliothek kann nicht verhindern, dass sie E-Mails sendet oder eine Karte auflädt.

Verwenden Sie `summary` für das Ziel. Setzen Sie Fakten, die eine Entscheidung beeinflussen, in `changes` ein. Jeder Eintrag hat einen `before`, einen `after` oder beides. Ein verschachtelter Wert hält eine Frist zusammen mit seiner Zeitzone und Gebühr. Verwenden Sie `warnings` für Unsicherheiten, z. B. für eine Lieferung, die nicht garantiert werden kann. Lassen Sie unbekannte Werte weg, anstatt sie als Null zu behandeln. Fügen Sie alle Nebenwirkungen hinzu, die der Gast vor der Bestätigung kennen sollte.

```js
const additionalChanges = {
  notification: { after: { channel: 'email', recipients: 3 } },
  cancellation: { after: { through: '2026-12-23T23:59:59+09:00', feeJPY: 0 } },
}
```

Vergleichen Sie die Ausgabenlimits mit der angegebenen Summe von 19.500 Yen im Host, auch wenn das Modell eine andere Zahl meldet.

## Integrierte Lesezugriffe

Core löst relative Daten in `z.iso.date()`-Feldern automatisch mit dem konfigurierten Kalender auf. Es ist kein Datums-Tool erforderlich. Handelstage und Schließungen hängen von den Geschäftsregeln der App ab.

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

Geben Sie nur für diesen Anfrage autorisierte Bemerkungen an. Ein unbekannter `readTurn`-Index oder eine explizite Null übergibt `undefined` an `project`. Das Auslassen des Feldes scheitert an der Validierung. Keine andere Runde wird ersetzt. Es handelt sich dabei um unpermissioned reads. Belassen Sie den privaten Verlauf im Chat und verwenden Sie `createToolCatalog` für Tools, die deklarierte Berechtigungen erfordern.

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

Für [Agent Inside Authent](../../sdk/typescript/auth/README.md) registrieren Sie jedes geschützte Tool mit `createToolCatalog` wie im folgenden Bildschirmbeispiel. Alle aufgelisteten Berechtigungen sind erforderlich. Mehrere Tools können sie teilen. Plain `tool()` lehnt Berechtigungserklärungen ab. Rohe `bindTools`-Adapter sollten mit `operation.permits(permissions)` filtern und dasselbe `permissions` mit `context` an `operation.execute` übergeben. Der Vorgang wird vor der Validierung, Genehmigung oder Ausführung erneut überprüft.

`tools` direkt an `createAgent({ model, tools })` oder `createMcpServer({ name, version, tools })` übergeben. Eine freigegebene Karte muss die reservierten Namen des Agenten `other`, `ask_user`, `answer_question` und `explain_blocker` vermeiden. MCP-only-Karten reservieren diese Namen nicht.

Verwenden Sie `ToolContext<Services>`, um die Abhängigkeiten jedes Handlers zu deklarieren. Für eine Karte mit Inventar- und Preishandlern benötigt TypeScript beide Dienste im Ausführungskontext und beschränkt `allowedTools` auf Schlüssel dieser Karte. Beide Pfade beschreiben die Eingabe vor der Zod-Transformation und validieren sie einmal pro Aufruf. Strenge Modellschemata können explizite Werte erfordern, bei denen sich MCP-Clients auf Standardwerte verlassen können.

Bei Modellaufrufen weist ein einfaches `z.object()` nicht deklarierte Felder zurück, bevor Zod sie entfernen kann, einschließlich Feldern für verschachtelte Objekte und Array-Elemente. Verwenden Sie `z.discriminatedUnion()` mit einem Literal- oder Enum-Tag für überlappende Objektvarianten. In einem regulären `z.union()` kann ein Validator sogar einen Literalwert erzwingen oder ersetzen. Ein Aufruf wird abgelehnt, wenn ein Kandidatenzweig ein bereitgestelltes Feld verwerfen könnte. Bei Unions ohne Tag muss auch das Parsergebnis alle übergebenen Felder enthalten. Ein Fallback darf etwa `[{ booking: "K8" }]` nicht in `["current"]` umwandeln. Benennen Sie Felder im Handler um. Wird ein Batch vor der Validierung abgelehnt und enthält eine Union ohne Tag ein Objekt oder Array mit nicht überprüfbaren Feldern, fragt der Agent nach. Verwenden Sie `z.looseObject()` oder `.catchall()` für absichtlich geöffnete Objekte.

Wenn eine Aktion oder ein Vorschlag ein nicht deklariertes Feld enthält, kann der Agent um Klärung bitten. Es kann die Operation nicht wiederholen, indem es dieses Feld fallen lässt, bis der Benutzer neue Eingaben bereitstellt. Ein Lookup oder ein falscher Wert für ein deklariertes Feld kann noch innerhalb der Gesprächsrunde korrigiert werden.

Adapterautoren können stattdessen `operations` verwenden, um auf den Namen jeder Operation, `kind`, Beschreibung, JSON Schema in `parameters` und `execute(args, { context, abortSignal })` zuzugreifen. Ungültige Argumente geben `undefined` zurück, ohne den Handler aufzurufen. Passen Sie einen optionalen `onInvalidArguments(fields)` in den Ausführungsoptionen, um diesen Fall von einem Handler zu unterscheiden, der `undefined` zurückgibt. Der Callback erhält nur deklarierte Feldnamen auf oberster Ebene und kann ein leeres Array für einen Fehler auf Objektebene erhalten. Aktionen erzwingen die Genehmigung und den [gleiche Outputpolitik](conversations.md#actions-and-existing-tools). Adapter müssen Aufrufer authentifizieren und autorisierte Tools selbst auswählen. Für Streamable HTTP übergeben Sie die gleiche Karte an [createMcpServer](../../sdk/typescript/mcp/README.md). Der MCP-Adapter überlässt die Modellausführung und -abrechnung dem externen Client.

Verwenden Sie `tool` aus `@agent-inside/core`, um jede lokale Operation zu definieren. Der AI SDK-Adapter verarbeitet Modellaufrufe und Schemakonvertierung. Core validiert die vorgeschlagenen Argumente und behält die Ausführung im Host. Wählen Sie ein [Aktion](conversations.md#actions-and-existing-tools) für Writes.

Von Anbietern gehostete Tools wie die Websuche können remote ausgeführt werden. Senden Sie nur die Provider-Fähigkeiten, die der Aufrufer möglicherweise verwendet. Die Registrierung lehnt Provider-Tools mit einer SDK-Genehmigungsanforderung ab, da die App diese Überprüfung vor der Fernausführung nicht durchsetzen kann.

Der Root `tool` akzeptiert Standardschema-Validatoren, die auch ein JSON-Eingabeschema freigeben. Es funktioniert ohne Zod oder AI SDK. Der `pageCursor`-Export aus `@agent-inside/core/tools` bleibt ein Zod-Schema für die Verwendung in Zod-Objekten.

## Datumsangaben in portablen Tools

Setzen Sie `timeZone: 'Asia/Tokyo'` auf dem Agent oder MCP-Server. Verwenden Sie weiterhin `z.iso.date()` im Tool. Der Aufrufer kann ein ISO-Datum, `today`, `yesterday`, `tomorrow`, `month_start`, `month_end`, einen Tag wie `{ dayOfMonth: 31, direction: 'next' }` oder eine Periodengrenze wie `{ period: 'last_week', edge: 'from' }` senden. Beide Richtungen beinhalten heute und überspringen Monate ohne diesen Tag. Handler und Zulassungsprüfungen erhalten ISO-Daten. Verwenden Sie `z.iso.date().meta({ relative: false })` für wörtliche Daten wie einen Geburtstag. Das ursprüngliche Zod-Schema außerhalb des Tools ist unverändert. Relative Dates arbeiten in Objekteigenschaften, einschließlich verschachtelter Objekte, Arrays, optionaler und ungültiger Felder und Vereinigungen. Geben Sie für Tupel, Datensätze und rekursive Schemata literale ISO-Daten an.

Der Standard ist UTC und Wochen beginnen Montag. Für einen anderen Handelstag übergeben Sie `calendar: { today, timeZone, weekStartsOn: 0 }` vom vertrauenswürdigen Anwendungszustand bei der Invocation. Eine gespeicherte Bestätigung behält ihr ursprüngliches Datum bei. Öffnungstage und Feiertage gehören zum Geschäft. Erhöhen Sie die Ausführungsversion, wenn Sie den Datumsvertrag für dauerhafte Operationen ändern.

### Benutzereingaben mit der Quelle abgleichen

Beschreiben Sie jedes Feld und wann es im Werkzeugschema leer bleiben soll. Unterscheiden Sie beispielsweise den tatsächlichen Bestand von einem Ziel oder einer vorgeschlagenen Änderung. Die Operation Review überprüft die vorgeschlagenen Werte mit der Konversation vor der Ausführung. Für sensible Eingaben fragen Sie auch nach dem Quellenauszug. Validieren Sie, dass es in der Anforderung auftritt, und überprüfen Sie die Datensatz-, Einheiten- und Geschäftsbeschränkungen im Tool.

## Einen Katalog über mehrere Anfragen hinweg nutzen

Wenn `inventory.read` jedem autorisierten Bestands-Lookup den gleichen Zugriff gewährt, verwenden Sie eine Berechtigungskarte wie im [Authentifizierungsbeispiel](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp). Für den Zugriff, der vom Zieldatensatz abhängt, geben Sie ein zweites Argument an `createToolCatalog`. Dieses Formular bindet die Tools an den authentifizierten Eigentümer. Bewahren Sie Benutzerdaten und -dienste im Anforderungskontext auf. Das inhaberspezifische Formular akzeptiert Lesevorgänge und Aktionen. Registrieren Sie jeden Read einmal, um seine direkte Invocation an eine Berechtigungsrichtlinie gebunden zu halten.

```ts
import { ToolKind, createToolCatalog, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  permissions: readonly string[];
  canRead(sku: string): Promise<boolean>;
  count(sku: string): Promise<number>;
};
const stock = tool({
  kind: ToolKind.Read,
  description: 'Count stock by SKU',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.count(sku),
});
const entries = { stock: { tool: stock, permissions: ['inventory.read'] } } as const;
const catalog = createToolCatalog<typeof entries, Services>(entries, {
  visible: (rule, services) => rule.permissions.every(name => services.permissions.includes(name)),
  async authorize(rule, input, services) {
    if (typeof input.sku !== 'string' || !(await services.canRead(input.sku))) {
      throw new Error('Access denied');
    }
  },
});
```

Verwenden Sie `createMcpServer({ name, version, catalog })` für einen Arbeitsbereich. Für den in-app-chat erstellen sie den agenten einmal mit `tools: catalog.tools`. Binden Sie das Gespräch an einen Server-abgeleiteten Besitzer und eine einzigartige Mitgliedergeneration bei jeder Anfrage.

```ts
await agent.run(message, {
  ...catalog.access(services, approve),
  scope: [tenantId, userId, membershipId],
  threadId,
});
```

Katalogagenten erfordern einen Umfang, einschließlich `startThread` und `resumeThread`. Starten Sie einen neuen Thread nach einem Mitgliedschaftswechsel. Alte, nicht erfasste Kataloggeschichten sind unzugänglich. Kopieren Sie sie nicht in einen neuen Bereich ohne Eigentumsnachweis.

Das Weglassen des Genehmigungsaufrufs pro Anforderung macht den Katalog schreibgeschützt. Eine Katalogberechtigung ist ein Application Policy Label. Der Host authentifiziert den Aufrufer und entscheidet, auf welche Geschäftsdatensätze er zugreifen kann.

Wenn ihr chat bereits eine lesung auswählt, übergeben sie seine registrierte definition an `await catalog.read(stock, { sku: 'red' }, services)`. Dieser überprüft das Schema, die Sichtbarkeit und die Live-Berechtigungen im gleichen Umfang wie MCP. Verwenden Sie das ursprüngliche Definitionsobjekt. Kopien, nicht registrierte Lesevorgänge und Aktionen werden abgelehnt. Projizieren Sie nur die Felder, die die Antwort benötigt, bevor Sie das Ergebnis an ein Modell übergeben.

Für einen freigegebenen Geschäftskalender legen Sie `calendar: services => ({ timeZone: services.timeZone })` im Katalog fest. Sowohl `catalog.read` als auch `catalog.access` verwenden es, einschließlich des MCP-Katalogadapters. Setzen Sie `today` nur dann, wenn das Geschäftsdatum explizit bekannt ist.

Für einen Benutzer, der nur einen von mehreren Shops bearbeiten kann, verwenden Sie diese Schecks.

1. `visible(rule, services)` prüft, ob ein Shop die Operation erlaubt.
2. `authorize(rule, input, services)` überprüft den spezifischen Shop und wirft auf Ablehnung. Geben Sie nichts zurück auf Erfolg. Jeder zurückgegebene Wert, einschließlich eines booleschen, schlägt den Scheck fehl. Der optionale `scope(services, work)` kann diese Lesevorgänge an die primäre Datenbank weiterleiten.
3. Überprüfen Sie für eine Aktion das Ziel in `authorize`. Verwenden Sie `approval: 'not_required'`, wenn der Host den gesamten Bestätigungsfluss verwaltet. Ein Tool, das eine eigene Bestätigung benötigt, kann nicht durch den Katalog-Callback freigeschaltet werden. Der Host muss einen Genehmigungs-Callback über `catalog.access(services, approve)` bereitstellen. Geben Sie nur einen Schlüssel zurück, nachdem Sie eine vertrauenswürdige Genehmigung für diesen Vorgang und seine validierten Argumente überprüft haben. Eine konfigurierte Vorschauüberprüfung muss den Vorgang zulassen, bevor der Katalog diese Quittung verbraucht. Ein besitzergebundener Katalog lehnt in `approvedAction` gewickelte Aktionen ab, da der Katalog bereits die Quittung verbraucht.
4. Nach der Genehmigung prüft die Laufzeit den Zugang vor dem Aufruf erneut. Verwenden Sie `execute(input, { context, idempotencyKey })`, um die genehmigte Änderung anzuwenden.
5. Während der Wiederherstellung überprüft der Katalog die Sichtbarkeit und gewährt innerhalb von `scope`. Die ursprüngliche Eingabe ist möglicherweise nicht mehr verfügbar. Der `reconcile` des Hosts muss den Schlüssel im authentifizierten Mandanten nachschlagen und den Zugriff des aktuellen Benutzers auf diese Quittung überprüfen. Die ursprüngliche Zielüberprüfung in `authorize` gewährt keinen Zugriff auf eine Quittung.

Durchsetzung von Eigentum, Revisionen und Idempotenz bei der Geschäftstransaktion. Wählen Sie öffentliche Felder für Standalone- und MCP-Aufrufe mit `toModelOutput`.

### Ein bestehendes AI SDK-Modell und eine Nachrichtentabelle verwenden

Verwenden Sie `aiSdkDecisions(model)` aus `@agent-inside/core/ai-sdk`, wenn der Anbieter strukturierte Ausgaben unterstützt. Klassifizierung und Überprüfung nennen dieses Modell und tragen zur Nutzung der Runde bei.

Für eine app, die bereits über ihr chat-transkript verfügt, laden sie autorisierte zeilen in chronologischer reihenfolge. Erstellen Sie einen Adapter pro Anfrage. Jede Zeile hat eine eindeutige Zeichenfolge-ID, eine Benutzer- oder Assistentenrolle und Textinhalt.

```ts
const history = messageHistory(rows, previousCheckpoint) // @agent-inside/core
const agent = createAgent({ model, tools, storage: { conversations: history.conversations } })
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

Verwenden Sie den Eingabenamen `cursor` für die automatische Neustartbehandlung. Innerhalb einer Gesprächsrunde ersetzt ein Neustart frühere Seiten des gleichen Tools und filtert die Modelleingabe und die gespeicherten Konversationsnachweise. Das Ausführungsjournal zeichnet weiterhin jedes Lesen auf. Die standardmäßig verwaltete Schleife kann drei 8 KiB-Seiten lesen und in vier Schritten antworten. Ein schreibgeschützter AI SDK-Katalog mit mehreren Lesevorgängen und mindestens einem öffentlichen Ausgabeschema erhält standardmäßig fünf Schritte, genug für vier Lesevorgänge und eine Antwort. Explizite Grenzwerte gelten weiterhin. Für größere Vergleiche geben Sie eine kompakte Projektion oder ein Aggregat aus dem Tool zurück. Eine fehlende Seite kann keine vollständige Gesamtsumme unterstützen.

Für ein Lesen, das einen großen JSON-Wert zurückgibt, setzen Sie `paginate: true` auf seine Definition. Chat- und MCP-Tools akzeptieren dann ein optionales `cursor` und geben die gleichen Seiten zurück. Vertrauenswürdige `catalog.read`-Aufrufe validieren und autorisieren weiterhin die ursprüngliche Eingabe und geben das vollständige Ergebnis zurück. Lassen Sie diese Option für native Cursoren deaktiviert. Verwenden Sie für ein benutzerdefiniertes Lesen `pageCursor` aus `@agent-inside/core/tools` als Schema für das Feld `cursor`. Automatisches Paging akzeptiert geschlossene oder Stripping-Objektschemata mit Feld-Level-Checks. Verwenden Sie `pageToolResult` explizit für Ganzobjekt-Verfeinerungen, offene Objekte oder benutzerdefinierte Cursoren, damit Transportfelder eine Geschäftsregel nicht erfüllen können.

Das Hinzufügen von Feldern über `guardReads` erfordert ein geschlossenes Objekt mit Feldebenenvalidierung. Deklarieren Sie für Ganzobjektregeln alle Felder explizit, verfeinern Sie nur die Geschäftsfelder und autorisieren Sie das Ziel mit dem Kontext in `execute`. Ein Wächter mit leeren Feldern sieht nur ein leeres Objekt und den Kontext.

### Aktionsidentität und Benachrichtigungen

Bewahren Sie genehmigte Aktionseingaben nach Schematransformationen auf JSON auf. Verwenden Sie Arrays für Sammlungen und ISO-Strings für Daten. Object Key Order kann zwischen Genehmigung und Versand variieren. Die Array-Ordnung ist signifikant. Eine Quittung ist Single-Use. Die optionale `onActionStart` bei einer gebundenen Operation ist eine Best-Effort-Benachrichtigung. Ausnahmen und abgelehnte Versprechungen davon stoppen ein Schreiben nicht. Setzen Sie alle Zulassungsentscheidungen in die Autorisierungs- und Genehmigungsrückrufe ein.

## Öffentliches Ergebnis validieren

Setzen Sie `outputSchema` auf ein tragbares Lesegerät, um das Ergebnis zu validieren oder zu transformieren, bevor Sie paging, History oder Lieferung an Chat und MCP. Das Schema kann ein beliebiger Standardschema-Validator sein, auch asynchrone. Eine fehlgeschlagene Validierung hält das Ergebnis zurück. Ein vertrauenswürdiges `catalog.read` erhält den validierten, unpaged Wert.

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

Ein Server kann den Bestand überprüfen, während ein Manager auch Flaschen reservieren kann. Verwenden Sie einen gemeinsamen Katalog für Chat und MCP und gewähren Sie jeder Person nur die zulässigen Vorgänge. [Migration bestehender Tools?](tool-migration.md)

Definieren Sie die Operation einmal mit Core. Für einen geschützten Katalog registrieren Sie `{ tool: operation, permissions: ['inventory.read'] }` unter seinem öffentlichen Namen. Alle aufgelisteten Berechtigungen müssen aktuell sein. Ein Lookup kann ohne Genehmigung laufen. Ein Schreibvorgang muss [seine Genehmigungspolitik](confirmation.md) deklarieren.

Geben Sie einem Tool ein optionales `title` für Menschen. Verwenden Sie `event.title ?? event.name` auf `tool.started` und `tool.completed`. Zeigen Sie `interrupt.title` an, wenn es über der Genehmigungszusammenfassung, Änderungen und Warnungen vorhanden ist. Verwenden Sie den Kartenschlüssel für Aufrufe und Berechtigungen. MCP-Clients erhalten den gleichen Titel in `tools/list`.

Für ein normales Gespräch mit dem geschützten `stock`-Tool unten übergeben Sie `auth` an `createAgent` und ein vertrauenswürdiges `principal` an `run`. Siehe [In-App-Gespräche](../../sdk/typescript/auth/README.md#in-app-conversations). Ein Bildschirm kann tragbare Lesevorgänge verwenden, wenn er ein benutzerdefiniertes Anforderungsschema, eine typisierte Antwort oder eine Autorisierung pro Anfrage benötigt. Der Server liefert nach der Authentifizierung einen vertrauenswürdigen Shop.

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, draftReply, definePermissions, tool, ToolKind, type ToolContext } from '@agent-inside/core';
import { workersProvider, type WorkersProviderBinding } from '@agent-inside/core/cloudflare';
import { z } from 'zod';

const Permission = { InventoryRead: 'inventory.read' } as const;
const { isPermission } = definePermissions(Permission);
type Shop = { name: string; count(item: string): Promise<number> };
const countStock = tool({
  kind: ToolKind.Read,
  title: 'Check stock',
  description: 'Count an item at the selected shop.',
  inputSchema: z.strictObject({ item: z.string().trim().min(1) }),
  outputSchema: z.object({ stock: z.number().int() }),
  async execute({ item }, { context }: ToolContext<Shop>) {
    return { stock: await context.count(item) };
  },
});

const { stock } = createToolCatalog({
  stock: { tool: countStock, permissions: [Permission.InventoryRead] },
});

// Lösen Sie den Zugriff aus dem vertrauenswürdigen Anforderungskontext auf jeder Runde.
type CurrentAccess = () => Promise<{ shop: Shop; permissions: readonly string[] } | null>;

export function inventory(ai: WorkersProviderBinding, gateway: string, currentAccess: CurrentAccess) {
  return createAgent({
    model: workersProvider(ai, gateway),
    tools: { stock: draftReply(stock, { instructions: 'Explain the current stock.' }) },
    request: {
      schema: z.object({ message: z.string().trim().min(1) }),
      async prepare({ message }) {
        const access = await currentAccess();
        if (!access) return new Response('Forbidden', { status: 403 });
        return { message, context: access.shop, permissions: access.permissions.filter(isPermission) };
      },
      reply: (message, details) => ({ message, fields: [], action: null, ...details }),
      guard: {
        fields: { shop: z.string().nullable() },
        check({ shop: requested }, current: Shop) {
          if (requested !== null && requested !== current.name) return 'Select that shop first.';
        },
      },
    },
  });
}
```

Das freigegebene `stock`-Tool gibt nur öffentliche Fakten wie `{ stock: 12 }` zurück. Registrieren Sie es direkt bei MCP oder einem Agenten. Auf einem Bildschirm übergibt `draftReply` diese Fakten an einen überprüften Entwurf und formatiert den akzeptierten Text mit `reply`. Stellen Sie `includeQuestion: false` ein, um die letzte Frage aus der Entwurfseingabe wegzulassen. Der Bildschirmschutz läuft vor dem Lesen. Eine Wächterverweigerung überspringt die Ausarbeitung. Verwenden Sie `fromEvidence` direkt nur in bildschirmspezifischen oder strukturierten Handlern. Beweise können nicht als Werkzeugergebnis serialisiert werden.

Geben Sie aktuelle Serverberechtigungen von `prepare` für geschützte tragbare Lesevorgänge zurück. Jede deklarierte Berechtigung ist vor dem Routing erforderlich. Durch das Auslassen von Berechtigungen werden nur nicht markierte tragbare Lesevorgänge ausgewählt. Eine leere Liste verbirgt alle tragbaren Lesevorgänge. Portable Aktionen und Vorschläge können nicht auf diesem Read-Only-Pfad laufen.

Registrieren Sie ein anderes Tool in `tools`, um den gleichen Scheck zu erben. Das optionale `guard` erweitert das Zod 4-Objekt jedes Tools um freigegebene Felder, validiert alle Eingaben, überprüft den Umfang und entfernt dann die freigegebenen Felder vor der Ausführung. Eine zurückgegebene Nachricht oder Antwort stoppt den Aufruf. Der Server muss weiterhin jede Operation autorisieren. In der Restaurant-App befreit `policies` ausdrücklich die wenigen Tools, die keinen Zweignamen mit `scoped: false` akzeptieren.

Registrieren Sie hier nur schreibgeschützte Server-Tools mit validierten Eingaben. Provider-Tools und SDK-Genehmigungsflüsse werden abgelehnt. Strings durchlaufen `reply`, strukturierte Antworten und `fromEvidence`-Ergebnisse durchlaufen unverändert, und ein fehlendes Ergebnis erfordert eine Wiederholung. Zur HTTP-Lieferung siehe [Zollanmeldungen](screen.md#custom-requests).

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
