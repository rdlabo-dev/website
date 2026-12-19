---
title: "HTTP"
sourceRevision: b2d1e05bff88bf5bc86053e87684b6e64f4b26b2448ba1534bb4d586cc85f632
---

Mitarbeiter können den Bestand in Ihrer App abfragen. Binden Sie jede Anfrage an das Restaurant, auf das der Aufrufer zugreifen darf.

## Einen vorhandenen Agenten bereitstellen

Nach Authentifizierung und Anforderungsgrößenüberprüfungen übergeben Sie die Fetch-Anfrage an Ihren bestehenden Agenten. Sowohl Core als auch AI SDK Agenten unterstützen diese Methoden.

```js
// Senden Sie den Fortschritt und eine endgültige Antwort für eine einzelne Frage.
export function POST(request) {
  return agent.runStreamed(request, { threadId: null }).toResponse();
}
```

Verwenden Sie für JSON `return (await agent.run(request, options)).toResponse()`. Die Methode wählt das Format unabhängig von `Accept` aus. Ein Stream öffnet sich zum ersten öffentlichen Fortschrittsereignis. Eine frühere Ablehnung behält ihren HTTP-Status und JSON-Body. Nach dem Öffnen endet der Stream mit einem `reply` oder `error`, es sei denn, der Client trennt sich. Das Annullieren des Response-Bodys signalisiert den aktiven Lauf. Beide Methoden ehren auch `request.signal` und jedes Aufrufersignal.

Anfragen auf dem gleichen thread warten in der einreichungsreihenfolge, auch während der erste post-körper gelesen wird. Das Abbrechen einer Warteschlange POST gibt HTTP 499 zurück, ohne den Körper zu lesen oder die Warteschlange zu verschieben. Legen Sie auf Ihrem Server ein Body-Lese-Timeout fest, um festzulegen, wie lange die erste Anfrage warten kann.

Migration von `handleAgent`? Entfernen Sie den Import und den Callback. Übergeben Sie die Anforderung als erstes Argument und behalten Sie die servereigenen Einstellungen in der zweiten. Wenn der Callback eine Sitzung aktualisiert hat, behalten Sie dieses Update nach Abschluss der Gesprächsrunde bei.

Senden Sie einen JSON POST mit `{ "message": "How many bottles?" }`. Der Handler akzeptiert auch mehrteilige Anhänge, die von `createAgentClient` gesendet werden. Überprüfen Sie Dateiinhalte und MIME-Typen, bevor Sie binäre Eingaben an den Agenten weitergeben. Zusätzliche Körperfelder werden abgelehnt. Wenn die App eigene Felder benötigt, verwenden Sie `readAgentRequest(request)` aus `@agent-inside/core` und validieren Sie `context` vor der Verwendung. Behalten Sie Berechtigungen, Umfang, Budget und Thread-Besitz unter Serverkontrolle.

## Einen Agenten gemeinsam nutzen

Serialisieren Sie Anfragen für denselben Chat, bevor Sie die Thread-ID aus der Sitzung lesen. Das gilt schon für die erste Anfrage. Halten Sie den Thread-Speicher und das Nutzungsbuch dauerhaft, wenn mehrere Worker demselben Benutzer dienen.

Registrieren Sie Modell und Tools einmal pro Worker und binden Sie den Gesprächsspeicher an. Authentifizieren Sie bei jeder Anfrage den Benutzer und ermitteln Sie seine Rechte, bevor Sie privaten Kontext an `run` übergeben.

