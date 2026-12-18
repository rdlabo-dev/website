---
title: "Eigene Anfragen verwenden und Aktionen auf dem Bildschirm vorschlagen"
sourceRevision: dc60ec9b1a3bf50e259d042d0abb5cfda9cc19a1841a1d75e9c82477c47a250c
---

Bei „Trag vier ins Formular ein“ bleibt der Gast auf der Buchungsseite und sieht die eingetragene Personenzahl. Er kann sie noch ändern oder die Seite ohne Speichern verlassen.

Verwenden Sie diesen Pfad, wenn die App validierte Vorschläge für sichtbare Kontrollen benötigt. Core schlägt ein Steuerelement oder Felder vor. Die app besitzt die seite, sichtbarkeit, berechtigungen, lokalisierung, bestätigung und einreichung. Plain conversation und strukturierte textantworten erfordern keine bildschirmkonfiguration.

Verwenden Sie `tool({ kind: ToolKind.Proposal, description, inputSchema })` für einen Vorschlag ohne Handler. Ein vorgeschlagener Formwert gewährt keine Erlaubnis zum Schreiben. Für ein [bestätigte Maßnahme](confirmation.md) zeigen Sie die Interrupt-Zusammenfassung, Änderungen und Warnungen erneut an, wenn sich seine ID ändert. Halten Sie den Genehmigungsbutton von den modellgenerierten Steuerungen getrennt.

