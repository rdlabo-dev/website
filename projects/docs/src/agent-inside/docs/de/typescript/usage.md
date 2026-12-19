---
title: "Nutzung und Kosten"
sourceRevision: f47103daa94d9517db2e2fed8d746c80db89955115f77a71896ecfdb685593ef
---

Wie viele Token hat eine Antwort verbraucht? Eine einzige Verfügbarkeitsprüfung kann mehrere Modellaufrufe erfordern. Planen Sie ein Budget für die gesamte Gesprächsrunde ein und berücksichtigen Sie dabei sowohl die Prüfung als auch die Generierung. Um den Mehraufwand bei derselben Aufgabe zu messen, [vergleichen Sie Modellaufrufe und Latenz mit dem AI SDK](../../eval/README.md#compare-with-ai-sdk).

Übergeben Sie für jeden Durchlauf ein Budget, etwa `budget: { limitTokens: 500_000, usedTokens: 120_000 }`. Pro Runde werden bis zu 12.000 Token oder das niedrigere Restguthaben reserviert. Ändern Sie diese Grenze im Budget mit `maxTurnTokens`. Jeder neue Aufruf prüft das Kontingent. Laufende Aufrufe können es überschreiten. Alle gemeldeten Token werden berechnet. Bei erschöpftem Kontingent erfolgt vor der Inferenz HTTP 429. Erreicht eine strukturierte Runde die Grenze vor dem nächsten Schritt, liefert der Standardhandler 429 oder sendet bei offenem Stream ein Fehlerereignis.

`limitTokens` wird nicht kalenderabhängig zurückgesetzt. Der Standardzähler gehört zu einem Konto und umfasst dessen Threads. Optional startet `usedTokens` ihn beim bereits verbrauchten Betrag.

Der standardmäßige In-Memory-Kontospeicher besteht so lange wie der Agent. Er behält je Konto und Abrechnungszeitraum eine Zeile, auch für frühere Monate. Das Ablaufen einer Reservierung löscht kein Guthaben. Verwenden Sie für langlebige Dienste einen transaktionalen Speicher mit Aufbewahrungsregeln für verspätete Abrechnungen. Siehe [Serverbeispiel](http.md#share-one-agent). Übergeben Sie `budget.store` pro Durchlauf.

## Kontingente pro Benutzer

Laden Sie das aktuelle Kontingent in der authentifizierten Route. Verwenden Sie für jede Runde, Freigabe und Wiederherstellung dieselbe Serverfunktion. Brechen Sie bei Abfragefehlern ab. Ohne `budget` gilt keine Kontogrenze.

```ts
const plan = await subscriptions.current(member.id);
const budget = {
  store: transactionalStore,
  accountId: JSON.stringify([tenant.id, member.id]),
  monthlyTokens: plan?.monthlyTokens ?? 0,
};
const turn = await agent.run(message, { scope, context, budget, limits: { maxSteps: 3 } });
```

Das Standardkonto folgt dem gesamten Gesprächsbereich. Eine stabile Konto-ID erhält das Guthaben über Shops und Mitgliedschaftsänderungen hinweg. Teilen Sie einen transaktionalen Speicher zwischen Prozessen. Behalten Sie für benannte Konten ursprüngliche ID und Speicher bei.

Nur das transaktionale Konto rechnet Verbrauch ab. Der optionale Callback `modelHistory.record` zeichnet Modellstatistiken auf. Bei seinem Ausfall behält die abgerechnete Runde Antwort, Trace und Verbrauch. Melden Sie Statistikfehler im Callback. Verwenden Sie einen stabilen eindeutigen Abrechnungsschlüssel und zeigen Sie Summen nur autorisierten Benutzern. Konfigurieren Sie `budget.store` mit prozessübergreifendem transaktionalem Speicher. Der größere Wert aus gespeichertem Verbrauch und `usedTokens` gilt. Ein Chatstart setzt Ausgaben nicht zurück.

Zum Beispiel, nach einem 300-Token-Turn, der bei 120.000 beginnt, sind die öffentlichen Felder

```json
{
  "usage": { "totalTokens": 300 },
  "budget": { "limitTokens": 500000, "usedTokens": 120300, "remainingTokens": 379700 }
}
```

`agent.run()`, `thread.run()` und der abgeschlossene Stream-Turn geben die gleiche Balance neben der detaillierten Verwendung zurück. Der Restbetrag ist das Limit minus abgerechnete Nutzung, auf Null gesenkt. Ausstehende Reservierungen betreffen nur die Zulassung.

Bei einem Agenten pro Anfrage übergeben Sie jedes Mal ein vertrauenswürdiges aktuelles `usedTokens` (auch null) oder verwenden ein gemeinsames transaktionales `store`. Ein Snapshot allein koordiniert keine parallelen Anfragen und speichert nach Fehlern keine Kosten. Verwenden Sie für mehrere Worker den Speicher mit authentifiziertem `scope`. Der größere Wert aus gespeichertem und übergebenem Verbrauch gilt. Wechseln Sie für ein neues Kontingent den Bereich. Begrenzen Sie den Gesprächsspeicher auf das autorisierte Gespräch.

Für UTC-Kalendermonate behält `{ monthlyTokens: 500_000 }` den automatischen Monatswechsel bei. Ein Anfangssaldo gilt nur im ersten Monat. Beide Optionen verwenden getrennte Speicherschlüssel. Verwenden Sie `monthlyBudget` für vollständige Reservierungen oder ein Dollarlimit. Begrenzen Sie bei Monatsbudget die generierte Ausgabe mit `limits.maxOutputTokens` am Durchlauf.

```js
import { monthlyBudget } from '@agent-inside/core';
import { modelHistory } from '@agent-inside/core/structured';

const budget = monthlyBudget({ scope: tenantId, monthlyTokens: 500_000, maxTurnTokens: 12_000 });
const history = modelHistory();
const agent = createAgent({ model: Object.assign(model, { modelHistory: history }), tools });
const turn = await agent.run(message, { budget });
```

Wenn Ihre TypeScript-Bibliothek die Budgetinstanz erneut exportiert, annotieren Sie die exportierte Variable mit `ReturnType<typeof monthlyBudget>`, damit ihre Deklaration den öffentlichen Importpfad nutzt.

Verwenden Sie diese Objekte über Gesprächsrunden innerhalb des gleichen Bereichs wieder. Der Standardspeicher befindet sich im Speicher. Für gemeinsame Quoten implementieren atomaren `BudgetStore.update`. Die Buchhaltung verwendet UTC-Monate. Der Budget-Store besteht weiterhin als nicht negative Dezimalzeichenfolge auf `usd`. Initialisieren Sie leere Konten mit `usd: "0"`. Der Eintritt vergleicht die genaue Summe der abgerechneten Gebühren und offenen Reservierungen mit dem konfigurierten Limit. Dollar-Zulassung erfordert sowohl `monthlyUSD` und eine positive `reserveUSD`. Tatsächliche Gebühren können die Reservierung überschreiten. Unpriced Nutzung blockiert weitere Dollar-Eintritte für diesen Zeitraum.

## Verwaiste Reservierungen

Integrierte Zertifikate und `monthlyBudget` Reservekapazität für 15 Minuten standardmäßig. Setzen Sie `holdTtlMs` auf eine positive Ganzzahl, die länger ist als die längste erwartete Runde. Jeder hält Aufzeichnungen `createdAt` und `expiresAt` in Unix Millisekunden neben dem Token und Dollar-Beträge. Verwenden Sie synchronisierte Uhren. Die nächste Reservierung oder Momentaufnahme des Kontos entfernt abgelaufen hält atomar. Es wird kein Background Job benötigt.

Eine abgelaufene Reservierung gibt Kapazität frei, bricht aber die laufende Arbeit nicht ab. Eine verspätete Abrechnung belastet weiterhin die tatsächliche Nutzung des ursprünglichen Kontos und Zeitraums, auch wenn die Kapazität wiederverwendet wurde. Mehrere Aufrufe von `settle` für dasselbe Kontingent liefern dasselbe Promise. Spät abgeschlossene Arbeit kann den Verbrauch über das Limit treiben. Gleichen Sie die Aufzeichnungen des Anbieters ab, wenn ein Worker ausfällt, bevor der Verbrauch oder die Abrechnung gemeldet wurde. Externe Reservierungsadapter verwalten ihren eigenen Ablauf und Deduplizierung.

## Modellnutzung und Prüfentscheidungen

Übergeben Sie `modelHistory()` als `model.modelHistory`, um Generierungstoken, Kosten und Prüfungsanzahl nach Schwierigkeit und Modell zu erfassen. Speichern Sie `history.snapshot()` und übergeben Sie es zur Wiederherstellung erneut an `modelHistory(snapshot)`. Der Prüfer entscheidet über die Annahme einer Generierung. Messen Sie den Aufgabenerfolg unabhängig davon. Statistiken ändern weder Modellwahl noch konfigurierte Preise.

Verwenden Sie `agent.threads({ conversations })` für gemeinsamen Verlauf. Übergeben Sie neben `limitTokens` ein atomares `BudgetStore` als `budget.store`. Eine Reservierung kann `outcomes` (anfangs `{}`) an `reservedTokens` zurückgeben. Ihr Speicher erhält dann ein fünftes Abrechnungsargument nur mit Statistiken dieser Runde. Verwenden Sie `mergeOutcomes` einmal in derselben Transaktion wie den Verbrauch.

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

`usage.calls` führt Phase, Modell, Token und verfügbare Kostendetails auf. Vorrang haben gemeldete USD-Kosten einschließlich null. Der AI SDK-Pfad liest Gateway- und Anbietermetadaten sowie rohe Verbrauchsdaten. Workers AI kann Kosten auch per Log-ID der Antwort abrufen. Fehlt der Betrag, schätzt die Laufzeit ihn anhand des OpenRouter-Katalogs und greift danach auf optionales `model.rates` nach Modell-ID zurück. Deaktivieren Sie Katalogpreise für ausschließlich eigene Schätzungen. Setzen Sie `input` und `output` in USD pro Million Token. Geben Sie Jevs Modell-ID an. Setzen Sie `cachedInput` für rabattierte Cache-Zugriffe. Nur gültige Treffer innerhalb der gemeldeten Eingabemenge erhalten diesen Tarif. Fehlen bei einer Stichprobe Kosten und ausreichende Berechnungsdaten, ist `usage.cost` der gesamten Runde `null`. Bekannte Einzelkosten bleiben sichtbar.

Wenn Preise verfügbar sind, vergleicht der Router Modelle bei oder über dem von Jev ausgewählten Schwierigkeitsgrad. Es bewegt sich nach oben, wenn weder der Stückpreis steigt, noch mindestens einer sinkt. Ein optionales `successRate` pro Modell (0 bis 1, standardmäßig 1) teilt beide Preise für diesen Vergleich. Liefern Sie es aus Ihren eigenen Bewertungsergebnissen. Null bedeutet keine beobachteten Erfolge. Fehlende Preise oder ein Kompromiss zwischen Input- und Outputkosten bewahren die Ausgangswahl. Retries können immer noch eskalieren. Die gemeldeten Gebühren verwenden diese Anpassung nie.

```js
const agent = createAgent({ model, tools });
const turn = await agent.run(message, {
  budget: {
    maxTurnTokens: 8000,
    reserve: (tokens) => account.reserve(tokens),
  },
});
```

Bei verwalteten Gesprächen liefert `reserve` entweder `{ reply: Response }` zur Ablehnung oder `{ settle: async usage => ... }` zur Zulassung. Bei Ablehnung entfallen Inferenz und Verlaufsänderungen. `turn.toResponse()` leitet diese Hostantwort weiter. Halten Sie ihren Inhalt für Clients unbedenklich. Ist auch `limits.maxTokens` gesetzt, gilt das kleinere Rundenlimit. Die Laufzeit rechnet erfassten Verbrauch auch bei Fehler oder Abbruch einmal ab. Numerische `budget`-Werte werden abgelehnt.

Bei Textagenten geben Toolausnahmen und Speicherfehler ein fehlgeschlagenes [RunResult](api.md#completion-and-recovery) zurück. Das Ergebnis behält die beobachtete Nutzung und den Saldo, wenn die Abrechnung einen zurückgegeben hat. Eine gescheiterte Einigung lässt das Gleichgewicht unbekannt. Versöhnen Sie sich mit dem Konto, bevor Sie es erneut versuchen. Ein Transport, der vor der Meldung der Nutzung fehlschlägt, kann einige Gebühren unbekannt lassen. Der Host besitzt Quotenreservierungen, Beharrlichkeit und Abrechnung.

Verwenden Sie `reservedTokens` aus `@agent-inside/core` mit einer der beiden Modellverbindungen. Übergeben Sie `store`, `scope`, `period` und `limitTokens`. Setzen Sie `maxTurnTokens` für eine feste Reservierung. Sonst schätzt die Laufzeit anhand von Eingabe, Tools, Schrittlimit und `maxOutputTokens` (Standard 2.400) eine vorläufige Reservierung zur Parallelitätssteuerung. Begrenzen Sie die generierte Ausgabe mit `limits.maxOutputTokens`. Rechnen Sie gemeldeten Verbrauch gegen dieselbe Reservierung ab. Die Hilfsfunktion bindet `store.reserve(scope, period, estimate, limit)` und `store.settle(scope, period, id, tokens)` an dieselbe Reservierung. Der Speicher liefert eine reservierte ID oder einen Belegt- oder Limitstatus. Geben Sie aus `settle` den Wert `{ usedTokens }` mit der kumulierten Summe derselben Transaktion zurück, um den Tokenbericht in die Antwort aufzunehmen. Mit `void` bleibt der Saldo privat. Der Host verwaltet Kalender, Transaktionssicherheit und Ablauf ungenutzter Reservierungen.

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

Testen Sie die registrierte Lesefunktion mit vertrauenswürdigen Diensten über den [Tool-Katalog](tools.md).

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
| `budget.store` | Das von `change(account)` geänderte Konto. Initialisieren Sie eine fehlende Zeile mit `{ tokens: 0, usd: '0', unpriced: 0, holds: {} }`. | Der von `change` zurückgegebene Wert |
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

Übergeben Sie `budget` pro Durchlauf. Jede Grenze muss Platz für die Reservierung lassen, selbst wenn letztlich keine Tools verwendet werden. Jeder Aufruf zählt als Versuch, auch eine Bestätigungsanfrage. Eine spätere Freigabe berechnet atomar einen weiteren Aufruf ohne Reservierung von Modellverbrauch. Ablehnung kostet keinen Aufruf.

Perioden verwenden UTC oder `lifetime`. Kostenlimits verwenden USD. Größe Reservierungen für den größten erwarteten Lauf. Anbieter können mehr als die Schätzung melden, nachdem die Arbeit begonnen hat. Unbekannter Verbrauch blockiert nachfolgende Reservierungen für diese Metrik und diesen Zeitraum. Ein Hold läuft standardmäßig nach 15 Minuten ab. Verspätete Abrechnung berechnet den ursprünglichen Zeitraum. Manuelle Freigabe nur dann, wenn keine Arbeit begonnen hat.

Der Standardspeicher lebt in einem Prozess. Geben Sie für gemeinsame Quoten ein `BudgetPolicyStore`, das Updates pro Umfang serialisiert und den zurückgegebenen undurchsichtigen Snapshot atomar festlegt. Halten Sie den Kontoumfang über alle Anfragen hinweg stabil. Benutzerdefinierte Reservierungen können nicht mit Ausführungskontrollpunkten verwendet werden.

Wenn Sie Interrupts mit einem Reservierungsadapter kombinieren, leiten Sie das gesamte Budget und das Kontingent weiter. Das Budget muss `approval.scope` und ein atomares `approval.admit(name)` liefern. Berechtigungen müssen `admitTool(name)` liefern, um pro-Run-Aufruflimits durchzusetzen. Die eingebaute Politik liefert alle drei. Eine anhängige Genehmigung kann nicht in einen anderen Haushaltsbereich übergehen.