```ts
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { tool, ToolKind, type ToolContext, type AgentStorage } from '@agent-inside/core';
import { openRouter } from '@agent-inside/core/openrouter';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.object({ sku: z.string(), count: z.number().int() }),
  execute: async ({ sku }, { context }: ToolContext<Services>) => ({ sku, count: await context.inventory.count(sku) }),
});

// Server startup
declare const key: string, storage: AgentStorage;
const agent = createAgent({ model: aiSdk(openRouter(key)), tools: { stock } }).threads(storage);

// Called for each authenticated POST
type Session = { canReadStock: boolean; tenantId: string; userId: string; threadId?: string };
export async function handle(
  request: Request,
  session: Session,
  context: Pick<Services, "inventory">,
  limitTokens: number,
  usedTokens: number,
) {
  const { tenantId, userId, threadId, canReadStock } = session;
  const turn = await agent.run(request, {
    scope: [tenantId, userId],
    threadId,
    context: { ...context, canReadStock },
    budget: { limitTokens, usedTokens },
  });
  if (turn.finishReason === 'completed' || turn.finishReason === 'interrupted') session.threadId = turn.threadId;
  if (turn.errorCode === 'thread_not_found' && session.threadId === threadId) delete session.threadId;
  return turn.toResponse();
}
```

Für eine einzelne Frage ohne Konversationsspeicherung, übergeben Sie `threadId: null` und überspringen Sie das Sitzungsupdate. Autorisierung, Limits und Buchhaltung gelten weiterhin. Genehmigung und Wiederherstellung erfordern ein Gespräch.

Sowohl `preview` als auch `execute` erhalten den Strom `context` und `abortSignal`. Legen Sie niemals Geheimnisse in Tool-Ergebnisse. Überprüfen Sie den Zugriff bei jeder Anforderung erneut und starten Sie einen neuen Bereich, wenn der Benutzer den Zugriff auf den vorherigen Verlauf verliert. Verwenden Sie einen Sitzungseintrag pro Chat.

Wickeln Sie den Handler oben in eine Sitzungssperre. Die verknüpften Routenbeispiel-Warteschlangen drehen sich, indem sie ein Sitzungsobjekt in einem Prozess teilen. Sperren Sie die gemeinsame Sitzung vom Lesen der Chat-ID bis zum Speichern, auch bei der ersten Anfrage. Ein Thread Lock allein kann die Vergabe einer neuen ID nicht schützen. Siehe [Routenbeispiel](../../examples/typescript/server.mjs).

Für das Streaming geben Sie `run.toResponse()` zurück, sobald das erste Fortschrittsereignis fertig ist. Halten Sie die Sitzungssperre, bis `run.result` abschließt und die Sitzungsupdates abgeschlossen sind, einschließlich bei Stornierung. Ein HTTP 200 bedeutet nur, dass der Stream geöffnet ist. Verwenden Sie die letzte Runde, um die Thread-ID zu speichern. Der Browser erhält es in `meta.threadId` auf der Terminal-Antwort.

Abgeschlossene Textantworten umfassen `data.text`, `data.finishReason`, `meta.threadId`, `meta.usage.totalTokens` und ein optionales `meta.budget`. JSON-Gesprächsantworten geben auch `X-Thread-Id` zurück. Eine Genehmigungsaufforderung trägt `data.text` und `meta.interrupt`. Halten Sie Spuren und Service-Kontext privat.

## Tool-Berechtigungen pro Benutzer

Leiten Sie `scope` bei jeder Anfrage einschließlich Freigabe und Wiederherstellung aus der authentifizierten Sitzung ab. Berücksichtigen Sie Mandant, Benutzer, gewählte Ressource und eine Mitgliedschaftsrevision, die sich bei Widerruf oder Neuausstellung ändert. Binden Sie je Anfrage ein neues Handle.

Übergeben Sie für einen Snapshot ein privates Objekt, für wechselnde Rechte eine Funktion. Core ruft sie nach dem Sperren auf und prüft vor Ausführung erneut die Verfügbarkeit. Geben Sie `null` zurück, um die Runde abzulehnen, auch wenn dieselben Tools nun andere Datensätze bearbeiten würden. Die ursprünglichen Dienste bleiben für die Runde gebunden.

```ts
const { tenantId, userId, shopId, revision } = session;
const scope = [tenantId, userId, shopId, revision];
const context = async () => {
  const member = await membership(tenantId, userId, shopId);
  return member?.revision === revision ? member.services : null;
};
return agent.handle(request, { scope, context });
```

