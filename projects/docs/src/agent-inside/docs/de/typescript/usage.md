---
title: "Nutzung und Kosten"
sourceRevision: 0c211886a6bc934b3acfae84e71aeb9695133cb73bd81278181b9c861a9c6151
---

Wie viele Token hat eine Antwort verbraucht? Eine einzige Verfügbarkeitsprüfung kann mehrere Modellaufrufe erfordern. Planen Sie ein Budget für die gesamte Gesprächsrunde ein und berücksichtigen Sie dabei sowohl die Prüfung als auch die Generierung. Um den Mehraufwand bei derselben Aufgabe zu messen, [vergleichen Sie Modellaufrufe und Latenz mit dem AI SDK](../../eval/README.md#compare-with-ai-sdk).

Legen Sie das Budget auf `createAgent` oder innerhalb von `replies` für einen benutzerdefinierten Antwortplan fest. Beide akzeptieren `budget: { limitTokens: 500_000, usedTokens: 120_000 }`. Eine Runde reserviert bis zu 12.000 Token oder den verbleibenden Saldo, je nachdem, welcher Wert kleiner ist. Stellen Sie `maxTurnTokens` innerhalb des Budgets ein, um diese Obergrenze zu ändern. Vor jedem neuen Aufruf wird das verfügbare Kontingent geprüft. Ein bereits laufender Aufruf kann es überschreiten. Alle gemeldeten Token werden abgerechnet. Ist das Kontingent erschöpft, antwortet der Server vor der Inferenz mit HTTP 429. Wenn eine strukturierte Gesprächsrunde vor dem nächsten Schritt die Obergrenze erreicht, gibt der Default-Handler 429 zurück oder sendet ein Fehlerereignis für einen offenen Stream. Ein benutzerdefinierter `exhausted(reason)`-Handler erhält in diesem Fall `'budget'`.

`limitTokens` wird nicht automatisch zum Monatswechsel zurückgesetzt. Der Standardzähler gilt für alle Threads eines Assistenten. Mit dem optionalen `usedTokens` startet der Zähler beim bereits verbrauchten Betrag.

Der standardmäßige Kontospeicher im Arbeitsspeicher bleibt so lange bestehen wie der Agent. Er speichert eine Zeile pro Konto und Abrechnungszeitraum, einschließlich der vorangegangenen Monate. Durch das Auslaufen einer Reservierung wird das Guthaben nicht gelöscht. Verwenden Sie für langlebige Dienste einen Transaktionsspeicher mit einer Aufbewahrungsrichtlinie, die verspätete Abrechnungen berücksichtigt. Sehen Sie sich das [Serverbeispiel](http.md#share-one-agent) an und liefern Sie `storage.usage` beim Start.

Registrieren Sie Ihre Implementierung von `BudgetStore` einmal. Der Server ermittelt die Konto-ID aus der authentifizierten Sitzung für jede Anfrage.

```ts
const agent = createAgent({ model, tools, storage: { usage: transactionalStore } });
const turn = await agent.run(message, {
  scope: [tenantId, userId],
  budget: { accountId: tenantId, monthlyTokens: 500_000 },
});
```

Für ein [Shared Server](http.md#share-one-agent) übergeben Sie das Budget in `agent.run(message, { scope, context, budget })`, anstatt ein festes Budget festzulegen. Jeder Besitzerbereich hat ein Gleichgewicht über Threads hinweg. Geben Sie `budget.accountId` explizit an, um mehrere Benutzer für eine Organisation zu belasten. Benannte Konten verwenden einen separaten Schlüssel aus den Eigentümerbereichen, auch wenn die ID eine JSON-Darstellung eines Bereichs enthält. Verwenden Sie die gleiche Konto-ID und speichern Sie beim Start oder beim Lauf, um ein Guthaben zwischen Agenten zu teilen. Store Keys sind undurchsichtig.

Nur das transaktionale Konto rechnet den Verbrauch ab. Der optionale `modelHistory.record` Callback zeichnet Modellstatistiken auf. Wenn dieser Callback fehlschlägt, behält die abgerechnete Gesprächsrunde seine Antwort, seine Spur und seine Verwendung. Melden Sie Statistikfehler in Ihrem Callback. Verwenden Sie einen stabilen, eindeutigen Abrechnungsschlüssel und setzen Sie die Gesamtsummen nur autorisierten Benutzern aus. Konfigurieren Sie `storage.usage` mit einem prozessübergreifenden Transaktionsspeicher. Der größere Teil der gespeicherten Nutzung und `usedTokens` gewinnt. Das starten eines chats setzt die ausgaben nicht zurück.

Zum Beispiel, nach einem 300-Token-Turn, der bei 120.000 beginnt, sind die öffentlichen Felder

```json
{
  "usage": { "totalTokens": 300 },
  "budget": { "limitTokens": 500000, "usedTokens": 120300, "remainingTokens": 379700 }
}
```

`agent.run()`, `thread.run()` und der abgeschlossene Stream-Turn geben die gleiche Balance neben der detaillierten Verwendung zurück. Der Restbetrag ist das Limit minus abgerechnete Nutzung, auf Null gesenkt. Ausstehende Reservierungen betreffen nur die Zulassung.

Geben Sie bei der Erstellung eines strukturierten Agenten pro Anfrage einen vertrauenswürdigen aktuellen `usedTokens` (einschließlich Null) für jede Anfrage an oder verwenden Sie ein gemeinsames Transaktions-`store`. Ein Snapshot allein kann keine gleichzeitigen Anfragen koordinieren oder nach Fehlern weiterhin Gebühren erheben. Verwenden Sie bei mehreren Workern den Speicher mit einem authentifizierten `scope`. Die größere der gespeicherten und gelieferten Nutzung gewinnt. Ändern Sie den Umfang, um ein neues Zertifikat zu starten. Halten Sie den Konversationsspeicher auf die autorisierte Konversation beschränkt.

Für UTC-Kalendermonate behält `{ monthlyTokens: 500_000 }` den automatischen Rollover bei. Ein Eröffnungssaldo gilt nur für den ersten Monat. Die beiden Optionen verwenden separate Speicherschlüssel. Verwenden Sie `monthlyBudget` für Reservierungen in voller Größe oder ein Dollarlimit.

```js
import { monthlyBudget } from '@agent-inside/core';
import { modelHistory } from '@agent-inside/core/structured';

const budget = monthlyBudget({ scope: tenantId, monthlyTokens: 500_000, maxTurnTokens: 12_000 });
const history = modelHistory();
const agent = createAgent({ model, tools, budget, modelHistory: history });
```

Verwenden Sie diese Objekte über Gesprächsrunden innerhalb des gleichen Bereichs wieder. Der Standardspeicher befindet sich im Speicher. Für gemeinsame Quoten implementieren atomaren `BudgetStore.update`. Die Buchhaltung verwendet UTC-Monate. Der Budget-Store besteht weiterhin als nicht negative Dezimalzeichenfolge auf `usd`. Initialisieren Sie leere Konten mit `usd: "0"`. Der Eintritt vergleicht die genaue Summe der abgerechneten Gebühren und offenen Reservierungen mit dem konfigurierten Limit. Dollar-Zulassung erfordert sowohl `monthlyUSD` und eine positive `reserveUSD`. Tatsächliche Gebühren können die Reservierung überschreiten. Unpriced Nutzung blockiert weitere Dollar-Eintritte für diesen Zeitraum.

## Verwaiste Reservierungen

Integrierte Zertifikate und `monthlyBudget` Reservekapazität für 15 Minuten standardmäßig. Setzen Sie `holdTtlMs` auf eine positive Ganzzahl, die länger ist als die längste erwartete Runde. Jeder hält Aufzeichnungen `createdAt` und `expiresAt` in Unix Millisekunden neben dem Token und Dollar-Beträge. Verwenden Sie synchronisierte Uhren. Die nächste Reservierung oder Momentaufnahme des Kontos entfernt abgelaufen hält atomar. Es wird kein Background Job benötigt.

Eine abgelaufene Reservierung gibt Kapazität frei, bricht aber die laufende Arbeit nicht ab. Eine verspätete Abrechnung belastet weiterhin die tatsächliche Nutzung des ursprünglichen Kontos und Zeitraums, auch wenn die Kapazität wiederverwendet wurde. Mehrere Aufrufe von `settle` für dasselbe Kontingent liefern dasselbe Promise. Spät abgeschlossene Arbeit kann den Verbrauch über das Limit treiben. Gleichen Sie die Aufzeichnungen des Anbieters ab, wenn ein Worker ausfällt, bevor der Verbrauch oder die Abrechnung gemeldet wurde. Externe Reservierungsadapter verwalten ihren eigenen Ablauf und Deduplizierung.

## Modellnutzung und Prüfentscheidungen

Übergeben Sie `modelHistory()` Generation Token, Kosten und Überprüfung zählt nach Schwierigkeitsgrad und Modell zu sammeln. Speichern Sie `history.snapshot()` und geben Sie es an `modelHistory(snapshot)` zurück, um es wiederherzustellen. Der Prüfer entscheidet, ob er eine Generation akzeptiert. Messen Sie den Erfolg der Aufgabe unabhängig. Diese Statistiken ändern niemals das ausgewählte Modell oder überschreiben die konfigurierten Preise.

Für die gemeinsame Speicherung übergeben Sie `storage: { conversations, usage }` mit einem erweiterten `ThreadStore` und einem atomaren `BudgetStore` sowie einem Budget mit `limitTokens`. Eine Reservierung kann `outcomes` (zunächst `{}`) an `reservedTokens` zurückgeben. Sein Laden erhält dann ein fünftes Vergleichsargument mit nur den Statistiken dieser Runde. Verwenden Sie `mergeOutcomes` einmal in der gleichen Transaktion wie die Verwendung.

Der Router wählt niemals unter der erforderlichen Ebene aus. Der OpenRouter-Katalog wird für eine Stunde pro Anbieter zwischengespeichert und schließt feste Anfragegebühren und Modelle ohne Tool-Support aus. Es liest auch den Cache-Preis, wenn verfügbar.

Jede zurückgegebene Klassifikator-, Erzeugungs-, Verdichtungs- und Überprüfungsprobe trägt zu `usage.totalTokens` bei. Hier ist eine illustrative Frage:

| Phase | Ergebnis | Tokens | Laufende Gesamtmenge |
| -------------------- | ------------------------------------------ | -----: | ------------: |
| Einstufung | Start in die Routine | 40 | 40 |
| Routine-Erzeugung | Zwei lokale Vorschläge vor der Überprüfung abgelehnt | 120 | 160 |
| Überlegungserzeugung | Ein Lookup vorgeschlagen | 180 | 340 |
| Überprüfung der Maßnahmen | Akzeptieren und Ausführen einmal | 50 | 390 |
| Überlegungserzeugung | Entwurf „12 Flaschen | 90 | 480 |
| Antwortprüfung | Akzeptieren | 40 | **520** |

`usage.calls` listet Phase, Modell, Token und verfügbare Kostendetails auf. Jeder Aufruf verwendet zuerst die gemeldeten USD-Kosten, einschließlich Null. Der AI SDK-Pfad liest Gateway- und Provider-Metadaten und Rohauslastung. Workers AI kann auch eine Ladung mit der Log-ID auf dieser Antwort nachschlagen. Wenn der Betrag nicht verfügbar ist, schätzt die Laufzeit ihn aus dem OpenRouter-Katalog und fällt dann auf den optionalen `rates` zurück, der mit der Modell-ID eingegeben wurde. Um nur Ihre eigenen Schätzungen zu verwenden, deaktivieren Sie die Katalogpreisgestaltung. Setzen Sie `input` und `output` in USD pro Million Token. Fügen Sie Jevs Modell-ID hinzu. Setzen Sie `cachedInput` für diskontierte Cache-Reads. Nur gültige Cache-Hits innerhalb der gemeldeten Eingabeanzahl erhalten diese Rate. Wenn einem Sample sowohl Kosten als auch genügend Daten fehlen, um es zu berechnen, ist `usage.cost` der gesamten Gesprächsrunde `null`. Bekannte Probenkosten bleiben sichtbar.

Wenn Preise verfügbar sind, vergleicht der Router Modelle bei oder über dem von Jev ausgewählten Schwierigkeitsgrad. Es bewegt sich nach oben, wenn weder der Stückpreis steigt, noch mindestens einer sinkt. Ein optionales `successRate` pro Modell (0 bis 1, standardmäßig 1) teilt beide Preise für diesen Vergleich. Liefern Sie es aus Ihren eigenen Bewertungsergebnissen. Null bedeutet keine beobachteten Erfolge. Fehlende Preise oder ein Kompromiss zwischen Input- und Outputkosten bewahren die Ausgangswahl. Retries können immer noch eskalieren. Die gemeldeten Gebühren verwenden diese Anpassung nie.

```js
const agent = createAgent({
  model,
  tools,
  budget: {
    maxTurnTokens: 8000,
    reserve: (tokens) => account.reserve(tokens),
  },
});
```

Für eine verwaltete Konversation gibt `reserve` entweder `{ reply: Response }` zurück, um zuzugeben, oder `{ settle: async usage => ... }`. Eine Denial überspringt Inferenz- und History-Updates. `turn.toResponse()` leitet diese vom Host bereitgestellte Antwort weiter, also bewahren Sie ihre Inhalte für Kunden auf. Die kleinere der beiden Wendegrenzen gilt, wenn `limits.maxTokens` ebenfalls gesetzt ist. Die Laufzeit begleicht die beobachtete Nutzung sogar einmal bei Ausfall oder Stornierung. Verwenden Sie `contextBytes` für das Byte-Limit für den Konversationsverlauf. Numerische `budget`-Werte werden abgelehnt.

Bei Textagenten geben Toolausnahmen und Speicherfehler ein fehlgeschlagenes [RunResult](api.md#completion-and-recovery) zurück. Das Ergebnis behält die beobachtete Nutzung und den Saldo, wenn die Abrechnung einen zurückgegeben hat. Eine gescheiterte Einigung lässt das Gleichgewicht unbekannt. Versöhnen Sie sich mit dem Konto, bevor Sie es erneut versuchen. Ein Transport, der vor der Meldung der Nutzung fehlschlägt, kann einige Gebühren unbekannt lassen. Der Host besitzt Quotenreservierungen, Beharrlichkeit und Abrechnung.

Für strukturierte Runden schätzt `estimateStructuredTokens(firstQuery, { memory, maxOutputTokens, maxSteps })` eine temporäre Zulage für gleichzeitige Anfragen. Es verwendet das konfigurierte Schrittlimit und berücksichtigt eine geplante Zusammenfassung. Verwenden Sie das gemeldete `usage` in `settle` für tatsächliche Ladungen. Die Schätzung erzwingt keine Hard-Token-Cap.

Wählen Sie für einen Transaktionsspeicher den Reservierungshelfer aus, der dem Turn-Typ entspricht. Der Root-Eintrag erfordert `reservedTokens({ store, scope, period, limitTokens, maxTurnTokens })`. Der Managed Assistant reserviert die Per Turn Decke. Mit `reservedResponseTokens` von `/structured` ist `maxOutputTokens` standardmäßig auf 2.400 eingestellt, was `workersProvider` entspricht. Die Laufzeit schätzt jede Runde mithilfe der Eingabeaufforderung, der Tools und des Ausgabelimits. Beide APIs binden `store.reserve(scope, period, estimate, limit)` und `store.settle(scope, period, id, tokens)` an die gleiche Reservierung. Der Shop gibt eine reservierte ID oder einen Besetzt- oder Limit-Status zurück. Geben Sie `{ usedTokens }` von `settle` mit der kumulativen Summe aus der gleichen Transaktion zurück, um den Token-Bericht in die Antwort aufzunehmen. Die Rückgabe von `void` hält das Gleichgewicht privat. Der Host besitzt den Kalender, die Transaktionssicherheit und den Ablauf der aufgegebenen Bestände.

### Eine Tokenreservierung speichern

Für ein Transaktions-Token-Ledger übergeben Sie `createReservationStore<Scope>({ update })` von `@agent-inside/core/structured` als Speicher. In `update(scope, period, change)` sperren Sie dieses Konto und warten Sie dann auf `change(account)`. Initialisieren Sie neue Konten mit `{ tokens: 0, reservations: [] }`. Speichern Sie das aktualisierte Konto und geben Sie das Ergebnis des Callbacks zurück. Machen Sie alle Änderungen rückgängig zusammen auf Fehler. Fügen Sie `outcomes: null` oder `outcomes: {}` in neue Konten ein, um Modellstatistiken zu sammeln. Lassen Sie das Feld weg, um nur Gebühren und Reservierungen zu speichern.

Reservierungen geben die Kapazität nach 120 Sekunden wieder frei (konfigurierbar mit `holdTtlMs`). Standardmäßig bleiben sie in der Reihe, bis sie sich erledigt haben, so dass eine verspätete Gebühr immer noch einmal gezählt werden kann. Ungelöste Bestände können sich innerhalb eines Abrechnungszeitraums ansammeln. Um diese Zeile klein zu halten, übergeben Sie `change(account, { save, take })`. Die nächsten Reservierungsschritte abgelaufen hält `save(holds)` in der gleichen Transaktion. Schlüsselquittungen nach Umfang, Zeitraum und Halte-ID. `take(id)` muss atomar eine übereinstimmende Quittung entfernen und nur einmal true zurückgeben. Bewahren Sie ungelöste Quittungen bis zur Abrechnung oder zum expliziten Abgleich auf. Zählen Sie sie getrennt von aktiven Holds. Eine Vordergrunddrehung kann den letzten Token ausgeben. Übergeben Sie `'background'` als fünftes Reserveargument, um Platz über die Schätzung hinaus zu benötigen.

### Herkunft einer Gebühr ermitteln

Überprüfen Sie jeden serverseitigen Eintrag in `turn.usage.calls`. Eine Token-Zählung und ihr Dollar-Preis haben unabhängige Quellen.

| Feld | Berichten | geschätzt | unbekannt |
| --- | --- | --- | --- |
| `usageStatus` | Anzahl der Anbieter | Explizite Adapterschätzung | Unvollständige oder fehlende Zählung |
| `costStatus` | Lieferentgelt | Berechnung des Zinssatzes | Kein nutzbarer Preis |

Eine explizite Null ist gültig. Ein unvollständiger Token-Bericht macht das öffentliche `usage.totalTokens` null, einschließlich in HTTP-Antworten und Abschlussereignissen. In den Aufzeichnungen über die einzelnen Aufrufe und im internen Abrechnungsbuch werden bekannte Zählungen beibehalten. Überprüfen Sie auf Null, bevor Sie Arithmetik durchführen oder einen Restbetrag anzeigen. Ein Adapter mit einer vertretbaren Schätzung kann seine Tokenzahl als geschätzt markieren. Geben Sie nur tatsächliche Gebühren in `cost` an. Eine gelieferte Ladung bleibt auch dann gemeldet, wenn die Tokenzahl geschätzt wird. Die Laufzeit konvertiert niemals Charaktere in eine geschätzte Tokenzahl. Sowohl gemeldete als auch geschätzte Zählungen verbrauchen Limits. Wenn eine Gebühr unbekannt ist, sind die Turn-Kosten null. Der monatliche Laden hält bekannte Gebühren und Inkremente `unpriced`. Ein Dollar-begrenztes Konto blockiert dann weitere Reservierungen, bis der Host die fehlende Gebühr abgleicht. Mit einem Token-Limit stoppt die Laufzeit das Zugeben von Modellaufrufen, wenn die Zählung unbekannt ist. Das eingebaute Token-Konto setzt `incompleteTokens` und blockiert neue Reservierungen, bis der Host das Konto abgleicht oder seine Periode übergeht. Bei Geschäften, die nur eine numerische Abrechnung akzeptieren, wird die Laufzeit mindestens die ursprüngliche Reservierung konservativ abrechnen, wenn die Gesamtsumme unbekannt ist. Halten Sie eine Anbieter-seitige Quote für eine harte Abrechnungsobergrenze.

Während eines rollenden Upgrades halten Sie für alte Worker ohne `createdAt` Inline. Expiry gibt noch Kapazität frei. Entziehen Sie Autoren, bevor Sie zu einer Version zurückkehren, die keine archivierten Quittungen lesen kann.

### Einen registrierten Lesezugriff testen

Verwenden Sie für einen Request Agent `const plan = await agent.plan(input)` mit vertrauenswürdiger Testeingabe. Behandeln Sie zuerst einen sofortigen `Response`. Dann führt `await plan.read('inventory', { sku: 'red' })` den Scoped Read mit seinen Wächtern und Formatierern aus, ohne einen Modellaufruf. Das Lesen kann auf echte Dienste zugreifen. Verwenden Sie Testabhängigkeiten. Dieser Inspektionspfad überspringt HTTP-Eintritt, Tarifgrenzen und Abrechnung. Legen Sie es niemals als öffentlichen Versand-Endpunkt frei.

### Antworten geräteübergreifend koordinieren

Verwenden Sie ein `createReplySession(onActive)` von `@agent-inside/core/context` pro offenem Transkript. Rufen Sie `run({ question, id }, { acquire, answer, release })` in dieser Sitzung mit der Frage-ID und einer neuen Antwort-ID auf. Der Host muss das Paar atomar beanspruchen und die Antwort gegen dasselbe Paar fortsetzen. Return false von `answer` nur für eine bekannte Stornierung. Halten Sie mehrdeutige Schreibvorgänge in der Outbox und versöhnen Sie sie nach ID. Rufen Sie `close()` bei Umfangsänderung an. Der Host besitzt weiterhin Verschlüsselung, Ablauf und geräteübergreifende Sperrung.

## Nutzungsdaten je Versuch

Lesen Sie `result.usage.entries` auf dem Server. Jeder unveränderliche Datensatz trägt einen logischen `runId` und einen eindeutigen `id`. Deduplizieren Sie Lieferungen mit Record ID. Eine Wiederherstellung kann die Run-ID teilen und neue Arbeiten hinzufügen. Eine wiederholte Quittung fügt keine Arbeit hinzu.

- Modelldatensätze verwenden die Stufe als Metrik, zum Beispiel `model.generate`. Die Einheit ist `token`. Bei `status: 'unknown'` ist die Menge eine bekannte Untergrenze oder Null, wenn keine Zählung gemeldet wurde. Überprüfen Sie den Status, bevor Sie die Beträge addieren. Die detaillierte Token-Aufgliederung bleibt in `usage.calls`.
- Ein `tool.dispatch` zählt einen Versuch, den Tool-Handler aufzurufen, einschließlich Anfragen, die zur Genehmigung anhalten. Wiedergabe eines zwischengespeicherten Lesens fügt keinen Versand hinzu. Eine Versandzählung allein kann keine erfolgreiche Schreib- oder abrechenbare Aktion etablieren.
- Ein Modell kostet, wenn verfügbar, beinhaltet einen Dezimalbetrag in USD und seinen eigenen Status. Fehlende Kosten bedeuten unbepreist. Ein expliziter Betrag von `"0"` bedeutet Null.

Die Reservierung erfolgt direkt aus dem Ledger. Die Verfügbarkeit von Beobachtern und der Stromverbrauch haben keinen Einfluss auf die Ladung. Öffentliche HTTP-Antworten lassen die Aufzeichnungen aus.

## Grenzwerte kombinieren

Überprüfen Sie bei der Implementierung des Speichers, welchen Update-Vertrag Ihr Budget verwendet.

| Option | Was die Transaktion bleiben muss | Welches Update gibt es zurück |
| --- | --- | --- |
| `storage.usage` | Der Account wurde von `change(account)` mutiert. Initialisieren Sie eine fehlende Zeile mit `{ tokens: 0, usd: '0', unpriced: 0, holds: {} }`. | Der von `change` zurückgegebene Wert |
| `createBudget({ store, limits })` | Der undurchsichtige `snapshot` wurde von `change(previousSnapshot)` zurückgegeben. Übergeben Sie `undefined` für eine fehlende Zeile. | Das zurückgegebene `result` |

Serialisieren Sie Updates pro Schlüssel. Verpflichten Sie sich, bevor Sie das Ergebnis zurückgeben, und halten Sie den vorherigen Zustand beim Ausfall.

Verwenden Sie ein Budget pro vertrauenswürdigem Konto. Die folgende Police reserviert beide Zertifikate vor der Inferenz.

```ts
import { createBudget } from '@agent-inside/core';

const budget = createBudget({
  scope: 'team-42',
  limits: [
    { metric: 'tokens', period: 'month', limit: 500000, reserve: 10000 },
    { metric: 'tool.dispatch', tool: 'reserve', period: 'day', limit: 20, reserve: 1 },
  ],
});
```

Übergeben Sie `budget` bis `createAgent`. Jedes Limit benötigt genügend Headroom für die Reservierung, auch wenn ein Lauf letztendlich keine Tools verwendet. Ein Versand zählt einen Versuch, einschließlich einer Bestätigungsanfrage. Die genehmigung berechnet später einen zusätzlichen sender atomar, ohne die modellnutzung zu reservieren. Sinkende Kosten kein Versand.

Perioden verwenden UTC oder `lifetime`. Kostenlimits verwenden USD. Größe Reservierungen für den größten erwarteten Lauf. Anbieter können mehr als die Schätzung melden, nachdem die Arbeit begonnen hat. Unbekannter Verbrauch blockiert nachfolgende Reservierungen für diese Metrik und diesen Zeitraum. Ein Hold läuft standardmäßig nach 15 Minuten ab. Verspätete Abrechnung berechnet den ursprünglichen Zeitraum. Manuelle Freigabe nur dann, wenn keine Arbeit begonnen hat.

Der Standardspeicher lebt in einem Prozess. Geben Sie für gemeinsame Quoten ein `BudgetPolicyStore`, das Updates pro Umfang serialisiert und den zurückgegebenen undurchsichtigen Snapshot atomar festlegt. Halten Sie den Kontoumfang über alle Anfragen hinweg stabil. Benutzerdefinierte Reservierungen können nicht mit Ausführungskontrollpunkten verwendet werden.

Wenn Sie Interrupts mit einem Reservierungsadapter kombinieren, leiten Sie das gesamte Budget und das Kontingent weiter. Das Budget muss `approval.scope` und ein atomares `approval.admit(name)` liefern. Berechtigungen müssen `admitTool(name)` liefern, um pro-Run-Aufruflimits durchzusetzen. Die eingebaute Politik liefert alle drei. Eine anhängige Genehmigung kann nicht in einen anderen Haushaltsbereich übergehen.
