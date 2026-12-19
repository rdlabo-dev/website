---
title: "Eine Aktion unterbrechen und fortsetzen"
sourceRevision: 4377f028d3cd16a45a8e60584a0696593d69ae96194b54aba50b95291ef6eb8f
---

Ein Gast möchte eine Reservierung von zwei auf drei Personen ändern. Zeigen Sie die neue Gesamtsumme vor dem Speichern. Wenn sich der Preis während der Genehmigung ändert, fragen Sie erneut. Der Buchungsdienst muss die Berechtigungen des Aufrufers und die Version in der gleichen Transaktion überprüfen.

Verwenden Sie ein [Formularvorschlag](screen.md), wenn der Gast nur das Formular bearbeiten möchte. Für einen Framework-neutralen Browserzustandscontroller, der auf `@agent-inside/core/client` basiert, siehe [Headless Approval UI Rezept](headless-ui.md).

## Aktion definieren

Wiederverwendung von [`bookingTools`](tools.md#ask-what-would-change) mit der vom Gast ausgewählten Buchung in `context.booking`. Die `updateBooking`-Vorschau zeigt die Gästezahl und die Gesamtänderung von zwei bei 11.500 Yen auf drei bei 15.500 Yen. Sein `execute` übergibt den genehmigten Revisions- und Idempotenzschlüssel an `booking.change`.

## Einmal registrieren und pro Anfrage entscheiden

```ts
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools: bookingTools })
  .threads({ conversations }, { version: 'booking-v1', ttlMs: 300_000 });
const thread = agent.startThread({ scope });
let turn = await thread.run('Change my booking to three', { context });
while (turn.finishReason === 'interrupted') {
  const { interruptId, summary, changes, warnings, expiresAt } = turn.interrupt;
  const approved = await showConfirmation({ summary, changes, warnings, expiresAt });
  turn = await thread.resume({ interruptId, approved }, { context });
}
console.log(turn.finishReason, turn.text);
```

Leiten Sie [Geltungsbereich und Kontext](http.md#per-user-tool-permissions) aus der aktuellen Serversitzung ab. Öffnen Sie bei separater Freigabeanfrage den gespeicherten Thread mit `agent.resumeThread(threadId, { scope })` erneut und übergeben Sie aktuellen Kontext an `resume`. Leiten Sie nur `{ interruptId, approved }` aus der expliziten Entscheidungsoberfläche weiter. Die Laufzeit lehnt zusätzliche Felder ab. Werten Sie Freitext nie als Freigabe.

Mit `satisfies Tools<Context>` bleibt die Art jedes Tools erhalten. Prüfen Sie bei aktivierten Prüfpunkten und möglicherweise ausschließlich lesenden Tools vor dem Aufruf, ob `thread.resume` vorhanden ist. Eine reine Lesezuordnung unterstützt nur Wiederherstellung.

Die standardmäßige TTL beträgt fünf Minuten. Ändern Sie `execution.version`, wenn sich die Werkzeugimplementierung oder das Schema inkompatibel ändert. Argumente müssen durch JSON Round-Trip. Die Laufzeit validiert die ursprüngliche Eingabe und überprüft das analysierte Ergebnis mit den gespeicherten Argumenten. Ein erfolgreicher `resume` gibt einen Text RunResult mit null Modellnutzung zurück. Die erste Genehmigung verwendet `reply(result)`, wenn konfiguriert. Wiederholte Genehmigungen geben `Action completed.` zurück

## Ergebnis prüfen

Ein erfolgreich abgeschlossenes `execute` markiert die Operation vollständig. Passen Sie Dienstfehler wie `{ ok: false }` an dieser Grenze an. Ein geworfener Fehler nach einem Anspruch kann das Ergebnis unbekannt lassen. [Vergleichen Sie es](#reconcile-an-uncertain-write), bevor Sie die Operation erneut versuchen.

Mit `preview` allein ist eine Freigabe nötig und der Chat kann die [Vorschau](tools.md#ask-what-would-change) vor einer Änderungsanfrage zeigen. Für eine Vorschau nur bei der Bestätigung verwenden Sie `approval: 'required'`.

Setzen Sie für eine explizite Richtlinie `approval` auf `'required'`, `'not_required'` oder eine Funktion, die anhand validierter Eingaben und Anfragekontext einen dieser Werte liefert. Pflicht- und dynamische Richtlinien erfordern ein nebenwirkungsfreies `preview`. Nur bei konstantem `'not_required'` darf es fehlen. Eine fehlerhafte oder ungültige Vorschau stoppt die Ausführung.

Geben Sie JSON von maximal 16 KiB mit einem nicht leeren `revision` und `summary`, einem `changes`-Objekt und optional einem `warnings`-Array von Strings zurück. Jede Änderung hat einen `before`-Wert, einen `after`-Wert oder beides. Fügen Sie alle wesentlichen Details in die benutzerseitige Zusammenfassung ein, einschließlich Gebühren und Warnungen.

Die Laufzeitumgebung berechnet die Vorschau vor einem bestätigten Schreiben neu. Eine Änderung an einem beliebigen Feld, einschließlich einer Warnung oder einer Gebühr bei derselben Überarbeitung, erfordert eine neue Entscheidung. Object Key Order wird ignoriert. Ein erneuter Interrupt hat eine neue ID und den ursprünglichen Ablauf. Zeigen Sie die aktualisierte Zusammenfassung und sammeln Sie eine neue Entscheidung. Die Business-API muss Berechtigungen, Verfügbarkeit und `expectedVersion` atomar mit dem Schreiben prüfen und den mitgelieferten idempotency-Schlüssel durchsetzen. Geben Sie `{ status: 'version_conflict' }` nur dann zurück, wenn das bedingte Schreiben keine Wirkung hatte und eine neue Vorschau erforderlich ist.

Eine erforderliche Aktion ohne einen erneuten Bestätigungsfluss wird mit `confirmation_required` gestoppt. Standalone- und MCP-Aufrufe können keine Agentengenehmigungen verbrauchen. Verwenden Sie `'not_required'` nur, wenn die sofortige Ausführung sicher ist oder eine andere vertrauenswürdige Schicht eine Bestätigung erzwingt.

## Prüfer für eine Vorschau auswählen

Setzen Sie `execution.requireApproval: true` mit Unterbrechungen, um auch für sofortige Aktionen eine menschliche Zustimmung zu erfordern. Eine Aktion ohne gültige Vorschau kann nicht unter diese Richtlinie fallen. Geben Sie `execution.reviewPreview` an, um ein vom Host ausgewähltes Modell zu fragen, ob es fortfahren soll. Zum Beispiel kann ein Host ein Überprüfungsmodell anfordern, um die Gebühr gegen das angegebene Limit des Kunden zu überprüfen.

```ts
async function reviewPreview(display: Omit<ToolPreview, 'revision'>) {
  return (await reviewModel.check(display)) === 'continue' ? 'continue' as const : 'stop' as const;
}
```

Der Callback erhält die Zusammenfassung, Änderungen und optionale Warnungen. Der Host besitzt seine Modellverbindung, Kosten und Timeouts. Die Rückgabe von `'continue'` lässt alle menschlichen Zulassungsanforderungen bestehen. Ein geändertes Ziel wird erneut überprüft, bevor ein neuer Interrupt ausgegeben werden kann. Ein passender Lebenslauf erfordert keine zusätzliche Inferenz. Halten Sie sensible Daten aus den Anzeigefeldern fern.

## Speicherung und Fehlerbehebung

Verwenden Sie ein persistentes `ThreadStore` mit `withLock`. Speichern Sie die komplette Snapshot-Zeichenfolge, einschließlich des privaten Interrupt-Datensatzes, unter dem undurchsichtigen Schlüssel. Schützen Sie diesen Datensatz wie die Originaldaten. Halten Sie eine Cross-Worker-exklusive Sperre durch Ladung, Anspruch, Geschäftsausführung und Quittung speichern. Jede Rettung muss dauerhaft sein, wenn sich ihr Versprechen auflöst. Eine Transaktion, die den Anspruch nach einem Schreiben zurückdrehen oder seinen Callback automatisch wiederholen kann, ist ungeeignet.

| Status | Verhalten |
| --- | --- |
| Ausstehend | Die Ausführung ist beendet und die Sperre ist aufgehoben. Bis zur Entscheidung oder zum Ablauf verursacht eine neue Nachricht einen Konflikt. |
| Abgelaufen, für ungültig erklärt oder abgelehnt | Der ursprüngliche Befehl kann nicht mehr ausgeführt werden. Eine neue Anfrage benötigt eine neue Überprüfung. |
| Zur Ausführung übernommen | Vor dem Schreiben wird die Übernahme dauerhaft gespeichert. Wiederholen Sie den Schreibvorgang niemals, solange das Ergebnis ungewiss ist. |
| Abgeschlossen | Eine erneute Freigabe liefert `Action completed.` zurück, solange der Beleg aktuell ist. Die nächste Gesprächsrunde ersetzt ihn. |

Wenn die nächste Frage im selben autorisierten Thread eintrifft, übergeben Workers und AI SDK den letzten abgeschlossenen oder abgelehnten Genehmigungsstatus an die Generierung und Überprüfung. Dieses Signal enthält keine Genehmigungs-ID, Argumente oder Ergebnisse. Eine Aufforderung zum Stoppen kann eine abgeschlossene Operation nicht rückgängig machen. Zeigen Sie das aufgezeichnete Ergebnis und fordern Sie eine neue Genehmigung für eine Umkehrung an.

Nach dem Verlust des Workers oder einer ausgefallenen Quittungsspeicherung lehnt ein beanspruchter Thread neue Arbeit ab. Abgleichen Sie die Interrupt-ID mit der Business-API unter derselben Speichersperre, bevor Sie den Datensatz vervollständigen oder ungültig machen.

Der Serverbeobachter erhält `interrupt.created` nach dem Speichern des ausstehenden Datensatzes und `interrupt.resolved` nach seiner ersten dauerhaften Entscheidung. Genehmigt markiert einen gespeicherten Anspruch. Andere Ergebnisse werden abgelehnt, abgelaufen oder ungültig gemacht. Der Ablauf wird beim Zugang beobachtet. Events sind Best-Effort-Telemetrie ohne Genehmigungs-IDs und ersetzen niemals Quittungen.

### Ausstehenden Vorgang abbrechen

Durch das Trennen, Schließen eines Streams oder Abbrechen einer HTTP-Anfrage wird eine gespeicherte Genehmigungsanforderung nicht widerrufen. Um es zu stornieren, senden Sie `approved: false` für seine genaue Interrupt-ID. Die erste dauerhafte Entscheidung gewinnt über Geräte hinweg. Die Stornierung kann einen versandten Text nicht rückgängig machen. Nur der ursprüngliche Auftraggeber unter demselben Zulassungsumfang kann entscheiden. Verkörpern Sie keinen Antragsteller, um die Genehmigung zu delegieren. MCP und `bindTools()` setzen unabhängig voneinander Berechtigungen und Bestätigungen durch und haben keinen Zugriff auf die gespeicherte Entscheidung.

### Schreibvorgang mit ungewissem Ausgang abgleichen

Eine Aktion kann `reconcile: async ({ idempotencyKey, context, abortSignal }) =>
context.booking.lookupOutcome(idempotencyKey, abortSignal)` liefern. Fragen Sie das maßgebliche Buchungssystem mit demselben Schlüssel ab, den Sie in `execute` übergeben haben. Geben Sie `completed`, `not_executed` (auch bei noch laufenden Vorgängen ist eine Wirkung sicher ausgeschlossen) oder `unknown` zurück. Fehlt der Eintrag in einem Index mit verzögerter Konsistenz, bleibt das Ergebnis unbekannt.

Für einen bereits zur Ausführung übernommenen Vorgang legen Sie die ursprüngliche Genehmigung erneut vor oder verwenden Sie `thread.recover(runId)` mit Checkpoints. Unter der Threadsperre überprüft die Laufzeit die Autorisierung und die Ausführungsversion erneut. Wenn der Anspruch einen Ausführungskontrollpunkt hat, muss das Budgetkonto auch mit dem gespeicherten Konto übereinstimmen. Bei Interrupts allein speichert der Claim kein Budgetkonto.

Auch nach Ablauf prüft der Abgleich nur den Status des Vorgangs. Er ruft weder das Modell auf noch wiederholt er den Schreibvorgang. Bestätigte Ergebnisse ersetzen den Anspruch durch eine deterministische Quittung. Eine neue Anfrage ist nach Nichtausführung erforderlich. Unbekannte Ergebnisse, Ausnahmen und fehlende Handler lassen den Anspruch blockiert. Das Lookup selbst muss sicher sein, um es zu wiederholen.
