---
title: "Gespeicherte Threads migrieren"
sourceRevision: 0b60fec8b1c88d5f39e811ddea303feb1d4b5270e94021031c8b05fc355a1866
---

## Lesezugriffe zu einem gespeicherten Chat hinzufügen

Behalten Sie Thread-ID, Vertragsversion und Speicherbereich für den authentifizierten Nutzer und die Ressource bei. Ein Chat ohne gespeicherten Vorschlag, reservierten Schreibvorgang oder Beleg kann mit zusätzlichen Lesezugriffen fortgesetzt werden, wenn alle bisher autorisierten Toolnamen verfügbar bleiben.

- `restore` liest den Chat nur. Der nächste erfolgreiche Speichervorgang erfasst die erweiterte Menge. Danach führen weniger Tools, Umbenennungen oder Rechteentzug zu `thread_conflict`.
- Starten Sie für eine neu autorisierte Aktion einen neuen Chat. Eine zusätzliche Aktion in einem gespeicherten Chat verursacht auch mit Vorschau `thread_conflict` bei `restore`, `run` und `stream`. Dadurch können alte Anfragen die neue Aktion später nicht auslösen. Mit den ursprünglichen Tools können Sie den alten Chat fortsetzen.
- Gespeicherte Vorschläge, auch abgelaufene, reservierte Schreibvorgänge und Belege verlangen genau die ursprünglich autorisierten Namen. Verwenden Sie die ursprüngliche Konfiguration zur Klärung oder Wiederherstellung. Die Toolverfügbarkeit muss auch während der gesamten gespeicherten Runde stabil bleiben.

Das SDK sieht autorisierte Namen. Allein am Namen erkennt es weder den Unterschied zwischen Registrierung und Rechtevergabe noch den Austausch eines Tools unter gleichem Namen. Prüfen Sie den Zugriff in der App bei jeder Anfrage. Starten Sie einen eigenen Thread, wenn sich früherer Kontext nach einer Rechteänderung nicht mehr sicher nutzen lässt. Ändern Sie beim Ersetzen eines Tools durch inkompatibles Verhalten die Vertragsversion.

## Sicher zwischen Umgebungen wechseln

