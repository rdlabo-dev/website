---
title: "Gespeicherte Threads migrieren"
sourceRevision: 26c69d2f568c5994459a162fef5392894c8dd07abedd2f94b29661a70382b1e9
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

Beschränken Sie den Speicher in der neuen Umgebung auf den authentifizierten Nutzer und die Zielressource. Nutzen Sie vom SDK erzeugte UUIDs für neue Gespräche. Der HTTP-Handler liefert bei Thread-IDs außerhalb des UUID-Formats und alten Entscheidungsanfragen 400.

Stoppen Sie für ein Rollback zuerst Schreibvorgänge in der neuen Umgebung und prüfen Sie Vorgänge mit unbekanntem Ergebnis. Greifen Sie nur mit dem alten Code auf den alten Speicher zu.

## Änderungen je SDK

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## Veraltete Revision vor dem Schreiben melden

Ändern Sie Aktionen, die mit dem Rückgabewert `{ status: 'version_conflict' }` Schreibvorgänge stoppen. Importieren Sie `VersionConflictError` aus `@agent-inside/core` und verwenden Sie `throw new VersionConflictError()` in TypeScript. Importieren Sie die Ausnahme in Python aus `agent_inside` und verwenden Sie `raise VersionConflictError()`. Entfernen Sie die Konfliktvariante aus dem Rückgabetyp. Das SDK validiert nun alle Rückgabewerte einschließlich Objekten mit diesem Status als Anwendungsdaten.

Suchen Sie vor dem Upgrade nach `version_conflict` und testen Sie beim Commit eine veraltete Revision mit null Schreibvorgängen und einem Beleg mit Status `not_executed`. Erfüllt der frühere Rückgabewert das Ausgabeschema, kann das SDK auch ohne Schreibvorgang `executed` melden.

Verwenden Sie diese Ausnahme nur bei veralteter freigegebener Revision, wenn die App nichts geändert hat. Verwaltete Aktionen melden `not_executed`. Fangen Sie die Ausnahme bei sofortigen Aufrufen mit `preview: false` oder `preview=False` in der App ab. Könnte der Schreibvorgang erfolgreich gewesen sein, prüfen Sie vor einem neuen Versuch den ursprünglichen Vorgang.
