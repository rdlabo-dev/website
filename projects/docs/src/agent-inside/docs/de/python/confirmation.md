---
title: "Eine Aktion unterbrechen und fortsetzen"
sourceRevision: b28139d89ec13e230e14b741910a9c766ae0ff503ba46ae63a5893b30c21b39c
---

Ein Gast möchte eine Reservierung von zwei auf drei Personen ändern. Zeigen Sie vor dem Speichern, dass der Gesamtpreis von 11.500 auf 15.500 Yen steigt. Wenn sich der Preis während der Genehmigung ändert, fragen Sie erneut. Der Buchungsdienst muss die Berechtigungen des Aufrufers und die Version in der gleichen Transaktion überprüfen.

## Aktion definieren

Registrieren Sie Schreibvorgänge in `actions`. Ihre App ist für die Speicherung und die Idempotenz verantwortlich. Für [unversionierte Aktionen](api.md#agent) erlaubt nur ein literales `True` aus `approve(name, args)` die Ausführung.

Setzen Sie `contract_version`, um jede Aktion auf diesem Agenten an die vom Benutzer genehmigte Vorschau zu binden. In diesem Modus erhält `approve(pending)` die vollständige Vorschau. Jede Aktion akzeptiert ausschließlich als benanntes Argument den Wert `expected_version` aus der Laufzeit. Das Modell liefert nur die geschäftlichen Argumente.

Binden Sie `reservations` und `journal` an den authentifizierten Aufrufer. Verwenden Sie in Ihrem asynchronen Handler dieselbe `operation_id` für den Schreibvorgang und das Journal.

```python
from agent_inside import Agent

async def change_booking(model, question, reservations, operation_id, journal, approve):
    async def update_reservation(reservation_id: str, guests: int, *, expected_version: str):
        return await reservations.update_if_current(
            reservation_id, guests, expected_version, operation_id
        )

    agent = Agent(model, actions=[update_reservation], contract_version="1", approve=approve)
    return await agent.run(question, operation=operation_id, journal=journal)
```

## Vorgang fortsetzen

Verwenden Sie zum Fortsetzen dieselbe Frage, dieselbe ID und dasselbe Journal wie beim ersten Aufruf. Wenn Sie ein Budget angeben, geben Sie ihm eine stabile, nicht leere `scope`-Zeichenfolge, die das Konto und die Abrechnungsrichtlinie identifiziert. Das Ändern, Entfernen oder Hinzufügen eines Geltungsbereichs verhindert die Genehmigung und den Abgleich eines bestehenden Vorgangs.

- Wenn die Aktion eine [Vorschau](tools.md#preview-a-change) deklariert, verwenden beide Wege dieselbe Funktion. Andernfalls gilt: `journal.preview(name, args)` liest die aktuelle Revision, Zusammenfassung und Änderungen.
- `approve(pending)` prüft die Zustimmung für diesen genauen Datensatz. Bringen Sie `False` zum Aufschieben zurück. Nach der Genehmigung geben Sie den Datensatz unter `approved` mit aktuellen `authorized`, `valid` und `revision` Fakten zurück. Eine geänderte Vorschau erfordert eine neue Einwilligung.
- `journal.pending(record)` speichert eine aufgeschobene Anforderung oder überprüft einen identischen ausstehenden Datensatz. Geben Sie literal `True` auf Erfolg zurück. Jedes andere Ergebnis, einschließlich `None`, stoppt den Lauf mit `thread_conflict`. Überschreiben Sie niemals einen Anspruch. Wenn sich die Vorschau ändert, prüfen Sie, ob der ausstehende Eintrag für denselben Vorgang noch dem geladenen Stand entspricht, und ersetzen Sie nur diesen Eintrag atomar.
- `journal.claim(record)` überprüft erneut die Erlaubnis und den Ablauf, beansprucht atomar die Operation und gibt den erworbenen Datensatz unter `claimed` mit denselben Fakten zurück. Geben Sie `False` zurück, wenn der Anspruch fehlschlägt.
- Überprüfen Sie die Berechtigung bei Commit. Speichern Sie die Quittung mit dem Update. Geben Sie eine Zeichenfolge für den Erfolg oder `{"status": "version_conflict"}` zurück, wenn das bedingte Update fehlgeschlagen ist. Starten Sie eine neue Operation für einen bestätigten Konflikt. Wenn die Antwort verloren geht, muss `journal.load()` den gespeicherten Anspruch zurückgeben, damit `journal.reconcile(call)` die Quittung ohne weiteres Schreiben nachschlagen kann.

Das [Beispiel zur Wiederherstellung](examples.md#inspect-a-recovery) zeigt den Abgleich nach dem Verlust einer Antwort. Siehe [SQLite-Reservierungstests](../../sdk/python/tests/test_agent.py) für versionierte Schreibvorgänge. Das [unversionierte Journal](../../runtime/README.md#resume-a-pending-approval) verwendet einen anderen `claim`-Callback, der bei Erfolg `True` zurückgibt.

## Vor dem Aufruf abbrechen

Verwenden Sie für eine Anfrage mit Checkpoint in einer authentifizierten Route Ihrer Anwendung `await thread.discard(run_id, context=shop, operation=key, journal=journal)`. Der Eigentümer der Unterhaltung kann genau diese ausstehende Anfrage auch nach Entzug der Ausführungsberechtigung oder einer Änderung des Aktionsvertrags zurückziehen. Das gilt auch, wenn der erste Eintrag gespeichert wurde, aber die Bestätigung verloren ging. Der Thread speichert vor dem Journaleintrag einen Vergleichsschlüssel. Dieser berechtigt nicht zur Ausführung.

Bei eigenständigen Chat- und MCP-Vorgängen gelten weiterhin die aktuellen Berechtigungs- und Vertragsprüfungen. Für eigenständige Chat- oder MCP-Vorgänge übergeben Sie den exakten Datensatz des Hosts an `await agent.cancel_pending(record, context=shop, operation=key, journal=journal)`. Übergeben Sie bei einem Budget auch das ursprüngliche `budget` an `discard`. In beiden Fällen muss `journal.cancel(expected, replacement)` den gesamten ausstehenden Datensatz atomar vergleichen und nur bei Übereinstimmung durch den Abbruchdatensatz ersetzen. Geben Sie bei Erfolg ausdrücklich `True` zurück. Prüfen Sie in dieser Transaktion erneut den Eigentümer.

Endet ein Thread vor dem ersten Journaleintrag, ruft `discard` die Methode `journal.cancel(None, replacement)` auf. Prüfen Sie in derselben Transaktion den Eigentümer und tragen Sie den Abbruch nur ein, wenn die Vorgangs-ID noch unbenutzt ist. Ein vorhandener ausstehender oder bereits beanspruchter Vorgang hat Vorrang.

Wurde der Abbruch im Journal gespeichert, aber nicht im Thread-Speicher, wiederholen Sie `discard` mit denselben IDs. Bei übereinstimmendem Abbruch kann der Thread den Checkpoint ohne erneuten Journaleintrag löschen.

Bewahren Sie den Abbruch unter der ursprünglichen ID auf, damit Wiederholungen `cancelled` liefern. Veraltete Entscheidungen und bereits beanspruchte Vorgänge lassen sich so nicht abbrechen. Gleichen Sie beanspruchte Vorgänge ab, bevor Sie neue beginnen. Weder das Schließen eines Streams noch die Ablehnung einer erneuten MCP-Freigabeprüfung bricht einen laufenden Geschäftsvorgang ab.
