---
title: "Eine Aktion unterbrechen und fortsetzen"
sourceRevision: 258ef6cea1c365c7d3cf7424432fe51fe5445113d8d43e8a61575013ca38ac68
---

Ein Gast möchte eine Reservierung von zwei auf drei Personen ändern. Zeigen Sie vor dem Speichern, dass der Gesamtpreis von 11.500 auf 15.500 Yen steigt. Wenn sich der Preis während der Genehmigung ändert, fragen Sie erneut. Der Buchungsdienst muss die Berechtigungen des Aufrufers und die Version in der gleichen Transaktion überprüfen.

## Aktion definieren

Markieren Sie Schreibzugriffe mit `@tool(kind=ToolKind.ACTION)` und registrieren Sie sie in `tools`. Ihre App gewährleistet Persistenz und Idempotenz. Bei [unversionierten Aktionen](api.md#agent) erlaubt nur der von `approve(name, args)` zurückgegebene Literalwert `True` die Ausführung.

Mit `contract_version` binden Sie jede Aktion dieses Agenten an die vom Benutzer bestätigte Vorschau. Dann erhält `approve(pending)` die vollständige Vorschau. Das Journal muss sie samt Revision speichern. Fehlen diese beim Fortsetzen eines ausstehenden oder beanspruchten Eintrags, lautet das Ergebnis `thread_conflict`. Jede Aktion erhält von der Laufzeit `expected_version` nur per Schlüsselwort. Das Modell liefert ausschließlich Geschäftsargumente.

Binden Sie `reservations` und `journal` an den authentifizierten Aufrufer. Verwenden Sie in Ihrem asynchronen Handler dieselbe `operation_id` für den Schreibvorgang und das Journal.

```python
from agent_inside import Agent, ToolKind, tool

async def change_booking(model, question, reservations, operation_id, journal, approve):
    @tool(kind=ToolKind.ACTION)
    async def update_reservation(reservation_id: str, guests: int, *, expected_version: str):
        return await reservations.update_if_current(
            reservation_id, guests, expected_version, operation_id
        )

    agent = Agent(model, tools=[update_reservation], contract_version="1", approve=approve)
    return await agent.run(question, operation=operation_id, journal=journal)
```

## Vorgang fortsetzen

Verwenden Sie für gespeicherte Gespräche [thread.resume](conversations.md#resume-an-action). Wiederholen Sie bei einem eigenständigen `agent.run` den Aufruf mit derselben Frage, ID und demselben Journal. Geben Sie bei einem Budget eine stabile, nicht leere Zeichenfolge `scope` für Konto und Abrechnungsrichtlinie an. Änderungen, Entfernen oder Hinzufügen eines Geltungsbereichs verhindern Freigabe und Abgleich bestehender Vorgänge.

- Wenn die Aktion eine [Vorschau](tools.md#preview-a-change) deklariert, verwenden beide Wege dieselbe Funktion. Andernfalls gilt: `journal.preview(name, args)` liest die aktuelle Revision, Zusammenfassung und Änderungen.
- `approve(pending)` prüft die Zustimmung für diesen genauen Datensatz. Bringen Sie `False` zum Aufschieben zurück. Nach der Genehmigung geben Sie den Datensatz unter `approved` mit aktuellen `authorized`, `valid` und `revision` Fakten zurück. Eine geänderte Vorschau erfordert eine neue Einwilligung.
- `journal.pending(record)` speichert eine aufgeschobene Anforderung oder überprüft einen identischen ausstehenden Datensatz. Geben Sie literal `True` auf Erfolg zurück. Jedes andere Ergebnis, einschließlich `None`, stoppt den Lauf mit `thread_conflict`. Überschreiben Sie niemals einen Anspruch. Wenn sich die Vorschau ändert, prüfen Sie, ob der ausstehende Eintrag für denselben Vorgang noch dem geladenen Stand entspricht, und ersetzen Sie nur diesen Eintrag atomar.
- `journal.claim(record)` überprüft erneut die Erlaubnis und den Ablauf, beansprucht atomar die Operation und gibt den erworbenen Datensatz unter `claimed` mit denselben Fakten zurück. Geben Sie `False` zurück, wenn der Anspruch fehlschlägt.
- Überprüfen Sie die Berechtigung bei Commit. Speichern Sie die Quittung mit dem Update. Geben Sie eine Zeichenfolge für den Erfolg oder `{"status": "version_conflict"}` zurück, wenn das bedingte Update fehlgeschlagen ist. Starten Sie eine neue Operation für einen bestätigten Konflikt. Wenn die Antwort verloren geht, muss `journal.load()` den gespeicherten Anspruch zurückgeben, damit `journal.reconcile(call)` die Quittung ohne weiteres Schreiben nachschlagen kann.

Das [Beispiel zur Wiederherstellung](examples.md#inspect-a-recovery) zeigt den Abgleich nach dem Verlust einer Antwort. Siehe [SQLite-Reservierungstests](../../sdk/python/tests/test_agent.py) für versionierte Schreibvorgänge. Das [unversionierte Journal](../../runtime/README.md#resume-a-pending-approval) verwendet einen anderen `claim`-Callback, der bei Erfolg `True` zurückgibt.

## Vor dem Aufruf abbrechen

Verwenden Sie für eine Anfrage mit Checkpoint in einer authentifizierten Route Ihrer Anwendung `await thread.discard(run_id, context=shop, operation=key, journal=journal)`. Der Eigentümer der Unterhaltung kann genau diese ausstehende Anfrage auch nach Entzug der Ausführungsberechtigung oder einer Änderung des Aktionsvertrags zurückziehen. Das gilt auch, wenn der erste Eintrag gespeichert wurde, aber die Bestätigung verloren ging. Der Thread speichert vor dem Journaleintrag einen Vergleichsschlüssel. Dieser berechtigt nicht zur Ausführung.

Bei eigenständigen Chat- oder MCP-Vorgängen übernimmt der Host den Abbruch. Übergeben Sie bei einem Budget auch das ursprüngliche `budget` an `discard`. Sowohl `discard` als auch ein negatives `resume` erfordern, dass `journal.cancel(expected, replacement)` den gesamten offenen Eintrag atomar vergleicht und nur bei Übereinstimmung den stornierten Ersatz speichert. Geben Sie bei Erfolg den Literalwert `True` zurück. Prüfen Sie in derselben Transaktion erneut die Eigentümerschaft.

Endet ein Thread vor dem ersten Journaleintrag, ruft `discard` die Methode `journal.cancel(None, replacement)` auf. Prüfen Sie in derselben Transaktion den Eigentümer und tragen Sie den Abbruch nur ein, wenn die Vorgangs-ID noch unbenutzt ist. Ein vorhandener ausstehender oder bereits beanspruchter Vorgang hat Vorrang.

Wurde der Abbruch im Journal gespeichert, aber nicht im Thread-Speicher, wiederholen Sie `discard` mit denselben IDs. Bei übereinstimmendem Abbruch kann der Thread den Checkpoint ohne erneuten Journaleintrag löschen.

Bewahren Sie den Abbruch unter der ursprünglichen ID auf, damit Wiederholungen `cancelled` liefern. Veraltete Entscheidungen und bereits beanspruchte Vorgänge lassen sich so nicht abbrechen. Gleichen Sie beanspruchte Vorgänge ab, bevor Sie neue beginnen. Weder das Schließen eines Streams noch die Ablehnung einer erneuten MCP-Freigabeprüfung bricht einen laufenden Geschäftsvorgang ab.
