---
title: "Agenten (TypeScript)"
sourceRevision: fa3262dd39965bb384b175883166381ce1d70f3fa033cd8865dfef4258fa16c0
---

Agent Inside verfügt über einen integrierten [Agent Harness](../concepts/agent-loop.md).

Agent Harness koordiniert Modell und Tools bei der Bearbeitung einer Anfrage. So läuft die Frage „Haben Sie heute Abend Platz für vier?“ ab.

1. Der Agent sendet Nutzernachricht und verfügbare Tooldefinitionen an das Modell.
2. Das Modell wählt das Verfügbarkeitstool `tables` und schlägt die Argumente `{ guests: 4 }` vor.
3. Der Agent prüft die Zugriffsrechte und validiert die Argumente anhand des Toolschemas. Er führt `tables` aus und gibt das Ergebnis `['19:00', '20:00']` an das Modell zurück.
4. Anhand des Ergebnisses antwortet das Modell „Wir haben Tische um 19 und 20 Uhr.“

Braucht das Modell ein weiteres Tool, wiederholt der Agent den Vorgang. Dieser Zyklus aus Nachfragen beim Modell und Ausführen ausgewählter Tools ist die Agentenschleife.

Agent Inside führt diese Schleife für Sie aus. Übergeben Sie ein Modell und [das Tool `tables`](README.md#define-a-tool) an `createAgent()`.

```ts id=agent-create-agent
import { createAgent } from '@agent-inside/core'
import { openai } from '@ai-sdk/openai'

const agent = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
})
```

<!-- text=agent-async -->
Hier erfahren Sie, wie Sie `createAgent()` konfigurieren, den Agenten ausführen und ein Gespräch fortsetzen.

## Agent konfigurieren

<!-- text=agent-options -->
| Eigenschaft | Zweck | In diesem Beispiel |
| --- | --- | --- |
| `model` | Toolaufrufe vorschlagen und Ergebnisse in Antworten umwandeln | Das von `openai()` gelieferte Modell verwenden |
| `tools` | Aufrufbare Tools des Agenten registrieren | `tables` zur Verfügbarkeitsprüfung registrieren |
| `limits` | [Schritte pro Frage begrenzen](#limit-steps-per-question) | Standardwert von fünf Schritten beibehalten |
| `router` | Bei drei Modellstufen [ein Modell zur Klassifizierung auswählen](#route-questions-by-difficulty) | Bei einem einzelnen Modell weglassen |
| `version` | Beim Fortsetzen eines gespeicherten Vorgangs den Toolvertrag abgleichen | Bei Abfragen weglassen. Für [Buchungsänderungen](approval.md#request-approval-in-chat) setzen |
| `logger` | Modell- und Toolaufrufe protokollieren | Bei Bedarf [Protokollierung aktivieren](#log-calls-and-token-usage) |

## Agent ausführen

Rufen Sie `agent.run()` bei jeder Nutzernachricht auf. Übergeben Sie zur Fortsetzung die `threadId` aus dem vorigen Ergebnis.

Angenommen, nach der Abfrage für vier Personen kommen zwei Freunde hinzu.

> Nutzer — Haben Sie heute Abend Platz für vier?
>
> Agent — Wir haben Tische um 19 und 20 Uhr.
>
> Nutzer — Und für sechs?
>
> Agent — Für sechs haben wir um 20 Uhr Platz.

So bilden Sie diesen Austausch im Code ab.

```ts id=agent-conversation
const messages = ['Can you seat four tonight?', 'What about six?']

let threadId: string | undefined

for (const message of messages) {
  const reply = await agent.run(message, {
    storage,
    threadId,
  })
  threadId = reply.threadId

  if (reply.status === 'completed') {
    console.log(reply.output)
  }
}
```

Ein Thread entspricht einem Gespräch. Beim ersten Aufruf ist `threadId` gleich `undefined`, daher erstellt das SDK einen Thread. Der zweite Aufruf verwendet die ID der ersten Antwort. So erkennt das Modell, dass „Und für sechs?“ die heutige Verfügbarkeit betrifft.

Die `for`-Schleife simuliert Nutzernachrichten. Führen Sie in einer Chat-App den Schleifenrumpf bei jeder eingehenden Nachricht aus.

Eine Runde beginnt mit einer Nutzernachricht und endet mit der Agentenantwort. Dieses Gespräch hat einen Thread und zwei Runden. Jede Runde durchläuft die oben beschriebene Agentenschleife.

<!-- text=agent-run-options -->
| An `agent.run()` übergebene Eigenschaft | Wert |
| --- | --- |
| `storage` | Derselbe Gesprächsspeicher für beide Aufrufe |
| `threadId` | `undefined` beim ersten Aufruf, danach Thread-ID aus der ersten Antwort |

### Agentenschleife verfolgen

Verfolgen Sie mit `agent.stream()` den Weg einer Frage durch die Agentenschleife. Der Stream meldet Fortschritte und kann beim Schreiben einen Entwurf anzeigen.

```diff id=agent-progress
- const reply = await agent.run(message, {
-   storage,
-   threadId,
- })
+ const streamed = agent.stream(message, { storage, threadId })
+ let draft = ''
+ for await (const event of streamed.stream) {
+   if (event.type === 'progress') {
+     console.log(message, event.stage, event.description ?? '')
+     continue
+   }
+   draft = event.type === 'reset' ? '' : draft + event.text
+   console.log(draft)
+ }
+ const reply = await streamed.result
```

Hängen Sie jeden `text`-Abschnitt an den Entwurf an. Beginnt das Modell nach einer Einleitung einen Toolaufruf, löscht `reset` den Entwurf. Ersetzen Sie ihn am Rundenende durch das Endergebnis. Verwerfen Sie ihn bei einem Fehler.

Bei „Und für sechs?“ erzeugt ein Aufruf von `tables` diese Abfolge.

| Phase | Aufgabe des Agenten |
| --- | --- |
| `generate` | Frage und verfügbare Tools an das Modell senden und nächsten Schritt erfragen |
| `tool` | Ausgewählten Toolaufruf streamen oder erstellen |
| `read` | `tables` zur Verfügbarkeitsprüfung aufrufen |
| `generate` | Ergebnis an das Modell senden und Antwort anfordern |

In der ersten Phase `generate` schlägt das Modell vor, `tables` mit `{ guests: 6 }` aufzurufen. In der zweiten wandelt es `['20:00']` in eine Antwort um.

<!-- text=agent-stream-close -->
Rufen Sie `await streamed.close()` auf, wenn Sie vor Streamende keine Ereignisse mehr lesen. Das bricht die Runde ab und wartet auf die Bereinigung. Ein Abbruch von `for await` schließt auch den TypeScript-Streamiterator.

### Gespräch abrufen

Rufen Sie beim erneuten Öffnen des Chats mit `agent.restore()` den [Chatverlauf](../reference/typescript-storage.md#what-restore-returns) ab.

```ts id=agent-restore
if (threadId) {
  const { history } = await agent.restore(threadId, { storage })
  for (const message of history) {
    const speaker = message.role === 'user' ? 'User' : 'Agent'
    console.log(speaker, message.content)
  }
}
```

Das Feld `history` enthält Fragen und Antworten in zeitlicher Reihenfolge. Verwenden Sie `role` für die Auswahl der Sprechblase und `content` für deren Text.

Die Methode `agent.restore()` ruft weder Modell noch Tools auf. Die Zeiten zeigen die Verfügbarkeit zum Zeitpunkt der Frage.

Übergeben Sie zur Fortsetzung denselben Speicher und dieselbe Thread-ID an `agent.run()`. Der Verlauf wird automatisch geladen.

### Das Modell zwischen Tools wählen lassen

Derselbe Chat soll „Für wie viele Gäste gilt die Buchung B42?“ beantworten. Definieren Sie `getBooking`, um die eigene Buchung des angemeldeten Nutzers abzurufen. Im Beispiel hat U1 unter B42 einen Tisch für zwei gebucht.

Das Modell entnimmt der Frage die Buchungs-ID. Die App übergibt dem Tool ID und Rechte des authentifizierten Nutzers über `context`.

```ts id=agent-get-booking
import type { ToolContext } from '@agent-inside/core'

type Context = {
  userId: string
  permission: 'none' | 'readonly' | 'readwrite'
}

const context: Context = { userId: 'U1', permission: 'readonly' }

const getBooking = tool({
  description: 'Look up the guest count and total in dollars by booking ID',
  enabled: (context: Context) =>
    context.permission === 'readonly' || context.permission === 'readwrite',
  inputSchema: z.object({ bookingId: z.string() }),
  outputSchema: z.object({ guests: z.int(), total: z.number() }),
  execute: ({ bookingId }, { context }: ToolContext<Context>) => {
    if (context.userId !== 'U1' || bookingId !== 'B42') {
      throw new Error('Booking not found')
    }
    return { guests: 2, total: 100 }
  },
})
```

Registrieren Sie `tables` und `getBooking` und fragen Sie nach der Gästezahl der Buchung.

```ts id=agent-booking-agent
const bookingAgent = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables, getBooking },
})

const bookingReply = await bookingAgent.run('How many guests are on booking B42?', { context, storage })
if (bookingReply.status === 'completed') {
  console.log(bookingReply.output)
}
```

Der Agent antwortet „Buchung B42 gilt für zwei Gäste.“ Stellen Sie demselben Agenten die früheren Verfügbarkeitsfragen. Das Modell schlägt je nach Frage einen anderen Aufruf vor.

| Nutzerfrage | Vorgeschlagenes Tool | Argumente |
| --- | --- | --- |
| Haben Sie heute Abend Platz für vier? | `tables` | `{ guests: 4 }` |
| Und für sechs? | `tables` | `{ guests: 6 }` |
| Für wie viele Gäste gilt die Buchung B42? | `getBooking` | `{ bookingId: 'B42' }` |

Ihre App muss die Fragen nicht selbst auswerten und einer Funktion zuordnen.

## Agent erweitern

Der Nutzer wählt auf der Buchungsseite vier Gäste. Soll das Tool immer vier verwenden oder soll das Modell die Frage anhand dieser Auswahl deuten?

<!-- text=agent-hints -->
| Eigenschaft | Zweck | Beispiel auf der Buchungsseite |
| --- | --- | --- |
| [`context`](tools.md#2-pass-app-data-through-context) | Dem Tool von der App festgelegte Werte übergeben | Verfügbarkeit für genau vier Gäste prüfen |
| `instructions` | Dem Modell Entscheidungsregeln vorgeben | Gewählte Gästezahl als Ausgangspunkt für Änderungen nutzen |
| [`timeZone`](../reference/context.md#local-time) | Dem Modell lokales Datum, Uhrzeit und Wochentag mitteilen | „Morgen“ in der Zeitzone des Restaurants interpretieren |
| `ephemeral` | Dem Modell Informationen für diese Frage geben | Mit der Auswahl von vier Personen „Was ist, wenn zwei weitere dazukommen?“ deuten |

### Dem Modell Anweisungen geben

Geben Sie dem Modell mit `instructions` Regeln vor. Legen Sie etwa fest, wie es bei unklarer Gästezahl vorgeht.

```ts id=agent-instructions
const instructions = [
  'Use the party size selected on the booking screen as the starting point for changes.',
  'If the party size is unclear, ask the user.',
].join('\n')

const answer = await agent.run('What time can you seat us tonight?', {
  storage,
  instructions,
})
if (answer.status === 'completed') {
  console.log(answer.output)
}
```

> Wie viele Personen sind Sie?

Die Frage enthält keine Gästezahl und das Modell hat die Bildschirmauswahl nicht gesehen. Daher fragt es nach.

### Dem Modell Informationen aus der App geben

Ein Nutzer wählt vier Gäste und fragt „Wann haben Sie heute Abend Platz für uns, wenn zwei weitere dazukommen?“ Übergeben Sie die aktuelle Auswahl in `ephemeral`, damit das Modell die Gästezahl berechnet.

```ts id=agent-ephemeral
const selected = await agent.run('What time can you seat us tonight if two more join us?', {
  storage,
  instructions,
  ephemeral: { guests: 4 },
})
if (selected.status === 'completed') {
  console.log(selected.output)
}
```

> Für sechs haben wir um 20 Uhr Platz.

Das Modell addiert zwei zu den ausgewählten vier und schlägt vor, `tables` mit `{ guests: 6 }` aufzurufen. Auf der Buchungsseite steht weiterhin vier.

Muss die Abfrage immer die am Bildschirm bestätigte Zahl verwenden, übergeben Sie diese in `context` und lesen Sie sie im Tool.

Das SDK sendet `context` nicht direkt an das Modell. Nutzen Sie `context` für App-Vorgaben und `ephemeral` für Informationen, die das Modell in dieser Runde deuten soll. Senden Sie die Auswahl bei Bedarf mit der nächsten Frage erneut.

### Bilder und PDFs anhängen

Ermitteln Sie den Namen eines Gerichts durch Vergleich eines Fotos mit der Speisekarte. Übergeben Sie Foto und PDF der Karte zusammen in `files` beim Aufruf von `agent.run()`.

Prüfen Sie Dateitypen und Größen in der App. Vergewissern Sie sich, dass alle Modelle, die Fragen beantworten, [die Formate unterstützen](../reference/typescript-inputs.md#check-file-support-before-sending).

<!-- text=agent-attachment-data -->
Hier ist `photoBytes` ein `Uint8Array` mit JPEG-Daten und `menuPdf` ein `File` mit der Speisekarte.

```ts id=agent-attachments
const photo = { mediaType: 'image/jpeg', data: photoBytes }
const files = [photo, menuPdf]
const match = await agent.run('Which menu item matches the photo?', {
  storage,
  files,
})
if (match.status === 'completed') {
  console.log(match.output)
}
```

> Das Gericht auf dem Foto entspricht der Pizza Margherita auf der Karte.

Der Thread speichert keine Anhänge. Hängen Sie das Foto bei einer weiteren Frage dazu erneut an.

### Typisierte Antwort erhalten

Geben Sie zum Befüllen eines Auswahlfelds mit dem Gerichtsnamen ein Schema in `output` an. Dann lässt sich der Name direkt aus dem Ergebnis lesen. Ändern Sie den letzten Aufruf so, dass `dishName` bei fehlender Übereinstimmung `null` sein darf.

```ts id=agent-structured-output
const dish = await agent.run('Which menu item matches the photo? Return null for the name if none match.', {
  storage,
  files,
  output: z.strictObject({ dishName: z.string().nullable() }),
})
if (dish.status === 'completed') {
  console.log(dish.output.dishName ?? 'No match')
}
```

Bei einem Treffer sehen Sie etwa `Margherita`. Sie können `output` auch für reine Textfragen ohne Anhänge nutzen.

## Modell für die Aufgabe auswählen

Die folgenden Einstellungen sind optional. Beginnen Sie mit dem Verfügbarkeitsagenten vom Anfang dieses Leitfadens. Wechseln Sie den Anbieter mit `model`. Bei mehreren Stufen wählen Sie mit `router` das Modell aus, das jede Frage klassifiziert.

### Anbieter wechseln

Lassen Sie `tables` registriert und wechseln Sie das Modell. Installieren Sie für Google `@ai-sdk/google` und setzen Sie die Umgebungsvariable `GOOGLE_GENERATIVE_AI_API_KEY`.

```ts id=agent-provider
import { google } from '@ai-sdk/google'

const gemini = google('gemini-2.5-flash')
const alternate = createAgent({ model: gemini, tools: { tables } })
```

### Fragen nach Schwierigkeit weiterleiten

Eine Verfügbarkeitsprüfung erfordert weniger Planung als ein Abendessen unter Zeit- und Budgetvorgaben. Konfigurieren Sie in `model` drei Stufen, damit der Agent pro Frage ein Modell auswählt. Das nennt man Routing. Registrieren Sie [beide Tools aus dem vorigen Beispiel](#let-the-model-choose-between-tools).

```ts id=agent-routing
const routed = createAgent({
  model: {
    routine: openai('gpt-4.1-nano'),
    reasoning: openai('gpt-4.1-mini'),
    advanced: openai('gpt-4.1'),
  },
  router: gemini,
  tools: { tables, getBooking },
})

await routed.run('When can you seat us tonight if two more join booking B42?', { context, storage })
```

Das Modell `gemini` aus dem vorherigen Beispiel klassifiziert jede Frage nach ihrem Schwierigkeitsgrad. Dabei sieht es nur die aktuelle Frage. Gesprächsverlauf, Anhänge und Tooldefinitionen bleiben bei diesem Schritt außen vor.

| Stufe | Typische Aufgabe | Beispielfrage |
| --- | --- | --- |
| `routine` | Eine Information abfragen | Haben Sie heute Abend Platz für vier? |
| `reasoning` | Ergebnisse vergleichen oder eines für eine zweite Abfrage nutzen | Wann haben Sie heute Abend Platz, wenn zu Buchung B42 zwei weitere Personen kommen? |
| `advanced` | Unter mehreren Vorgaben planen | Planen Sie drei Abendessen unter Berücksichtigung unseres Budgets und der Vorlieben aller Gäste. |

Angenommen, der Klassifikator ordnet die zweite Frage `reasoning` zu.

1. `gpt-4.1-mini` schlägt `getBooking` vor und der Agent fragt die Gästezahl für B42 ab.
2. Nachdem feststeht, dass B42 für zwei gilt, schlägt dasselbe Modell vor, `tables` mit `{ guests: 4 }` aufzurufen.
3. Das Modell antwortet anhand des Ergebnisses „Für vier haben wir um 19 oder 20 Uhr Platz.“

Muss ein Vorschlag überarbeitet werden, kann der Agent in derselben Runde eine höhere Stufe wählen. Die Regeln stehen unter [Modellauswahl](../reference/typescript-models.md#how-the-sdk-selects-a-model).

Der Agent klassifiziert jede neue Frage, auch im selben Thread. Der zusätzliche Modellaufruf zählt zum [Tokenbudget](#set-a-token-budget).

Ein einzelnes Modell bearbeitet jede Frage direkt. Wenn Sie drei Stufen einrichten, können Sie ein separates, leichtgewichtiges Modell als `router` übergeben. Es dient nur der Klassifizierung. Lassen Sie es weg, übernimmt `routine` die Klassifizierung. Das Modell der Stufe `routine` komprimiert auch den Verlauf.

[Anbieter und Routing](../reference/typescript-models.md)

## Agentenausführung steuern

Schon eine einfache Verfügbarkeitsprüfung kann getrennte Modellaufrufe für die Toolauswahl und die Antwort erfordern. Messen Sie zunächst den Tokenverbrauch für eine Frage.

### Aufrufe und Tokenverbrauch protokollieren

Lesen Sie `result.usage` nach `agent.run()` oder nachdem Sie auf das Ergebnis eines Streams gewartet haben. `requests` zählt die Modellaufrufe dieser Runde einschließlich Routing, Komprimierung und Wiederholungsversuchen. Bei einem einzelnen Modell benötigen eine Abfrage und die anschließende Antwort zwei Anfragen. Die Ausführung des Tools selbst zählt nicht mit.

Prüfen Sie `usage.inputTokens`, `usage.outputTokens` und `usage.totalTokens` unabhängig voneinander. Fehlt eine Angabe oder ist sie ungültig, hat das betreffende Feld für diese Runde den Wert `undefined`. Manche Anbieter melden nur die Gesamtsumme. Bei Aufrufen ohne Modellanfragen wie `restore` sind alle Zählwerte null. Das SDK lässt Verbrauchsdaten in gespeicherten Threads, HTTP-Antworten, Server-Sent Events und MCP-Antworten weg.

<!-- text=agent-logging -->
Übergeben Sie `console` als `logger` an `createAgent()`, um Modell- und Toolaufrufe zu protokollieren.

```ts id=agent-logger
const traced = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
  logger: console,
})
await traced.run('Can you seat four tonight?', { storage })
```

<!-- text=agent-log-record -->
Angenommen, die erste Generierung verbraucht 320 Tokens und die zweite 270, insgesamt also 590. Suchen Sie diese Werte in den Protokollen.

```json
[{"event":"generate","tokens":320},{"event":"turn","operation":"run","totalTokens":590}]
```

Das Feld `tokens` zählt die Tokens eines Modellaufrufs. Das Feld `totalTokens` umfasst die ganze Runde.

### Schritte pro Frage begrenzen

Standardmäßig kann der Agent pro Frage bis zu fünf Schritte ausführen. Das Modell kann mehrere voneinander unabhängige Abfragen gemeinsam anfordern. Das SDK führt sie der Reihe nach aus und gibt die Ergebnisse gemeinsam zurück. Jede Abfrage zählt als ein Schritt. Abfragen, die das Limit überschreiten würden, führt das SDK nicht aus. Muss Ihr Agent häufig [mehrere Seiten lesen](../reference/context.md#pagination), setzen Sie `limits.maxSteps` beim Erstellen des Agenten auf eine ganze Zahl von 1 bis 255.

```ts id=agent-step-limit
const search = createAgent({
  model: openai('gpt-4.1'),
  tools: { tables },
  limits: { maxSteps: 10 },
})
```

Für jede Frage über `run()`, `stream()` oder `handle()` beginnt die Zählung von vorn. Eine Korrektur kostet einen weiteren Schritt. Modellrouting, Komprimierung des Verlaufs und Freigabeentscheidungen verbrauchen keine Schritte.

Schließt das Modell im letzten Schritt eine Abfrage ab oder wiederholt es eine in dieser Runde bereits beantwortete Abfrage, erhält es eine weitere Anfrage, um ohne Tools zu antworten. Es kann erklären, welche Angaben fehlen, oder nachfragen. Bei einem Limit von 1 benötigt ein einzelnes Modell zwei Anfragen für eine Verfügbarkeitsabfrage und die Antwort. Eine direkte Antwort oder ein Änderungsvorschlag erfordert keine zusätzliche Generierung.

Benötigt der Agent einen weiteren Schritt, löst das SDK `AgentError` mit `reason` gleich `max_steps` aus. Das Tokenbudget gilt weiterhin für jede Anfrage einschließlich der abschließenden Antwort.

### Tokenbudget festlegen

Setzen Sie für ein Budget von 4.000 Tokens pro Frage `tokenBudget` beim Aufruf von `agent.run()`.

```ts id=agent-token-budget
const limited = await agent.run('Can you seat four tonight?', {
  storage,
  tokenBudget: 4000,
})
```

Das SDK prüft vor jedem Modellaufruf den Verbrauch. Nach 3.900 Tokens erhöht ein Aufruf mit 200 die Summe auf 4.100. Braucht der Agent noch einen Aufruf, stoppt das SDK die Runde und löst `AgentError` mit `reason` gleich `limit` und `limitReason` gleich `token_budget` aus.

Ist ein Budget festgelegt und meldet der Anbieter eine ungültige Tokenzahl, etwa einen negativen Wert, stoppt das SDK die Runde mit demselben Fehler, bevor es anhand der Antwort ein Tool aufruft oder eine Antwort speichert. Verwerfen Sie bei `reset` den bisher gestreamten Entwurf. Fehlen die Verbrauchsangaben des Anbieters und lässt sich die Gesamtzahl nicht ermitteln, kann die aktuelle Antwort noch verwendet werden. Das SDK blockiert dann aber weitere Modellaufrufe. Ohne Budget gilt die Gesamtzahl bei einer ungültigen Tokenzahl als unbekannt und die Runde kann fortgesetzt werden.

### Zeitlimit setzen

Stoppen Sie die Abfrage und benachrichtigen Sie den Nutzer, wenn der Agent nach 15 Sekunden noch nicht geantwortet hat.

```ts id=agent-timeout
const timeout = AbortSignal.timeout(15_000)
try {
  const reply = await agent.run('Can you seat four tonight?', { storage, signal: timeout })
  if (reply.status === 'completed') {
    console.log(reply.output)
  }
} catch (error) {
  if (error !== timeout.reason) {
    throw error
  }
  console.warn('The request timed out.')
}
```

<!-- text=agent-timeout -->
`AbortSignal.timeout()` erwartet Millisekunden. Ruft das Tool eine externe API auf, übergeben Sie das `signal` aus `execute` an `fetch()`, damit auch die Anfrage gestoppt werden kann.

### Anfrage abbrechen

Erlauben Sie Nutzern, eine Verfügbarkeitsabfrage während der Wartezeit abzubrechen.

```ts id=agent-cancel
const controller = new AbortController()
const pending = agent.run('Can you seat four tonight?', {
  storage,
  signal: controller.signal,
})

// Wenn der Nutzer abbricht
controller.abort()

try {
  const reply = await pending
  if (reply.status === 'completed') {
    console.log(reply.output)
  }
} catch (error) {
  if (!controller.signal.aborted || error !== controller.signal.reason) {
    throw error
  }
  console.log('Availability check canceled.')
}
```

<!-- text=agent-cancel -->
Ein Aufruf von `controller.abort()` benachrichtigt den Agenten über `signal`. Der Ausdruck `await pending` löst den Abbruchgrund als Ausnahme aus.

Ein begonnener Schreibvorgang wie eine Buchungsänderung kann noch abgeschlossen werden. [Prüfen Sie den ursprünglichen Vorgang](approval.md#recover-when-no-response-arrives-after-approval) vor einem neuen Versuch.

[Abbruchschaltfläche im Browser hinzufügen](../examples/http.md#add-a-cancel-button)

### Abgebrochene Runde behandeln

Scheitert die erste Abfrage, fehlt dem Modell möglicherweise der Kontext für „Und für sechs?“. Passen Sie die Schleife `for` unter [Agent ausführen](#run-the-agent) an, um vor der nächsten Frage den Abbruchgrund zu prüfen.

```ts id=agent-errors
import { AgentError } from '@agent-inside/core'

for (const message of messages) {
  try {
    const reply = await agent.run(message, { storage, threadId })
    threadId = reply.threadId

    if (reply.status === 'completed') {
      console.log(reply.output)
    }
  } catch (error) {
    if (!(error instanceof AgentError)) {
      throw error
    }

    if (error.reason === 'thread_conflict' && threadId) {
      const saved = await agent.restore(threadId, { storage })
      console.log(saved.history)
    } else if (error.reason === 'limit') {
      console.warn(error.limitReason)
    } else {
      throw error
    }
    break
  }
}
```

| `reason` von `AgentError` | Aufgabe Ihrer App |
| --- | --- |
| `thread_conflict` | Zeigen Sie den aktuellen Verlauf. Scheitert der Abruf, prüfen Sie Nutzerzugriff und Thread-ID. |
| `limit` | Steht `limitReason` auf `request_size`, kürzen Sie die Eingabe. Prüfen Sie bei `token_budget` vor einer Budgetänderung den Verbrauch. |

Vermeiden Sie in beiden Fällen das automatische erneute Senden derselben Frage.

## Zusammenfassung

Der Agent kann „Und für sechs?“ jetzt anhand des Verlaufs beantworten. Bei vier ausgewählten Gästen löst „Was ist, wenn zwei weitere dazukommen?“ dieselbe Abfrage für sechs aus. In beiden Fällen bleibt `tables` unverändert.

Mit denselben Tools können Sie Fragen nach Schwierigkeit weiterleiten und Laufzeit und Tokenverbrauch steuern.

Zum Fortsetzen von Gesprächen nach Serverneustarts siehe [Speicher](storage.md).