Setzen Sie `enabled: (ctx: Shop) => ctx.canReadStock` am Bestandstool. Deaktivierte Tools sind weder auffindbar noch direkt aufrufbar. Prüfen Sie die Eigentümerschaft im Dienst und vor dem Commit erneut veränderliche Rechte.

Der Agent trennt Verläufe nach effektiven Toolnamen unabhängig von ihrer Reihenfolge. Starten Sie bei Rechteänderungen einen neuen Chat. Wenn dieselben Tools andere Datensätze zeigen, nehmen Sie zur Verlaufsinvalidierung eine Rechteversion in `scope` auf und setzen Sie für dasselbe Abrechnungskonto ein stabiles `budget.accountId`. Für alte Einträge gelten weiter Ihre Aufbewahrungsregeln.

Wenn sich der zugriff ändert, löschen sie die chat-id und verstecken sie das vorherige transkript. Wenn der server zuerst eine fehlanpassung erkennt, geben sie den 404 zurück, löschen sie die veraltete id dieser sitzung und lassen sie den benutzer mit der nächsten nachricht einen neuen chat starten. Wiederholen Sie niemals ein mögliches Schreiben automatisch. Behalten Sie das gleiche Rechnungskonto.

## Privaten Kontext an einen Lesezugriff übergeben

```ts
import { ToolKind, tool, type ToolContext } from '@agent-inside/core';
import { z } from 'zod';

type Services = { canReadStock: boolean; inventory: { count(sku: string): Promise<number> } };
const stock = tool({
  enabled: (ctx: Services) => ctx.canReadStock,
  kind: ToolKind.Read,
  description: 'Read the current bottle count for a SKU.',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }, { context }: ToolContext<Services>) => context.inventory.count(sku),
});
```

Binden Sie `context.inventory` an den Shop, auf den der angemeldete Benutzer auf diese Anfrage zugreifen kann. Nur `sku` kommt vom Modell. Wenn der benutzer stores wechselt, lösen sie den zugriff erneut auf und starten sie eine konversation, die auf den neuen store ausgerichtet ist. Eine Thread-ID allein gewährt keinen Zugriff.

Der Inventardienst bleibt auf dem Server. Die Zählung, die es zurückgibt, kann das Modell und den Rezensenten erreichen, also geben Sie nur die Felder zurück, die für die Antwort benötigt werden.

## Ein verwaltetes Gespräch speichern

