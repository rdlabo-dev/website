---
title: "Auf den einheitlichen Tool-Vertrag umstellen"
sourceRevision: 5e701f6555edaecda054be642ad9bd5886a3387c9a35fee3ade20b8c5fda518e
---

Wenn Sie Gespräche haben oder Genehmigungen ab 0.1.0 ausstehen, beginnen Sie mit dem [Upgrade-Reihenfolge](#upgrade-order-from-010), bevor Sie neue Tools bereitstellen.

## Upgrade von 0.2.0

Aktualisieren Sie die Agent Inside-Pakete zusammen und verwenden Sie Node.js 22 oder höher. Aktualisieren Sie Ihren [Core-Importe](#core-imports) und ersetzen Sie den [NestJS-Modul](#nestjs), wenn Sie ihn verwenden.

Verwenden Sie für alle Modellverbindungen `createAgent` aus dem Stammmodul. Falls Sie es aus `@agent-inside/core/ai-sdk` importiert haben, behalten Sie dort nur die Verbindung und übergeben Sie `model: aiSdk(languageModel)`. Ersetzen Sie `createAgentHandler` und `createStructuredAgent` durch `createAgent({ model, tools })`. Verwenden Sie für das Ergebnis `typeof agent`. Ersetzen Sie `assistant.ask(question, signal)` durch `agent.run(question, { signal })`.

Importieren Sie `ToolKind` und `tool` aus `@agent-inside/core`. Ersetzen Sie die TypeScript-Literale `'read'`, `'action'` und `'proposal'` durch `ToolKind.Read`, `ToolKind.Action` und `ToolKind.Proposal`. Die serialisierten Werte sind unverändert.

Entfernen Sie `handleAgent` und seinen Callback. Geben Sie auf Ihrer authentifizierten HTTP-Route `(await agent.run(request, options)).toResponse()` für JSON oder `agent.runStreamed(request, options).toResponse()` für SSE zurück. Bewahren Sie Berechtigungen, Kontext- und Thread-Besitz in von Servern bereitgestellten Optionen auf. Siehe [HTTP](http.md) für Sitzungsaktualisierungen und Fehlerbehandlung.

Core verwendet [Modellprüfung](api.md#model-review) und behält erforderliche menschliche Freigaben bei. Prüfen Sie verschachtelte Tool-Eingaben auf zusätzliche Schlüssel, die Zod zuvor verworfen hat. Deklarieren Sie zulässige Felder explizit und belassen Sie App-Kennungen im Kontext.

## Inkompatible Änderungen seit 0.1.0

Chat, typisierte Antworten und MCP teilen nun einen [Tool-Vertrag](../tool-contract.md). Behalten Sie vorhandene Freigaberichtlinien bei. Entfernen Sie `approval` bei einer Aktion mit Vorschau, wird diese im Chat sichtbar und die Ausführung freigabepflichtig. Prüfen Sie vorher jedes angezeigte Feld.

Für die direkte Registrierung ändern Sie `createAgent({ provider, tools })` in `createAgent({ model: provider, tools })`. Die bestehende Provider-Instanz kann wiederverwendet werden.

Aktualisieren Sie die betroffenen Pakete und den Anwendungscode zusammen. Es gibt keine Deprecation-Periode, Kompatibilitätsadapter oder Zwischenpaketfreigabe.

**Vor dem Einsatz**, Inventar ausstehende Genehmigungen und nicht abgewickelte Schreibvorgänge. Eine ältere Bestätigung speichert eine Zusammenfassung und eine Version. Es kann nicht feststellen, welche Änderungen und Warnungen eine Person überprüft. Folgen Sie dem [Cut-over-Stufen](#cut-over-persisted-operations), bevor Sie neue Worker starten.

## Core-Importe

Importieren Sie `tool`, `ToolKind` und gemeinsame Typen aus `@agent-inside/core`. Belassen Sie `bindTools` in `@agent-inside/core/tools`. Importieren Sie `createAgent` und gemeinsame Budget-, Ereignis-, Thread- und Verbrauchstypen aus dem Stammmodul. Behandeln Sie `null` bei fehlenden Tokenzahlen des Anbieters.

Verschieben Sie `scopeGrant` von `@agent-inside/core/access` nach `@agent-inside/core`. Aktualisieren Sie Auth und Core gemeinsam. Auth verwendet dieselben Bereichsprüfungen in Rust.

Das Stammmodul exportiert auch `readAgentRequest`, `AgentErrorCode`, `agentError` und `errorMessage`. Entfernen Sie Importe aus `/http` und `/errors`.

Die experimentellen Eintrittspunkte und `/presentation` wurden entfernt. Verwenden Sie `defineProvider` mit `createAgent({ model })` für eine benutzerdefinierte Verbindung. Importieren Sie `DecisionProvider` und `StructuredTransport` aus `/provider`. Verwenden Sie [Strukturierte Antworten](structured.md), um Daten an Ihren eigenen Renderer zu liefern. Die Sitzungssteuerung auf niedriger Ebene und der A2UI-Katalog haben keinen öffentlichen Ersatz.

## NestJS

Deinstallieren Sie `@agent-inside/nestjs` beim Upgrade von Core. Ersetzen Sie `AgentInsideModule.forRoot(services)` durch einen NestJS-Anbieter mit `{ provide: INVENTORY_AGENT, useValue: services }`. Für `forRootAsync` behalten Sie Ihre bestehende Fabrik und Abhängigkeiten im `providers`-Array des Moduls:

```ts
{ provide: INVENTORY_AGENT, inject: [Inventory], useFactory: register }
```

Definieren Sie `INVENTORY_AGENT` einmal mit `Symbol('INVENTORY_AGENT')` und verwenden Sie `@Inject(INVENTORY_AGENT)` im Controller. Wenn Sie `@InjectAgent()` oder `@InjectMcpServer()` verwendet haben, fügen Sie das Dienstobjekt ein und verwenden Sie dessen `agent` oder `mcp`-Eigenschaft. Verwenden Sie ein separates Token für jede benannte Registrierung. Siehe [Inventarmodul](../../examples/typescript/serverless-nestjs/src/assistant/inventory.module.ts) und [Regler](../../examples/typescript/serverless-nestjs/src/assistant/inventory.controller.ts).

## Upgrade-Reihenfolge ab 0.1.0

1. Aktualisieren Sie Core-Clients und Ereignisdecoder **bevor der neue Genehmigungsfluss aktiviert wird**, auch wenn keine Aktion einen Titel hat. Der 0.1.0-Client behält nur die Zusammenfassung, die Interrupt-ID und den Ablauf. Es verwirft lautlos `changes`, `warnings` und `title`. Überprüfen Sie den Genehmigungsbildschirm mit einer geänderten Gebühr und einer Warnung. Zeigen Sie beide, bevor Sie die Entscheidungstasten aktivieren. Zeigen Sie `title` an, wenn vorhanden, und verwenden Sie den Tool-Namen für Aufrufe und Berechtigungen. Halten Sie alte Kunden auf der alten Route oder deaktivieren Sie Genehmigungen für sie, bis sie alle materiellen Effekte zeigen können.
2. Aktualisieren Sie zuerst lesende, dann schreibende Speicherkomponenten. Leser müssen die vollständige Vorschau in `previewJson` und den Budgetbereich offener Vorgänge und Beanspruchungen verstehen. Beachten Sie vor Tool-Änderungen die [Umstellung](#cut-over-persisted-operations).
3. Aktualisieren Sie die npm-Pakete zusammen. Auth benötigt nun den passenden Core-Peer. OpenTelemetry behält seine bestehende API. Überprüfen Sie jeden benutzerdefinierten Auth Store und Delegationscode. Bewahren Sie Ressourcenbeschränkungen, validieren Sie sie gegen aktuelle Mitgliedschaft und lehnen Sie Berechtigungen ab, die Sie nicht durchsetzen können. Siehe [Authen](../../sdk/typescript/auth/README.md) für Zustimmung und OAuth Step-up.
4. Prüfen Sie jeden MCP-Schlüssel gegen `^[A-Za-z0-9._-]{1,128}$`. Groß- und Kleinschreibung zählen. Benennen Sie ungültige Schlüssel in Clientaufrufen, Tool-Annotationen und Positivlisten gleichzeitig um. Behalten Sie bei Workern, die alte Vorgänge abschließen, alte Namen bei. Verwenden Sie denselben MCP-Server für mehrere Anfragen. Prüfen Sie das Standardlimit von 100 Aufrufen pro Sekunde und das [Protokollverhalten](../../sdk/typescript/mcp/README.md#wire-behavior).
5. Prüfen Sie zulässige Ziele für Routingdaten. Belassen Sie Modellstufen und Prüfrouting an der [Verbindung](providers/chat-completions.md#migrating-independent-reviewers).

## Alte APIs ersetzen

| Frühere API oder Muster | Migration |
| --- | --- |
| AI SDK `tool()`, `@agent-inside/core/ai-sdk` `tool()`, Roh-SDK-Tools und `fromAiSdkTool()` | Definieren Sie den Handler erneut mit `tool` aus `@agent-inside/core`. Verbreiten Sie ein SDK-Objekt nicht in die Definition. |
| Manuell erstellte `ReadTool`-Objekte für direkte Modelle | Registrieren Sie `tool({ kind: ToolKind.Read, description, inputSchema, execute })` aus `@agent-inside/core`. Verwenden Sie den Zuordnungsschlüssel als Namen. Verschieben Sie die Validierung nach `inputSchema`. Der Handler erhält geparste Argumente direkt. |
| `defineTool()`, `defineTerminalTool()` | Geben Sie eine benannte Karte der Core-Tools an `createAgent` weiter. Verschieben Sie den Namen in den Map Key. Halten Sie Präsentations- und strukturierte Antwortkontrollen im Host bereit. |
| `approvedAction(...).approve` | Verbreiten Sie den Helfer in eine Core-Aktion. Der Helfer verbraucht einen vertrauenswürdigen, einmaligen Host-Beleg. Seine Low-Level-Methode heißt jetzt `consume`. |
| Implizite Art oder Handler frei schreiben | Verwenden Sie `ToolKind.Read`, `ToolKind.Action` oder `ToolKind.Proposal` aus `@agent-inside/core`. Vorschläge haben keinen Handler und werden niemals ausgeführt. |
| `ServerTool`, SDK `ToolExecutionOptions` | Ableiten des registrierten Werkzeugtyps. Verwenden Sie `ToolContext<Services>` für Lesevorgänge, Richtlinien und Vorschau und `ActionContext<Services>` für Schreibvorgänge. |
| `toolContext(options)`, `experimental_context`, `toolProgress(options)` | Verwenden Sie `options.context`, leiten Sie `options.abortSignal` weiter und verfolgen Sie `options.toolCallId`. Verwenden Sie `runStreamed()` für Phasen- und Tool-Ereignisse. Nur ein eigener `bindTools()`-Aufrufer kann `options.progress` übergeben. |
| SDK `messages` | Geben Sie nur die vertrauenswürdigen Fakten weiter, die der Vorgang durch den Anwendungskontext benötigt. |
| `toAiSdkTools()` | Geben Sie die Karte direkt an den Agenten. Für einen benutzerdefinierten Protokolladapter verwenden Sie `bindTools` aus dem Tool-Subpfad. |
| `needsApproval`, `approve()`, `Confirmation` | Implementieren Sie für bestätigte Änderungen `preview` mit Rückgabe `ToolPreview`. Erfassen Sie die menschliche Entscheidung im Host. |
| Tool-Berechtigungszuordnungen | Definieren Sie `enabled` pro Tool. Geben Sie vertrauenswürdigen Kontext vom Host zurück. |
| `defineReads()`, `RegisterReads`, `ReadCatalog` | Verwenden Sie dieselbe Zuordnung von Lesefunktionen für Ansicht und MCP. |

Entfernen Sie `request`, `prepare`, `replies` und `agent.plan()`. Validieren Sie eigene Anfragekörper und behandeln Sie Sofortantworten im Host. Verwenden Sie den [Tool-Katalog](tools.md) für direkte Abfragen. Übergeben Sie private Dienste als `context` und öffentliche Rundendaten als `ephemeral`. Nutzen Sie die [Durchlaufausgabe](structured.md) für typisierte Antworten und [Ansichtsvorschläge](screen.md). Ersetzen Sie `RequestAgent` durch `typeof agent`.

Belassen Sie nur `model` und `tools` auf `createAgent`. Alte Schlüssel werden selbst bei undefined abgelehnt.

| Frühere Option | Neuer Ort |
| --- | --- |
| `auth` | Übergeben Sie [Bereich und Kontext](http.md#per-user-tool-permissions) serverseitig. Behalten Sie Bearer-Authentifizierung bei MCP bei. |
| `storage`, `execution` | Verwenden Sie das von `agent.threads({ conversations, artifacts }, execution)` zurückgegebene Handle. |
| `budget`, `limits` | Übergeben Sie bei jedem Aufruf [Benutzerkontingente](usage.md#per-user-allowances). Verschieben Sie `storage.usage` nach `budget.store`. |
| `instructions`, `onEvent` | Bei jedem Aufruf einschließlich Fortsetzungen übergeben. |
| `rates`, `modelInputBytes` | Zusammen mit `modelHistory` an der Modellverbindung setzen. |
| `maxToolOutputBytes` | `limits.maxToolOutputBytes` pro Durchlauf setzen. |

Schließen Sie vor dem Wechsel der Eigentümerschlüssel offene Schreibvorgänge mit den ursprünglichen Handlern ab. Starten Sie neue Threads im neuen Bereich. Übertragen Sie vor neuen Durchläufen ein unbenanntes Guthaben mit dem abgerechneten `usedTokens` seiner Periode auf ein stabiles benanntes Konto. Versionierte Threads leiten Unterbrechungen aus portablen Aktionen ab. Entfernen Sie das Unterbrechungsflag. Aktivieren Sie Prüfpunkte explizit, um Zwischenergebnisse zu behalten.

Ersetzen Sie `calendar` und MCP `timeZone` durch konkrete ISO-Datumsangaben. Übergeben Sie das Geschäftsdatum des Restaurants in den Durchlaufanweisungen. Schließen Sie vor dem Upgrade offene Vorgänge ab und stellen Sie Leseprüfpunkte mit der alten Version wieder her oder verwerfen Sie sie. Der neue Decoder lehnt alte Prüfpunkte mit `execution.calendar` selbst bei geänderter Ausführungsversion ab. Erhöhen Sie diese für gespeicherte Threads. Bewahren Sie für neue datumsabhängige Durchläufe ursprüngliches Geschäftsdatum und Wochengrenze je Durchlauf-ID auf und übergeben Sie sie bei der [Wiederherstellung](./execution.md) in `instructions`. Fehlen sie, verwerfen Sie den Leseprüfpunkt und bestätigen Sie das Datum mit dem Benutzer.

Verschieben Sie `models` und `reviewer` zur Verbindung. Entfernen Sie `contextBytes` und `recall`. Suchen Sie ausgewählte Fakten in der App. Core übernimmt Prüfung, Zusammenstellung des Verlaufs und Wiederholungen.

Entfernen Sie die Importe von `guardReads`, `draftReply`, `formatReply`, `formatToolError`, `ChatRead`, `DraftRead` und `FormattedRead`. Übergeben Sie die Lesefunktion der App direkt.

Verwenden Sie `typeof stock` für eine registrierte Lesefunktion und lassen Sie `tool()` das Ergebnis ableiten. Entfernen Sie `screenReply`, `replyTools` und `fromEvidence`. Geben Sie öffentliche Daten zurück und wählen Sie das Antwortschema beim Durchlauf. Verwenden Sie `RunResult` für das Ergebnis und `agent.startThread()` für ein Gespräch. Ersetzen Sie `ScreenReply` durch die abgeleitete Ausgabe Ihres Ansichtsschemas.

Authentifizieren Sie Aufrufer und verweigern Sie bei fehlendem Shopzugriff den Agentenaufruf im Host. Weglassen von `context` deaktiviert nicht alle Lesefunktionen. Prüfen Sie Verfügbarkeit mit `enabled` und erzwingen Sie Datensatzrechte im Dienst.

Leseergebnisse können auch ohne `outputSchema` zum Modell gelangen. Geben Sie nur öffentliche Nachweise zurück. Prüfen Sie zuvor vom Formatierer verborgene Felder und behalten Sie private UI-Daten in der App.

Bleiben Sie bei der alten Version, falls die App gemeinsame Schutzprüfungen, einen Renderer außerhalb des autorisierten Katalogs, getrennte Nachweise pro Thema oder beschränkte Ersatzquellen benötigt. Entfernen Sie diese Prüfungen bei der Migration nicht.

Halten Sie die AI SDK-Modellverbindung über `@agent-inside/core/ai-sdk`. Die von Providern gehosteten Tools können keine SDK-Genehmigung erfordern. Verwenden Sie eine lokale Aktion für Operationen, die eine Laufzeitdurchsetzung benötigen. Core-Tooldefinitionen funktionieren ohne die Installation von `ai`.

## Jeden Vorgang einmal definieren

Der folgende Inventardienst ist an den authentifizierten Mandanten gebunden. Seine Schreibmethode überprüft die Version und zeichnet das Ergebnis atomar unter dem gelieferten Schlüssel auf.

```ts
import {
  ToolKind, tool, type ActionContext, type ToolContext,
} from '@agent-inside/core';
import { z } from 'zod';

type Services = {
  canRead: boolean; canWrite: boolean;
  inventory: {
    get(sku: string): Promise<{ quantity: number; version: string }>;
    updateOnce(sku: string, quantity: number, version: string, key: string):
      Promise<{ quantity: number } | { status: 'version_conflict' }>;
  };
};

const item = z.strictObject({ sku: z.string().trim().min(1) });
const getStock = tool({
  kind: ToolKind.Read,
  enabled: (ctx: Services) => ctx.canRead,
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
  enabled: (ctx: Services) => ctx.canWrite,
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

export const tools = {
  getStock,
  updateStock,
};
```

Verwenden Sie nur `preview`, um im Chat eine Prognose mit der Zugriffsprüfung der Aktion anzubieten. Eine explizite Freigaberichtlinie hält die Vorschau innerhalb der Aktion privat. Registrieren Sie für andere Zielgruppen unabhängige Schätzungen als Lesefunktionen. Behalten Sie bestehende MCP-Namen als Zuordnungsschlüssel bei, falls Clients davon abhängen.

Übergeben Sie `tools` direkt an Chat und MCP. Ersetzen Sie Katalogzugriff durch [Anfragekontext und Eigentümerbereich](tools.md#share-tools-across-requests). Prüfen Sie Ziele im Dienst, auch vor der Vorschau und beim Aufruf. Ermitteln Sie delegierte Anmeldedaten in [Auth](../../sdk/typescript/auth/README.md). Hostseitige MCP-Entscheidungen verwenden [consumeApproval](../../sdk/typescript/mcp/README.md#host-approval).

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
3. Verwenden Sie `agent.threads({ conversations }, { version: 'inventory-v2' })` mit dauerhaftem `storage.conversations` und gemeinsamem `withLock` für alle Worker. Binden Sie jede Anfrage an den vertrauenswürdigen Mandanten- und Benutzerbereich. Aktualisieren Sie bei Fortsetzung Rechte und Dienste.
4. Zeigen Sie die aktuelle Zusammenfassung, Änderungen, Warnungen und Ablauf an. Vorwärts nur `{ interruptId, approved }` von einer expliziten menschlichen Entscheidung. Eine geänderte Vorschau kann eine weitere Unterbrechung mit einer neuen ID und dem ursprünglichen Ablauf zurückgeben. Zeigen Sie es noch einmal an. Eine Modellantwort kann die Operation nicht genehmigen.
5. Behandeln Sie eine Trennung nach dem Aufruf als unsicheres Ergebnis. Überprüfen Sie das Ledger mit `reconcile` und geben Sie `'completed'`, `'not_executed'` oder `'unknown'` zurück. Halten Sie unsichere Ansprüche blockiert. Wiederholen Sie niemals ein Schreiben, um einen fehlenden Quittungs- oder Ausgabeformatierungsfehler zu beheben.

Routen Sie während des Rollbacks unvollendete Operationen zu der Laufzeit, die sie erstellt hat. Wenn dieser Worker nicht verfügbar ist, behalten Sie den Datensatz und überprüfen Sie das Geschäftsbuch. Behandeln Sie ein fehlgeschlagenes Lookup niemals als neue Anforderung. Siehe [Rolling Upgrades](execution.md#rolling-upgrades).

Siehe [Bestätigungs- und Wiederherstellungsleitfaden](confirmation.md) und [Offline-Zulassungsbeispiel](../../examples/typescript/approval.mjs) für den vollständigen Anforderungs- und Lebenslauf.