Vergleichen Sie alte und neue Speicherformate und Toolverträge. Sind beide kompatibel und [haben dieselben Nutzer weiterhin Zugriff auf dieselben Tools](#compatible-storage-formats), behalten Sie die Vertragsversion bei, um Verlauf und offene Vorschläge zu übernehmen.

Gehen Sie bei inkompatiblen Speicherformaten, geänderter Bedeutung einer Tooleingabe oder geänderten Aktualisierungsbedingungen wie folgt vor.

1. Nehmen Sie in der alten Umgebung keine neuen Änderungsanfragen mehr an. Akzeptieren Sie dort weiterhin Entscheidungen zu bereits angezeigten Vorschlägen.
2. Warten Sie auf Entscheidungen zu offenen Vorschlägen und verarbeiten Sie diese vollständig oder lassen Sie die Vorschläge ablaufen. Verwenden Sie bei geändertem Toolvertrag nie eine alte Freigabe.
3. Suchen Sie bei unbekanntem Ergebnis den Beleg per Vorschlags-ID im Buchungsdienst. Prüfen Sie begonnene Schreibvorgänge auch nach Ablauf der Freigabe. Ein Konflikt allein beweist kein Scheitern.
4. Weisen Sie der geänderten Toolspezifikation eine neue Vertragsversion zu. Nutzen Sie bei inkompatiblen Formaten getrennte Speicher oder Schlüsselpräfixe für beide Umgebungen.
5. Testen Sie vor der Verkehrsumstellung Zugriffskontrollen, Freigabe, Ablehnung und Wiederherstellung an einer Testbuchung in der neuen Umgebung.

### Kompatible Speicherformate

Behalten Sie Eigentümerbereich und Vertragsversion bei. Ändern Sie die autorisierten Toolnamen nur beim [Hinzufügen von Lesezugriffen zu einem gespeicherten Chat](#add-reads-to-a-saved-chat). Offene Vorschläge und bereits reservierte Schreibvorgänge erfordern auch die ursprüngliche Tool-ID. Bei Abweichungen stoppt das SDK vor Vorschau, Ausführung oder Wiederherstellung. Es löst eine Ausnahme aus und protokolliert bei konfiguriertem Logger `thread_conflict`. Der HTTP-Handler liefert bei einer gültigen Anfrage mit Konflikt HTTP 409 oder ein SSE-Fehlerereignis.

### Inkompatible Speicherformate

Das aktuelle SDK kann weder String-Snapshots aus v0.6.1 noch ältere Chat-Threads oder Übergangsdatensätze im Format `{state, version}` wiederherstellen. Es gibt keine automatische Umwandlung. Stellen Sie diese Daten einschließlich eigener Thread-IDs mit dem alten SDK und ursprünglichen Speicher wieder her. Erraten Sie fehlende Tool-IDs nie anhand der aktuellen Toolliste.

Beschränken Sie den Speicher in der neuen Umgebung auf den authentifizierten Nutzer und die Zielressource. Verwenden Sie vom SDK erzeugte UUIDs oder [wählen Sie für die erste Frage eine neue UUID](reference/http.md#requests). Bei Thread-IDs außerhalb des UUID-Formats und bei Entscheidungsanfragen im alten Format liefert der HTTP-Handler den Status 400.

Stoppen Sie für ein Rollback zuerst Schreibvorgänge in der neuen Umgebung und prüfen Sie Vorgänge mit unbekanntem Ergebnis. Greifen Sie nur mit dem alten Code auf den alten Speicher zu.

## Umstieg von 0.x auf 1.x

Testen Sie das neue SDK vor dem Upgrade mit Kopien repräsentativer Datensätze
in einer isolierten Umgebung mit simulierten Diensten. Berücksichtigen Sie einen offenen
Vorschlag, einen reservierten Vorgang und einen Beleg für einen abgeschlossenen Vorgang.
Prüfen Sie, ob der Zugriff weiterhin auf denselben Nutzer und dieselbe Ressource beschränkt ist,
ob beim erneuten Öffnen nichts geschrieben wird und ob nur eine gültige Entscheidung
einen Vorschlag verbindlich umsetzen kann. Die [Kompatibilitätsgarantie für 1.x](compatibility.md)
gilt ab den mit 1.0.0 gespeicherten Datensätzen. Die Testdaten für Vorabversionen decken nur bestimmte frühere Builds ab.

Unterscheiden Sie die folgenden Versionen.

| Wert | Zuständigkeit und Zweck |
| --- | --- |
| SDK-Version | Sie wählen das npm-Paket oder die Python-Distribution aus. |
| Speicherformat | Das SDK liest seine internen Zustands- und Nachrichtendaten. Speichern Sie diese unverändert. |
| Vertragsversion des Agenten | Der Host kennzeichnet damit, welche Geschäftsregeln miteinander kompatibel sind. |
| Thread-Version | Der Speicher prüft und erhöht diesen Zähler beim Speichern in einem atomaren Schritt. |
| MCP-Protokollversion | Client und Server einigen sich auf das Übertragungsprotokoll. |

Leiten Sie bei einer schrittweisen Bereitstellung alle Schreibzugriffe je Speicherbereich an
eine einzige kompatible SDK-Generation. Lassen Sie ältere Instanzen erst nach einer Prüfung
der Kompatibilität in umgekehrter Richtung auf Datensätze zugreifen, die das neuere SDK
bereits aktualisiert hat. Lassen Sie vor einem Rollback laufende Vorgänge auslaufen, gleichen Sie
offene Schreibvorgänge mit dem Fachdienst ab und halten Sie neuere Datensätze für ein kompatibles SDK lesbar.
Überschreiben Sie nie einen neueren Beleg mit einem alten Snapshot. Wiederholen Sie einen Schreibvorgang
auch dann nicht allein deshalb, weil das bisherige SDK den Thread nicht öffnen kann.

## Verschachtelte Tool-Eingaben prüfen

Prüfen Sie, welche Schlüssel bestehende Formulare und Clients senden. Ein Tippfehler in einem verschachtelten Buchungsobjekt kann sonst dazu führen, dass der Standardwert für die Gästezahl verwendet wird. Das SDK lehnt unbekannte Schlüssel in verschachtelten [Zod-Eingabeobjekten](reference/typescript-tools.md) und [Pydantic-Eingabemodellen](reference/python-tools.md) jetzt standardmäßig ab. Wenn Ihre App zusätzliche Felder bewusst zulässt, legen Sie das am jeweiligen verschachtelten Objekt fest.

## Numerische Aktionseingaben unverändert erhalten

Um Beträge mit Nachkommastellen exakt zu übermitteln, verwenden Sie eine Dezimalzeichenkette wie `"70368744177664.01"` oder geben Sie den Betrag in Cent als ganze Zahl im sicher darstellbaren Bereich an. Erhält das SDK die unverarbeiteten JSON-Daten des Modells, lehnt es Dezimalzahlen ab, deren Wert sich bei der Umwandlung ändert oder die verschiedene Worker unterschiedlich runden. Ziffern, die der Anbieter bereits weggerundet hat, kann das SDK nicht wiederherstellen. Bei der erneuten Prüfung eines Vorschlags behandelt es `100` und `100.0` als denselben Betrag. Wird aus der Zahl eine Zeichenkette, ist weiterhin eine neue Entscheidung erforderlich.

Verwenden Sie für große IDs Zeichenketten. In Argumenten verwalteter Aktionen und im Vorschaufeld `changes` sind nur endliche Zahlen mit einem Betrag unter 2⁵³ zulässig. So können beide SDKs ganze Zahlen exakt beibehalten, wenn ein anderer Worker die Aktion fortsetzt. Senden Sie etwa `"9007199254740993"` schon an der Quelle als Zeichenkette, bevor JavaScript den Wert runden kann.

Bei einer älteren offenen Aktion mit Werten außerhalb dieses Bereichs liefert das SDK beim Wiederherstellen oder Freigeben `thread_conflict`. Lehnen Sie die Aktion mit der ursprünglichen ID ab oder lassen Sie sie ablaufen. Wenn Sie das Eingabeschema ändern, [aktualisieren Sie die Vertragsversion](#switch-environments-safely) und fordern Sie eine neue Entscheidung an. Bestehende Reservierungen für Schreibvorgänge und Belege bleiben für die Wiederherstellung verfügbar.

## Änderungen je SDK

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## Veraltete Revision vor dem Schreiben melden

Ändern Sie Aktionen, die mit dem Rückgabewert `{ status: 'version_conflict' }` Schreibvorgänge stoppen. Importieren Sie `VersionConflictError` aus `@agent-inside/core` und verwenden Sie `throw new VersionConflictError()` in TypeScript. Importieren Sie die Ausnahme in Python aus `agent_inside` und verwenden Sie `raise VersionConflictError()`. Entfernen Sie die Konfliktvariante aus dem Rückgabetyp. Das SDK validiert nun alle Rückgabewerte einschließlich Objekten mit diesem Status als Anwendungsdaten.

Suchen Sie vor dem Upgrade nach `version_conflict` und testen Sie beim Commit eine veraltete Revision mit null Schreibvorgängen und einem Beleg mit Status `not_executed`. Erfüllt der frühere Rückgabewert das Ausgabeschema, kann das SDK auch ohne Schreibvorgang `executed` melden.

Verwenden Sie diese Ausnahme nur bei veralteter freigegebener Revision, wenn die App nichts geändert hat. Verwaltete Aktionen melden `not_executed`. Fangen Sie die Ausnahme bei direkten Aufrufen mit sofortiger Ausführung (`preview: false` oder `preview=False`) in der App ab. Könnte der Schreibvorgang erfolgreich gewesen sein, prüfen Sie vor einem neuen Versuch den ursprünglichen Vorgang.

## Freigabe unabhängig von der Vorgangs-ID prüfen

Suchen Sie vor dem Upgrade nach Handlern, die allein `actionId` oder `action_id` als Freigabe werten. Prüfen Sie auch die freigegebene `revision` und kontrollieren Sie vor dem Schreiben erneut Berechtigungen und Bedingungen. Revision und ID müssen aus derselben Freigabe stammen. Deklarieren Sie in Python beide Parameter oder lassen Sie beide weg. Verwenden Sie für Handler, die eine sofortige Ausführung erlauben, jeweils `None` als Standardwert.

| Ausführung | Aktions-ID des SDK | Revision des SDK |
| --- | --- | --- |
| Freigegebener Vorschlag | ID des geprüften Vorschlags | Freigegebene Revision |
| Sofort über einen Agenten oder MCP | Gespeicherte Vorgangs-ID | Keine |
| Sofort per direktem Funktionsaufruf | Keine | Keine |

Speichern Sie Belege nach Zugriffsbereich des Aufrufers und Vorgangs-ID. Stellen Sie bei einer verlorenen Antwort den Thread mit dem SDK auf dem Host wieder her. Das Ergebnis `outcome_unknown` enthält jetzt die gespeicherte ID. Ergänzen Sie `actionId` in TypeScript-Mocks dieses SDK-Ergebnisses. HTTP und SSE lassen die ID bei diesem Status weiterhin weg. [Prüfen Sie den ursprünglichen Schreibvorgang](reference/errors.md#when-the-outcome-is-unknown), bevor Sie ihn wiederholen. Verwenden Sie bei älteren sofortigen Schreibvorgängen den ursprünglichen Schlüssel der App, falls der Dienst die SDK-ID nie erhalten hat.