Konfigurieren Sie `storage.conversations` einmal und behalten Sie eine Thread-ID pro Chat. Siehe [Thread-Speicher](conversations.md#continue-a-thread) für Parallelität und Isolation.

## Browser-Client

Im Buchungsablauf erhält ein angemeldeter Benutzer zunächst sofort und ohne Tokenverbrauch eine Aufforderung zur Buchungsauswahl. Nach der Auswahl erhält derselbe Schemaclient eine Bestätigungsanfrage. Nur eine ausdrückliche Freigabe im zugehörigen Thread ändert die Personenzahl. Siehe [Prüfungen für den Produktivbetrieb](examples.md#take-the-booking-example-to-production).

```ts
import { createAgentClient } from '@agent-inside/core/client';

const chat = createAgentClient({ endpoint: '/assistant' });
const reply = await chat.send('How many bottles?');
if (reply.finishReason === 'completed') console.log(reply.data.text);
else console.log(reply.interrupt.summary);
console.log(reply.meta.usage.totalTokens, reply.meta.budget?.remainingTokens);
```

Jeder erfolgreiche JSON Response und Terminal SSE `reply` trägt einen `AgentResponse<T>` Umschlag. Der Client validiert dieses Übertragungsformat und gibt einen `ClientResult<T>` zurück. Sowohl Text- als auch Schema-Clients zeigen `meta` für die Buchhaltung und die Thread-Identität. Überprüfen Sie `finishReason`, bevor Sie Geschäftsdaten lesen.

- `completed` zeigt `data`. Ein Standardschema kann ein Array, einen Skalar oder ein Objekt mit einem eigenen `budget`-Feld validieren.
- `interrupted` zeigt `interrupt` und ein Nicht-Null-`meta.threadId`. Zeigen Sie die Zusammenfassung und senden Sie die Entscheidung über Ihren authentifizierten Lebenslauf-Endpunkt. Dieser Pfad überspringt die Business-Validierung und lässt das lokale Transkript unverändert.

Falsche Antworten werfen `AgentClientError` mit dem Status 502.

```json
{"data":{"budget":15000},"meta":{"threadId":null,"usage":{"totalTokens":42}}}
```

Siehe [Anhänge senden](client-input.md) für mehrteilige Eingaben.

```ts
import { z } from 'zod';

const screen = createAgentClient({
  endpoint: '/screen',
  replySchema: z.object({ message: z.string() }),
});
const result = await screen.send('Stock?');
if (result.finishReason === 'interrupted') {
  console.log(result.interrupt.summary);
} else {
  console.log(result.data.message, result.meta.usage.totalTokens);
}
```

Übergeben Sie `{ onProgress: setProgress }` an `send`, um die aktuelle Phase von einer Streaming-Route aus anzuzeigen. Der vollständige [Ereignisstrom](api.md#streaming) bleibt auf dem Server.

Der Client verarbeitet JSON, Streaming von UTF-8-Ereignissen, Stornierung über `signal` und Serverfehlercodes auf `AgentClientError`. Für eine verschlüsselte Zeitleiste kann `history.prepare(message, context)` `{ body, transcript }` zurückgeben. Der Client verschiebt das Transkript erst nach einer vollständigen Antwort. Für Transporte, die bereits Authentifizierung bieten, verwenden Sie `createReplyDecoder` mit dem vorhandenen HTTP-Client.

## Eine HTTP-Antwort zurückgeben

Für Standardgespräche handelt `agent.handle(request, { context })` JSON oder SSE aus. Übergeben Sie denselben vertrauenswürdigen Bereich wie bei `run`. Verwenden Sie für typisierte Daten `run` und eine explizite Ausgabeprojektion.

Validieren Sie eigene Anfragekörper im Handler und übergeben Sie die Nachricht an `agent.run`. Verwenden Sie [typisierte Ausgabe](structured.md) für eigene Antworten oder `agent.handle(request, { context })` für den JSON-Standardendpunkt.

### Fehlermeldungen des Assistenten übersetzen

Für `agent.run()` überprüfen Sie `turn.finishReason`, bevor Sie `turn.text` anzeigen. Bei einem fehlschlag bleibt die zurückgegebene konversation bei ihrem vorherigen zustand und die nutzung umfasst bereits ausgeführte arbeit. Der HTTP-Handler gibt die entsprechende Fehlerantwort zurück und überspringt den Sitzungsspeicher. Eine fehlende Prüfung ist `unavailable`. Ein abgelehnter Vorschlag, der seine Versuche erschöpft, ist `exhausted`.

Standardfehler bieten einen stabilen `code` und einen englischen `message`. Importieren Sie `AgentErrorCode` aus `@agent-inside/core` im Client, um sie zu übersetzen. Beispielsweise kann HTTP 429 `BudgetBusy` (ausstehende Reservierungen), `BudgetExceeded` (keine Berechtigung) oder `RateLimited` (Anfragehäufigkeit) bedeuten. Die Anwendung weiß, wann ihre Berechtigung zurückgesetzt wird.

```json
{ "code": "budget_exceeded", "message": "The token budget has been exhausted." }
```

Nach dem Fortschritt trägt das SSE `error`-Ereignis ein JSON-Objekt mit einem zusätzlichen numerischen `status`. Dies ersetzt das frühere Status-only-Ereignis. Benutzerdefinierte Response Bodys und geworfene Diagnosen werden niemals in den Stream kopiert. Die Standardeinstellung für erschöpfte Versuche ist 422 (`Exhausted`), die Nichtverfügbarkeit des Modells ist 503 (`Unavailable`) und die Stornierung ist 499 (`Cancelled`). Diese Codes decken Laufzeitfehler ab. Authentifizierung und Body Limits bleiben beim Host.