Beginnen Sie mit dem [Inventarbildschirm](../../examples/typescript/screen.mjs), um einen autorisierten MCP-Read wiederzuverwenden. Verwenden Sie den [Shared Checks Beispiel](tools.md#define-tools-that-share-a-scope) mit `assistant.handle(request)`. Der `prepare`-Callback läuft nach Eingabevalidierung und Ratenbegrenzung. Erstellen Sie sein Ergebnis aus vertrauenswürdigen Einstellungen und verbreiten Sie die Anfrage niemals in sie.

Wenn Middleware den aktuellen Shop bereits geladen hat, geben Sie ihn als `{ context }` an `run(input, { context })`, `handle(request, { context })` oder das serverseitige `plan(input, { context })` weiter. Der Handler ruft `prepare(input, context)` oder `prepare(input, question, context)` mit einem Transkript auf. Das letzte Argument ist `null`, wenn es weggelassen wird. Ein Feld im Request Body kann es nicht bereitstellen.

Geben Sie den autorisierten Kontext für diese Gesprächsrunde zurück, um die vorhandenen Überprüfungen der App mit `enabled`, dem Wächter und dem Lookup zu teilen. Zum Beispiel kann ein Personal-only-Bildschirm diesen Callback verwenden.

```ts
prepare({ message }, context) {
  if (!context || !canViewStock(context)) return new Response(null, { status: 403 });
  return { message, context };
}
```

Sie können weiterhin Dienste in `prepare` laden. Geben Sie nur öffentliche Routing-Hinweise in `facts` zurück. Kopieren Sie niemals einen privaten Kontext in modell-sichtbare Felder.

Für eine Antwort, die keinen Modellaufruf benötigt, importieren Sie `immediateReply` aus `@agent-inside/core` und geben `immediateReply(data)` aus `prepare` zurück. Geben Sie die öffentlichen Antwortfelder an, die Ihr Kunde erwartet. Der Handler sendet JSON mit `meta.threadId`, das auf `null` und Null-Token eingestellt ist, auch wenn der Client einen Fortschrittsstrom akzeptiert. Ein roher `Response` ist für 4xx- und 5xx-Fehler reserviert.

- `prepare` gibt ein privates `context` für Tools zurück. Durch die Rückgabe von `context: null` wird die gesamte registrierte Tool-Zuordnung deaktiviert. Um schreibgeschützte Renderer auch ohne einen ausgewählten Datensatz anzubieten, geben Sie eine separate Lese-Tool-Map von `presentation(input, context)` zurück. Diese Tools laufen außerhalb des Shared Guard und erhalten automatisch keinen privaten Kontext. Verwenden Sie nur autorisierte Daten in ihren Schließungen. Portable Reads können anzeigensichere Fortschritte mit `await progress?.('inventory')` innerhalb von `execute(args, { context, progress })` melden.
- `facts` enthält öffentliche Routing-Hinweise. Verwenden Sie `selection: { kind: "invoice" }` für einen ausgewählten Datensatz auch in der ersten Runde. Die Laufzeit schließt keine Auswahl aus Feldnamen ab.
- Setzen Sie `timeZone` einmal für kalenderbewusste Anforderungen. Ein vertrauenswürdiges `calendar.today` oder `calendar.timeZone` in `prepare` überschreibt die Standardwerte für diese Gesprächsrunde. Tools und Modelleingabe verwenden den gleichen Datumsanker. Halten Sie `today` und `timeZone` aus Ihren Daten heraus, um diese Standardwerte zu verwenden.
- Setzen Sie öffentliche Beweise, die von jedem Lookup in `sharedData` benötigt werden. Der Klassifikator erhält immer noch nur Routing-Fakten. Ein Lookup ohne `data` erbt den vollen Turn-Eingang. Stellen Sie `lookup.data` ein, um es auf diese Felder zu beschränken und Beweise zu teilen. Verwenden Sie `data: {}` für gemeinsame Beweise allein. Explizite Felder haben Vorrang vor gemeinsam genutzten Standardwerten.
- Ein direkter Lesevorgang erbt `readInstructions`, fällt zurück auf den `instructions` des Turns. Verwenden Sie `instructions: { append: 'Preserve quantities in their original units.' }`, um eine Regel hinzuzufügen. Ein String ersetzt die Domänenanweisungen für dieses Lesen.
- Setzen Sie für ein [Tagged Transkript](context.md) `transcript: format` und verwenden Sie `prepare(input, question) { return { context: authorizedServices, data: { events: question.events } } }`, wenn die Ereignisse sicher freigegeben werden können. Core liefert die Nachricht und die Geschichte.
- Wenn Sie `history` manuell bereitstellen, geben Sie am Ende des autorisierten Dialogs die neueste Benutzernachricht an. Nur Rolle und Inhalt erreichen den Klassifikator und das Modell. Tool-Handler erhalten validierte Eingaben und den Host-Kontext. Verwenden Sie `isolated: true`, um Speicher aus einer breiteren Konversation auszuschließen. Die Laufzeit verwendet validierte Steuerelemente, Speicher und Beobachtungs-IDs, wenn vorhanden. Erlauben Sie die Vorschläge nach Einreichung erneut.
- Fügen Sie `policies: { stock: { enabled: ctx => ctx.canRead, progress: 'inventory' } }` für einen Shop mit einem `canRead`-Flag hinzu. Unbekannte Policy Keys scheitern an der Registrierung. Fehler bei der Rethrow-Berechtigung in `onToolError`.
- Standardmäßig kann Jev direkt einen gelesenen Bildschirm auswählen. Für einen eingeschränkten Lookup verwenden Sie `policies: { stock: { lookup: { key: 'inventory' } } }`. Die verfügbare Primäre liefert die Beschreibung und aktiviert den Lookup. Verwandte Tools können `topic: 'inventory'` deklarieren. Halten Sie Lookup-only-Begleiter deaktiviert, wenn ihre primären deaktiviert sind. Referenzmaterial mit `routing: 'reference'` ist vom Fallback ausgeschlossen, auch bei Versuchsreihen mit unvollständiger Klassifizierung. Geben Sie unabhängigen Primärwerkzeugen unterschiedliche Schlüssel. Mit mehreren aktiven Gruppen wählt Jev einen Schlüssel oder `other` in einer einzigen Frage. Jede Gruppe behält ihre eigenen Daten, Anweisungen und Begleiter.
- Aktivieren Sie `shareEvents: true` für ein getaggtes Transkript nur dann, wenn jedes getaggte UI-Ereignis sicher ist, um es an alle Modelllesungen zu senden. Nur der Ereignistext und der Turn-Index sind enthalten. Benutzerdefinierte Reader-Metadaten bleiben standardmäßig privat.
- Setzen Sie `instructions` und eine optionale kürzere `readInstructions` einmal auf dem Agenten. Ein ausgewählter Datensatz erbt die vollständigen Anweisungen plus `selection.instructions`. Per Turn Overrides haben Vorrang.
- Standardmäßig folgen die Bestätigungen den gleichen Sprachanweisungen wie andere Antworten.
- Geben Sie ein lokalisiertes `acknowledgement` von `prepare` zurück, um ein eigenständiges Dankeschön ohne Generation zu beantworten. Die Laufzeit behält sich die `thanks`-Einschränkung vor und bietet die gleiche Antwort nach einem Blick auf Folgekurven.
- Liefern Sie `budget: { limitTokens, usedTokens }` auf dem Assistenten oder geben Sie es von `prepare` für einen bekannten Saldo oder `budget: { store, scope, period, limitTokens }` für Atomreservierungen zurück. Der Server liefert diese Werte. Die Restaurant-App verwendet eine Reservierung für die gesamte Gesprächsrunde.
- Um das Routing ohne Inferenz zu überprüfen, rufen Sie `assistant.plan(validatedInput)` in einem Servertest auf. Es führt den Anwendungsaufruf aus, einschließlich aller Datenbanklesungen. Es überspringt die HTTP-Validierung und Ratenbegrenzung. Halte den Plan privat.

## Katalog einmalig registrieren

Wählen Sie die Lesewerte aus, die der Host mit MCP teilen kann. Registrieren Sie ihre Berechtigungen einmal, wenden Sie Shared Input Guards an und formatieren Sie dann die gleichen Lesevorgänge für den Bildschirm. Bewahren Sie nur Bildschirm-Tools wie `previousCount` in der Bildschirmkarte auf.

```ts
import { createAgent } from '@agent-inside/core';
import { createToolCatalog, formatReply, formatToolError } from '@agent-inside/core';
import { guardReads } from '@agent-inside/core/tools';
import { screenReply } from '@agent-inside/core/structured';
import { createMcpServer } from '@agent-inside/mcp';

const shared = guardReads(shopGuard, createToolCatalog({
  inventory: { tool: inventory, permissions: ['inventory.read'] },
}));
const agent = createAgent({
  model: provider,
  tools: {
    inventory: formatReply(shared.inventory, value =>
      screenReply(typeof value === 'string' ? value : value.sku + ' has ' + value.count + ' bottles left.')),
    previousCount,
  },
  request: {
    schema, prepare,
    policies: { previousCount: { enabled: ctx => !!ctx.previous } },
    onToolError: formatToolError<Services, Reply>({ inventory: ledgerError }),
  },
});
const mcp = createMcpServer({ name: 'shop', version: '1', tools: shared, auth });
```

Für ein Lesen, das `{ sku: 'red', count: 12 }` zurückgibt, erhält MCP diese beiden Felder. Der Chat zeigt „Rot hat 12 Flaschen übrig. Der Formater läuft ohne einen weiteren Modelaufruf. Lassen Sie private Felder im Abfrageergebnis weg, auch wenn der Chat-Formatierer sie ignoriert.

Für authentifizierte MCP verwenden Sie autorisierte Tools und geben Sie die aktuellen Berechtigungen im `prepare`-Ergebnis der Chat-Anfrage an. Verwenden Sie `guardReads` für gemeinsame Eingabeprüfungen. Verwenden Sie `enabled` nur für Chat-Einträge. Renderer, progress, routing und `onToolError` gelten nur für den chat. Der MCP-Adapter erhält das ursprüngliche tragbare Ergebnis nach dem gleichen Schutz. Überprüfen Sie, ob es sicher ist, zu teilen.

Geben Sie eine Karte mit Tool-Namen an `formatToolError` weiter. Jeder Wert ist entweder eine Antwortfunktion, die `(error, context)` empfängt, oder eine Richtlinie mit `{ when, report, message }`. Ausfälle bei Werkzeugen ohne Handler breiten sich aus. Nur ein synchrones `when(error)` Rückgabe true ermöglicht den Fallback. Core ruft das optionale `report(error, context)` einmal auf und formatiert `message(context)`, auch wenn das Reporting fehlschlägt. Lassen Sie Autorisierungsfehler propagieren. Vermeiden Sie das Senden von Ausnahmedetails an das Modell.

Für Karten und Buttons geben Sie [typisierte Daten](structured.md) zurück und machen es in der App. Wählen Sie öffentliche Felder aus und autorisieren Sie Links auf dem Server, bevor Sie sie an den Client senden.

## Lesezugriffe ohne Chatantwort freigeben

Wickeln Sie ein tragbares Lesegerät in `formatReply` für deterministischen Text oder `draftReply` für einen überprüften Modellentwurf ein. Verwenden Sie `guardReads` aus `@agent-inside/core/tools`, um ein freigegebenes Feld auf jedem Pfad zu validieren. Der Wächter erhält den authentifizierten Kontext. Die Operation erhält nur ihre eigenen Argumente. Übergeben Sie den resultierenden Katalog an MCP. Verwenden Sie `formatReply` von `@agent-inside/core`, um sein ergebnis im chat zu rendern.

```ts
const shared = guardReads({
  fields: { shop: z.string() },
  check: ({ shop }, context: Shop) => shop === context.name ? undefined : 'Select this shop first.',
}, { stock });

const chat = {
  stock: formatReply(shared.stock, result =>
    screenReply(typeof result === 'string' ? result : String(result.quantity))),
};
```

Eine wächtererklärung geht direkt in die chat-antwort. Ein erlaubtes Ergebnis geht durch den Formatierer. Verwenden Sie `screenReply` von `@agent-inside/core/structured` für eine Nachricht mit leeren Feldern und ohne vorgeschlagene Aktion. Verwenden Sie `stepSchema` mit einem `screenStep`-Schema, um die Nachrichtenlänge zu erben. Deklarieren Sie Berechtigungen in `createToolCatalog` und autorisieren Sie den aktuellen Zugriff auf jede Anforderung. Chat-Routing (standardmäßig direkt, mit `reference` oder `model` überschreibt) und `enabled` steuern die Entdeckung nur im Chat. Geben Sie `context: null` zurück, um Scope-Operationen auszuschließen und den Checkpoint-Speicher standardmäßig fallen zu lassen. Der gelieferte Dialog bleibt sichtbar. Filtern Sie es nach autorisiertem Umfang vor der Einreichung.

## Eigene Anfragen

Der `@agent-inside/core/context/schema`-Eintrag liefert `readTurn` für einen Beobachtungsindex und `choiceSelections(fields, { groups, items })` für begrenzte einbasierte Positionen. Lösen Sie sie gegen die ursprünglichen autorisierten Angebote mit `resolveChoices`. Verwenden Sie `nextCalendarDay` von `@agent-inside/core/tools` für ein ziviles Tagesinkrement. Die Anwendung bestimmt die Öffnungstage.

Verwenden Sie `createAgent({ model, tools })` aus dem Wurzeleintrag für Text und verwaltete Threads. Für eine App mit einem eigenen autorisierten Transkript übergeben Sie `request: { schema, prepare, transcript }` an `createAgent`. Core verwendet standardmäßig `screenReply`. Geben Sie `reply` an, wenn Ihre Antwort zusätzliche Felder erfordert. Dieser Modus verwendet einen strukturierten Anbieter. Es akzeptiert ein typisiertes Anforderungsobjekt, und der Host besitzt Autorisierung und Historie. Geben Sie in diesem Modus keinen `auth`, Server-Thread-Speicher oder dauerhafte Ausführung an.

```ts
const turn = await agent.run({ message: 'How much stock is left?' });
if (turn instanceof Response) return turn;
if (turn.finishReason === 'completed') console.log(turn.output);
return turn.toResponse();
```

Validierung, Zulassung oder der Host können eine Antwort vor der Inferenz zurückgeben. Für JSON- oder SSE-Lieferung verwenden Sie `agent.handle(request)`. Beide Pfade validieren die gleiche Eingabe und verwenden die gleichen autorisierten Tools, das Budget und die überprüfte Antwort. Eine Anforderung ohne Steuerelemente benötigt keine UI-Konfiguration.

## Optionale Steuerelemente

Das zweite Argument von `reply` enthält validierte Vorschläge und Klärungsoptionen. Bewahren Sie diese Felder, wenn Ihre App sie rendert. Der Callback formatiert auch Klartext, der durch ein Read zurückgegeben wird, wobei das zweite Argument abwesend ist.

```ts
reply: (message, details) => ({ message, fields: [], action: null, ...details }),
```


Versorgen Sie sichtbare Steuerelemente mit eindeutigen nicht negativen Ganzzahl-IDs, einem `kind` (`input`, `open`, `press` oder `manual`) und modellsicheren Etiketten. Dies fügt Antwort-, Klarstellungs- und Blocker-Tools sowie `choose_control` und `fill_form` hinzu, falls zutreffend. Das Modell kann eine einzelne Aktion vorschlagen oder Änderungen an unterschiedlichen Eingaben vornehmen. Das UI bestätigt Vorschläge und erzwingt die Genehmigung bei Einreichung. Das `screenStep()`-Schema aus `@agent-inside/core/context/schema` beschreibt die Antwortform.

`configure` gibt möglicherweise eine frühe HTTP-Antwort zurück. Geben Sie nur server-ausgewählte Optionen und autorisierte Tools in den Plan ein. Der Handler akzeptiert die gleichen `stream`, `defer` und `errorStatus` Lieferoptionen wie `assistant.handle`.

## Strukturierte Antworten in der Restaurant-App

Verwenden Sie [Das strukturierte Beispiel](../../examples/typescript/structured.ts) mit Zod 4 und einem direkten Transport. Der strukturierte Eintrag lädt kein AI SDK und benötigt keine Worker-Bindung.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';

const lookup = tool({
  kind: ToolKind.Read,
  description: 'Look up stock by SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }) => ({ sku, count: await readStock(sku) }),
});

const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: { lookup },
  instructions: 'Check inventory using the requested SKU and report the exact count.',
});
const { reply, usage } = await assistant.run('How many bottles of R12 are left?');
```

Die Lektüre liefert Beweise für die strukturierte Antwort. Behalten Sie die anwendungsspezifische Formatierung im Host bei, wenn die Benutzeroberfläche eine deterministische Darstellung benötigt.

Die Restaurant-App fügt Richtlinien für den Workflow des Personals hinzu.

- **Direkt liest.** Setzen Sie `directReads: { tools: authorizedReads }` für nebenwirkungsfreie Lookups. Die Laufzeit leitet eine einzelne `read`-Frage aus Namen und Beschreibungen ab und versetzt sie mit Schwierigkeiten. Eine sichere Wahl (Standard 0,8) hat Vorrang vor expliziten Routen. Wenn die Überprüfung es ablehnt, kann das nächste Modell nur innerhalb der Leseliste erneut auswählen. Ungewisse Entscheidungen fallen auf die expliziten Routen und Standard-Tools. Reservieren Sie `other` für das Fallback und lassen Sie bei Verwendung dieser Option ein Top-Level-`required` weg.
- **Auswahl.** `classification.questions` reist mit der Schwierigkeitsprüfung. Setzen Sie `classification.minimumConfidence` pro Frage (z. B. `{ read: 0.8 }`), um fehlendes oder geringes Vertrauen für diese Entscheidung zu ignorieren. Die erste Route, die alle Einträge in `when` abgleicht, liefert ihre Tools und optional erforderliches Tool. Es kann Anweisungen, Wiederholungsanweisungen und Daten außer Kraft setzen. Fehlende oder unbekannte Entscheidungen verwenden die Standard-Tools. Bieten Sie nur autorisierte Tools in jedem Set an. Die bestehende `prepare`-API bleibt für benutzerdefinierte Abfragen verfügbar.
- **Dialog.** `renderDialogue` aus `/context`-Projekten verwandelt sich in Nachrichten und behält die ursprünglichen Indizes für Beweise bei. Geben Sie den vollständigen Dialog einschließlich der aktuellen Frage an oder lassen Sie ihn für eine einzelne Frage aus. Jev erhält bis zu sechs vorhergehende projizierte Nachrichten in `state.dialogue`. Verwenden Sie `classification.context.dialogue`, um diese Projektion zu überschreiben.
- **Fortschritt.** `onProgress` berichtet über Interpretation und Entwurf. Eingebaute Antworten und Tools mit der Bezeichnung `presentation: true` signalisieren die Antwortphase bei der Auswahl. Nur der aktive Zweig trägt zum Fortschritt bei.
- **Haushalt.** Optional `budget.reserve(estimatedTokens)` läuft vor jedem Modellaufruf. Die Schätzung verwendet die größte anfängliche Route und `budget.maxOutputTokens`. Geben Sie `{ reply }` zurück, um es abzulehnen, oder `{ settle }`, um es zuzugeben. Die Laufzeit ruft `settle(usage)` einmal bei Erfolg, Stornierung oder Fehler auf. Der Host entscheidet über das Konto, das Kontingent, die Speicherung und die Ablehnungsantwort.

Der [Kunde](context.md#encrypted-history-with-cursor-pagination) entschlüsselt autorisierte Nachrichten unabhängig vom Scrollen. Es kann bis zu zwei zusätzliche seiten pro frage während des catch-ups laden. Ein fehlendes Präfix blockiert neue Checkpoints bis zur Wiederherstellung. Die projektion der restaurant-app verwendet modellsicheren text, bewahrt den bestellungsnachweis separat auf und überspringt das allgemeine gedächtnis, wenn ein ereignis ausgewählt wird. Der Checkpoint wandert innerhalb der nächsten verschlüsselten Antwort. Der Server speichert undurchsichtige Umschläge.

## Eigenen HTTP-Transport verwenden

Für XHR oder einen anderen Transport, der die Authentifizierung besitzt, übergeben Sie Ihr Anwendungsnutzlastschema von `@agent-inside/core/client` an `createReplyDecoder({ replySchema, onProgress })`. Verwenden Sie `isEventStream(contentType)`, um den Decodierungspfad und `AgentClientError.fromResponse(status, body)` für HTTP-Fehler auszuwählen. Verwenden Sie `await decoder.finish(jsonText)` für JSON. Für SSE rufen Sie `decoder.cumulative(textSoFar)` auf Fortschritt und `await decoder.finish()` auf EOF. Der Client wartet auf die Validierung des Standardschemas, einschließlich async-Transformationen. Client-Schemata benötigen keinen JSON Schema-Konverter. Lesen Sie Ihr validiertes Ergebnis aus `data` und den separat validierten Nutzungs-, Budget- und Checkpoint aus `meta`. Ein transaktionaler Quotenspeicher kann `mergeOutcomes` und den `Outcomes`-Typ aus `@agent-inside/core/structured` importieren.


## Eine Antwort auf den ausgewählten Datensatz stützen

Eine App kann vor der ersten Modellentscheidung ein Lesen erfordern. Innerhalb von `prepare(input)` autorisieren Sie den Benutzer und geben Sie die Auswahl mit dem privaten Service-Kontext zurück.

```ts
return {
  message: input.message,
  context: { invoices },
  selection: {
    kind: 'invoice',
    async load({ invoices }) {
      const row = await invoices.findVisible(input.id);
      return row && { invoice: { dueDate: row.dueDate, total: row.total } };
    },
  },
};
```

Core lädt den Datensatz einmal pro Plan. Ein fehlender Kontext oder ein undefiniertes Ergebnis stoppt die Anforderung mit HTTP 403. Eine geladene Auswahl behält den autorisierten Dialog bei und lässt standardmäßig einen breiteren Speicher fallen. Der Klassifikator erhält die öffentliche Art als `selectedRecord`. Der Modelleingang erhält die von `load` zurückgegebenen Felder. Geben Sie niemals eine rohe Datenbankzeile zurück oder verwenden Sie die Auswahlart als Autorisierungsentscheidung.

Für optionale Lesevorgänge, setzen Sie öffentliche Hinweise in `lookup.facts` auf die primäre Tool-Richtlinie. Core führt sie mit Request Facts nur für berechtigte Tools zusammen. Duplicate Keys werden abgelehnt.

### Fortschrittsmeldungen und direkte Lesezugriffe migrieren

Entfernen Sie `routing: 'direct'` aus normalen Bildschirmlesungen. Sie nehmen bereits an der direkten Auswahl teil, wenn sie aktiviert und autorisiert sind. Halten Sie die `reference` oder `model` außer Kraft, wo sie die Auswahl einschränken.

Entfernen Sie `answerTools` aus den Antwortplänen. Eingebaute Antworten, Präsentationen und Beweisentwürfe berichten automatisch auf den Fortschritt. Ein benutzerdefinierter Name allein signalisiert keine Antwort mehr. Für benutzerdefinierten Statustext verwenden Sie den Fortschrittsaufruf des Tools. Wenn Sie einen Beweis als Präsentation markieren, ändert sich, welche Tools für die Suche geeignet sind, also halten Sie dieses Flag für Renderer.
