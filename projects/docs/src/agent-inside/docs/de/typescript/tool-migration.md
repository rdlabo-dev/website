---
title: "Auf den einheitlichen Tool-Vertrag umstellen"
sourceRevision: 74ab4e3158db314f7ec19da957c3686bf4ff5ee9ef79e05412c524d809f8f865
---

Wenn Sie Gespräche haben oder Genehmigungen ab 0.1.0 ausstehen, beginnen Sie mit dem [Upgrade-Reihenfolge](#upgrade-order-from-010), bevor Sie neue Tools bereitstellen.

## Upgrade von 0.2.0

Aktualisieren Sie die Agent Inside-Pakete zusammen und verwenden Sie Node.js 22 oder höher. Aktualisieren Sie Ihren [Core-Importe](#core-imports) und ersetzen Sie den [NestJS-Modul](#nestjs), wenn Sie ihn verwenden.

Verwenden Sie für alle Modellverbindungen `createAgent` aus dem Hauptmodul. Falls Sie es aus `@agent-inside/core/ai-sdk` importiert haben, beziehen Sie dort nur noch die Verbindung und übergeben Sie `model: aiSdk(languageModel)`. Ersetzen Sie `createAgentHandler` durch die [Option request](screen.md) und `createStructuredAgent({ provider, models, tools })` aus `/structured` durch `createAgent({ model: provider, models, tools, replies: {} })`. Verschieben Sie die [Antwortoptionen](structured.md) nach `replies`. Verwenden Sie `typeof agent` anstelle von `StructuredAgent`. Ersetzen Sie beim Agenten mit `replies` `assistant.ask(question, signal)` durch `agent.run(question, { signal })`.

Importieren Sie `ToolKind` und `tool` aus `@agent-inside/core`. Ersetzen Sie die TypeScript-Literale `'read'`, `'action'` und `'proposal'` durch `ToolKind.Read`, `ToolKind.Action` und `ToolKind.Proposal`. Die serialisierten Werte sind unverändert.

Entfernen Sie `handleAgent` und seinen Callback. Geben Sie auf Ihrer authentifizierten HTTP-Route `(await agent.run(request, options)).toResponse()` für JSON oder `agent.runStreamed(request, options).toResponse()` für SSE zurück. Bewahren Sie Berechtigungen, Kontext- und Thread-Besitz in von Servern bereitgestellten Optionen auf. Siehe [HTTP](http.md) für Sitzungsaktualisierungen und Fehlerbehandlung.

Der Standard [Modellüberprüfung](api.md#model-review) bleibt `all`. Die Wahl von `writes` oder `off` Blättern erforderte menschliche Zulassungen. Überprüfen Sie verschachtelte Werkzeugeingaben auf zusätzliche Schlüssel, die Zod zuvor verworfen hat. Deklarieren Sie akzeptierte Felder ausdrücklich und behalten Sie app-eigene Identifikatoren im Kontext.

## Inkompatible Änderungen seit 0.1.0

Chat, strukturierte Pläne und MCP teilen sich jetzt einen [Werkzeugvertrag](../tool-contract.md). Wählen Sie eine explizite Genehmigungsrichtlinie für jede Aktion.

Für die direkte Registrierung ändern Sie `createAgent({ provider, tools })` in `createAgent({ model: provider, tools })`. Die bestehende Provider-Instanz kann wiederverwendet werden.

Aktualisieren Sie die betroffenen Pakete und den Anwendungscode zusammen. Es gibt keine Deprecation-Periode, Kompatibilitätsadapter oder Zwischenpaketfreigabe.

**Vor dem Einsatz**, Inventar ausstehende Genehmigungen und nicht abgewickelte Schreibvorgänge. Eine ältere Bestätigung speichert eine Zusammenfassung und eine Version. Es kann nicht feststellen, welche Änderungen und Warnungen eine Person überprüft. Folgen Sie dem [Cut-over-Stufen](#cut-over-persisted-operations), bevor Sie neue Worker starten.

## Core-Importe

Importieren Sie `tool`, `ToolKind`, `createToolCatalog`, Berechtigungen und freigegebene Typen aus `@agent-inside/core`. Halten Sie `bindTools`, `guardReads` und `previewOf` in `@agent-inside/core/tools`. Importieren Sie `createAgent` und das freigegebene Budget, Ereignis, Thread und Nutzungstypen aus dem Stamm. Behandeln Sie `null`, wenn der Anbieter die Token-Zahl auslässt.

Bewegen Sie `scopeGrant` von `@agent-inside/core/access` zu `@agent-inside/core`. Aktualisieren Sie Auth und Core zusammen. Auth verwendet die gleichen Rust-Berechtigungsprüfungen.

Die Wurzel exportiert auch `readAgentRequest`, `immediateReply`, `ImmediateReply`, `AgentErrorCode`, `agentError` und `errorMessage`. Importe aus `/http` und `/errors` entfernen.

Die experimentellen Eintrittspunkte und `/presentation` wurden entfernt. Verwenden Sie `defineProvider` mit `createAgent({ model })` für eine benutzerdefinierte Verbindung. Importieren Sie `DecisionProvider` und `StructuredTransport` aus `/provider`. Verwenden Sie [Strukturierte Antworten](structured.md), um Daten an Ihren eigenen Renderer zu liefern. Die Sitzungssteuerung auf niedriger Ebene und der A2UI-Katalog haben keinen öffentlichen Ersatz.

## NestJS

Deinstallieren Sie `@agent-inside/nestjs` beim Upgrade von Core. Ersetzen Sie `AgentInsideModule.forRoot(services)` durch einen NestJS-Anbieter mit `{ provide: INVENTORY_AGENT, useValue: services }`. Für `forRootAsync` behalten Sie Ihre bestehende Fabrik und Abhängigkeiten im `providers`-Array des Moduls:

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

Definieren Sie `INVENTORY_AGENT` einmal mit `Symbol('INVENTORY_AGENT')` und verwenden Sie `@Inject(INVENTORY_AGENT)` im Controller. Wenn Sie `@InjectAgent()` oder `@InjectMcpServer()` verwendet haben, fügen Sie das Dienstobjekt ein und verwenden Sie dessen `agent` oder `mcp`-Eigenschaft. Verwenden Sie ein separates Token für jede benannte Registrierung. Siehe [Inventarmodul](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts) und [Regler](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts).

## Upgrade-Reihenfolge ab 0.1.0

1. Aktualisieren Sie Core-Clients und Ereignisdecoder **bevor der neue Genehmigungsfluss aktiviert wird**, auch wenn keine Aktion einen Titel hat. Der 0.1.0-Client behält nur die Zusammenfassung, die Interrupt-ID und den Ablauf. Es verwirft lautlos `changes`, `warnings` und `title`. Überprüfen Sie den Genehmigungsbildschirm mit einer geänderten Gebühr und einer Warnung. Zeigen Sie beide, bevor Sie die Entscheidungstasten aktivieren. Zeigen Sie `title` an, wenn vorhanden, und verwenden Sie den Tool-Namen für Aufrufe und Berechtigungen. Halten Sie alte Kunden auf der alten Route oder deaktivieren Sie Genehmigungen für sie, bis sie alle materiellen Effekte zeigen können.
2. Aktualisieren Sie Speicherleser vor neuen Autoren. Sie müssen `previewVersion: 1` und den Budgetumfang der anhängigen Operationen und Ansprüche verstehen. Folgen Sie [Der Cutover](#cut-over-persisted-operations), bevor Sie die Tools ändern.
3. Aktualisieren Sie die npm-Pakete zusammen. Auth benötigt nun den passenden Core-Peer. OpenTelemetry behält seine bestehende API. Überprüfen Sie jeden benutzerdefinierten Auth Store und Delegationscode. Bewahren Sie Ressourcenbeschränkungen, validieren Sie sie gegen aktuelle Mitgliedschaft und lehnen Sie Berechtigungen ab, die Sie nicht durchsetzen können. Siehe [Authen](../../sdk/typescript/auth/README.md) für Zustimmung und OAuth Step-up.
4. Überprüfen Sie jeden MCP-Schlüssel gegen `^[A-Za-z0-9._-]{1,128}$`. Namen sind case-sensibel. Benennen Sie ungültige Schlüssel in Clientaufrufen, Tool-Annotationen und Allowlists zusammen. Fügen Sie die acht Zeichen von `preview_` in das Limit ein. Behalten Sie alte Namen auf Workern, die ältere Operationen entwässern. Verwenden Sie den MCP-Server über alle Anforderungen hinweg. Überprüfen Sie das Standardlimit von 100 Aufrufen pro Sekunde und [Protokollverhalten](../../sdk/typescript/mcp/README.md#wire-behavior).
5. Überprüfen Sie, wohin Routing-Daten gehen können. Ein unabhängiger Prüfer behandelt jetzt nur noch die Überprüfung. Die Klassifikation verwendet die primäre Verbindung. Verschieben Sie die explizite Klassifizierung in `defineProvider({ ...options, decide })`, wenn ein Wrapper sie zuvor erzwungen hat. Siehe [Prüfer-Routing](providers/chat-completions.md#migrating-independent-reviewers).

## Alte APIs ersetzen

| Frühere API oder Muster | Migration |
| --- | --- |
| AI SDK `tool()`, `@agent-inside/core/ai-sdk` `tool()`, Roh-SDK-Tools und `fromAiSdkTool()` | Definieren Sie den Handler erneut mit `tool` aus `@agent-inside/core`. Verbreiten Sie ein SDK-Objekt nicht in die Definition. |
| `defineTool()`, `defineTerminalTool()` | Geben Sie eine benannte Karte der Core-Tools an `createAgent` weiter. Verschieben Sie den Namen in den Map Key. Halten Sie Präsentations- und strukturierte Antwortkontrollen im Host bereit. |
| `approvedAction(...).approve` | Verbreiten Sie den Helfer in eine Core-Aktion. Der Helfer verbraucht einen vertrauenswürdigen, einmaligen Host-Beleg. Seine Low-Level-Methode heißt jetzt `consume`. |
| Implizite Art oder Handler frei schreiben | Verwenden Sie `ToolKind.Read`, `ToolKind.Action` oder `ToolKind.Proposal` aus `@agent-inside/core`. Vorschläge haben keinen Handler und werden niemals ausgeführt. |
| `ServerTool`, SDK `ToolExecutionOptions` | Ableiten des registrierten Werkzeugtyps. Verwenden Sie `ToolContext<Services>` für Lesevorgänge, Richtlinien und Vorschau und `ActionContext<Services>` für Schreibvorgänge. |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | Verwenden Sie `options.context` und `await options.progress?.(stage, detail)`. Vorwärts `options.abortSignal`. Verwenden Sie `options.toolCallId` für das Tracing. |
| SDK `messages` | Geben Sie nur die vertrauenswürdigen Fakten weiter, die der Vorgang durch den Anwendungskontext benötigt. |
| `toAiSdkTools()` | Geben Sie die Karte direkt an den Agenten. Für einen benutzerdefinierten Protokolladapter verwenden Sie `bindTools` aus dem Tool-Subpfad. |
| `needsApproval`, `approve()`, `Confirmation` | Wählen Sie eine explizite `approval`-Richtlinie und implementieren Sie `preview`, das `ToolPreview` zurückgibt. Sammeln Sie die Entscheidung der Person im Host. |
| `definePermissions(...).tool()`, `PermissionedTool`, `RegisterTool`, Katalog `register` Callback | Verwenden Sie `createToolCatalog(entries)`. Halten Sie `definePermissions` für die Validierung von Berechtigungsnamen. Verwenden Sie `ToolRegistration`, abgeleitete Katalogtypen oder `ScopedCatalog` für die besitzergebundene API. |
| `defineReads()`, `RegisterReads`, `ReadCatalog` | Teilen Sie eine Karte von Reads. `guardReads` für gemeinsame Eingabeprüfungen anwenden. Setzen Sie `formatReply`, `draftReply`, `policies` und `formatToolError` auf die Bildschirmseite. |

Halten Sie die AI SDK-Modellverbindung über `@agent-inside/core/ai-sdk`. Die von Providern gehosteten Tools können keine SDK-Genehmigung erfordern. Verwenden Sie eine lokale Aktion für Operationen, die eine Laufzeitdurchsetzung benötigen. Core-Tooldefinitionen funktionieren ohne die Installation von `ai`.

## Jeden Vorgang einmal definieren

Der folgende Inventardienst ist an den authentifizierten Mandanten gebunden. Seine Schreibmethode überprüft die Version und zeichnet das Ergebnis atomar unter dem gelieferten Schlüssel auf.

```ts
import {
  ToolKind, createToolCatalog, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
  description: 'Look up current stock.',
  inputSchema: item,
  outputSchema: z.object({ quantity: z.number().int() }),
  async execute({ sku }, { context }: ToolContext<Services>) {
    const { quantity } = await context.inventory.get(sku);
    return { quantity };
  },
});

const updateStock = tool({
  kind: ToolKind.Action,
  description: 'Set stock for one item.',
  inputSchema: item.extend({ quantity: z.number().int().nonnegative() }),
  outputSchema: z.union([
    z.object({ quantity: z.int().nonnegative() }),
    z.object({ status: z.literal('version_conflict') }),
  ]),
  approval: 'required',
  async preview({ sku, quantity }, { context }: ToolContext<Services>) {
    const current = await context.inventory.get(sku);
    return {
      revision: current.version,
      summary: `Set ${sku} stock from ${current.quantity} to ${quantity}?`,
      changes: { quantity: { before: current.quantity, after: quantity } },
    };
  },
  execute({ sku, quantity }, { context, expectedVersion, idempotencyKey }: ActionContext<Services>) {
    if (!expectedVersion || !idempotencyKey) throw new Error('Missing write preconditions');
    return context.inventory.updateOnce(sku, quantity, expectedVersion, idempotencyKey);
  },
  toModelOutput: result => 'quantity' in result
    ? { quantity: result.quantity }
    : { status: result.status },
});

export const tools = createToolCatalog({
  getStock: { tool: getStock, permissions: ['inventory:read'] },
  updateStock: {
    tool: updateStock,
    permissions: ['inventory:read', 'inventory:write'],
    preview: { permissions: ['inventory:read'] },
  },
});
```

Verwenden Sie `{ getStock, updateStock }` nur dann direkt, wenn Katalogberechtigungen nicht erforderlich sind. Jeder Katalogeintrag erfordert eine nicht leere Berechtigungsliste. Alle aufgelisteten Berechtigungen müssen erteilt werden. Verwenden Sie die geschützte Karte mit [Agent-Authentifizierung](../../sdk/typescript/auth/README.md) oder [MCP Authentifizierung](../../sdk/typescript/mcp/README.md). Prüfen Sie bei jedem Aufruf das Zieleigentum im Dienst.

Für einen besitzergebundenen Katalog verwenden Sie `createToolCatalog(entries, { visible, authorize })`. Aktualisieren Sie Callbacks, um `rule.permissions` zu lesen. Halten Sie `.access()`, `.tools` und `.read(originalRead, input, services)`. Ein Scoped-Host-Beleg kann die eigene `'required'`-Richtlinie einer Aktion nicht erfüllen. Standalone- und MCP-Aufrufe können eine Agent-Interrupt nicht wieder aufnehmen. Leiten Sie diese Entscheidungen durch den authentifizierten Agenten. Für eine vom Host verwaltete MCP-Entscheidung geben Sie `consumeApproval` auf der authentifizierten Anfrage an. Siehe [Heimatgenehmigung](../../sdk/typescript/mcp/README.md#host-approval).

### Zugriff auf Änderungsvorschauen festlegen

Dieses Beispiel teilt eine Prognose mit Inventarlesern über `preview_updateStock`. Entfernen Sie das `preview`-Grant der Registrierung, wenn sie nicht das gesamte Display sehen dürfen. Halten Sie den Vorschau-Callback der Aktion zur Genehmigung bereit. Halten Sie die Schreibzuschüsse getrennt. Überprüfen Sie das Eigentum für beide Operationen. Das Framework ergänzt die Beschreibungen, wenn beide verfügbar sind. Vor einer Änderung ist keine zusätzliche Anweisung oder ein Aufruf der Vorschau erforderlich.

Für ein eigenständiges Lesen, einen benutzerdefinierten Namen oder ein Lesen, das an `catalog.read` übergeben wurde, verwenden Sie `quote: previewOf(updateStock)` von `@agent-inside/core/tools` vor der Registrierung. Wählen Sie einen Ansatz pro Operation. Allein ein Preview Callback hält die Prognose im Genehmigungsfluss.

Halten Sie `paginate` auf Reads. Für gestreamte Ergebnisse wird die endgültige Ausbeute zum Ergebnis, und ein leerer Strom erzeugt `undefined`. Validieren Sie den endgültigen Lesewert mit `outputSchema`. Verwenden Sie für Aktionen `toModelOutput`, um öffentliche Felder vor der Ausgabevalidierung zu projizieren, und `reply` für einen öffentlichen Chat-Beleg.

## Alle bisherigen Freigabe-Callbacks prüfen

- Überprüfen Sie, was `approve: () => true` eigentlich bedeutete. Wählen Sie `'not_required'` nur, wenn die sofortige Ausführung sicher ist oder eine vertrauenswürdige Schicht die Entscheidung erzwingt. Bewahren Sie die Leugnungsregeln in der Autorisierung auf. Die Rückgabe von `'required'` fordert eine Bestätigung an und verweigert den Zugriff nicht.
- Sowohl `'required'` als auch eine Funktion wie `approval: ({ quantity }) => quantity > 100 ? 'required' : 'not_required'` erfordern eine Vorschau. Ein Host kann die Politik mit `execution.requireApproval` verschärfen. Geben Sie eine Vorschau für jede Aktion, die dieser Richtlinie unterliegt.
- Wenn das Modell die vorgeschlagenen Änderungen überprüfen muss, setzen Sie `execution.reviewPreview` auf einen async-Callback, der `'continue'` oder `'stop'` zurückgibt. Es erhält Anzeigefelder ohne die Revision. Weiterfahren erfordert weiterhin jede menschliche Zustimmung, die von der Politik festgelegt wird.
- Halten Sie Vorschau-Nebenwirkung frei. Geben Sie maximal 16 KiB einfaches JSON mit nicht leerem `revision` und `summary`, einem `changes`-Objekt und optionalem String `warnings` zurück. Jede Änderung enthält `before`, `after` oder beides. Enthalten Gebühren, Ziele und andere wesentliche Fakten. Legen Sie niemals Geheimnisse in Anzeigefelder.
- Verwenden Sie die normalisierten Argumente in `execute`. Erzwingen Sie die Autorisierung und `expectedVersion` in der Schreibtransaktion. Geben Sie `{ status: 'version_conflict' }` nur zurück, wenn die Operation **keine Wirkung** hatte. Speichern Sie den Idempotenzschlüssel und führen Sie zum Business-Service. Die Laufzeit allein kann keine exakte Lieferung an ein anderes System garantieren.

## Gespeicherte Vorgänge umstellen

1. Hören Sie auf, neue Schreibvorgänge über den alten Einsatz zu akzeptieren. Beenden, ablehnen oder verfallen bis Bestätigungen dort. Reconcile behauptet oder unsicher schreibt gegen das Business-Ledger mit ihren ursprünglichen Schlüsseln, bevor sie die alten Handler zurückziehen. Belege und undurchsichtige Aufbewahrungsunterlagen aufbewahren. Behalten Sie den ursprünglichen Auftraggeber, den Mandanten, das Budgetkonto und den Geschäftsschlüssel. Wenn ein Legacy Claim Key vom Business Key abweicht, manuell abgleichen.
2. Lassen Sie alte Worker alle ausstehenden Vorgänge abschließen. Ändern Sie `execution.version` für diese inkompatible Bereitstellung. Aktualisieren Sie niemals einen ausstehenden Datensatz, indem Sie eine Vorschau erfinden oder seine Entscheidung wiederverwenden. Wenn eine alte Genehmigung verbleibt, fordern Sie eine neue Operation und Entscheidung an, nachdem festgestellt wurde, dass kein Schreiben stattgefunden hat.
3. Aktivieren Sie `execution: { interrupts: true, version: 'inventory-v2' }` mit langlebigem `storage.conversations` und einem gemeinsamen `withLock` für alle Worker. Binden Sie jede Anfrage an den authentifizierten Auftraggeber oder den vertrauenswürdigen Mandanten- und Benutzerbereich. Aktualisieren Sie Berechtigungen und Dienste auf Lebenslauf.
4. Zeigen Sie die aktuelle Zusammenfassung, Änderungen, Warnungen und Ablauf an. Vorwärts nur `{ interruptId, approved }` von einer expliziten menschlichen Entscheidung. Eine geänderte Vorschau kann eine weitere Unterbrechung mit einer neuen ID und dem ursprünglichen Ablauf zurückgeben. Zeigen Sie es noch einmal an. Eine Modellantwort kann die Operation nicht genehmigen.
5. Behandeln Sie eine Trennung nach dem Aufruf als unsicheres Ergebnis. Überprüfen Sie das Ledger mit `reconcile` und geben Sie `'completed'`, `'not_executed'` oder `'unknown'` zurück. Halten Sie unsichere Ansprüche blockiert. Wiederholen Sie niemals ein Schreiben, um einen fehlenden Quittungs- oder Ausgabeformatierungsfehler zu beheben.

Routen Sie während des Rollbacks unvollendete Operationen zu der Laufzeit, die sie erstellt hat. Wenn dieser Worker nicht verfügbar ist, behalten Sie den Datensatz und überprüfen Sie das Geschäftsbuch. Behandeln Sie ein fehlgeschlagenes Lookup niemals als neue Anforderung. Siehe [Rolling Upgrades](execution.md#rolling-upgrades).

Siehe [Bestätigungs- und Wiederherstellungsleitfaden](confirmation.md) und [Offline-Zulassungsbeispiel](../../examples/typescript/approval.mjs) für den vollständigen Anforderungs- und Lebenslauf.
