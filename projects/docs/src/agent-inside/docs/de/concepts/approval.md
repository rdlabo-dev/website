---
title: "Freigabe"
sourceRevision: 67e244290b19c1ccc51ed8075fdea5dc8363521e4d470539e8dd2c82d64cd92b
---

Ein Gast möchte eine Reservierung von zwei auf vier Personen ändern. Zeigen Sie neue Gästezahl, Gesamtpreis, Ablaufzeit und etwaige Warnungen. Lassen Sie den Gast das angezeigte Angebot bestätigen oder ablehnen.

Die Thread-ID kennzeichnet das Gespräch, die Aktions-ID dieses konkrete Angebot. Binden Sie die Entscheidung an die angezeigte ID. Laden Sie beim Klick des Gastes niemals eine neuere ID.

## Garantien des Hosts

- Verwenden Sie pro Aufruf einen aktuellen authentifizierten Kontext. Beschränken Sie Speicher und Dienst auf den autorisierten Gast und die Ressource. Eine ID und eine passende Tool-Liste belegen keine Identität.
- Eine Aktion benötigt eine exklusive Thread-Sperre, dauerhaften Speicher und eine Vertragsversion. Ändern Sie die Version, wenn sich die Bedeutung eines gespeicherten Vorgangs ändert. Jeder Speichervorgang muss vor der Rückkehr festgeschrieben sein, auch wenn ein späterer Schritt abstürzt. Die SQLite-Testdaten trennen Sperre und Datentransaktion. Speichern Sie vor der Ausführung dauerhaft, dass die Aktion beansprucht wurde.
- Zeigen Sie die vollständige Unterbrechung samt Warnungen und Ablaufzeit. Die Laufzeit setzt eine Frist von 15 Minuten. Bei Freigabe wird die Vorschau wiederholt und auf Revision, Zusammenfassung, Änderungen und Warnungen geprüft. Geänderte Bedingungen erfordern eine neue Unterbrechung. Ablehnung schließt das Angebot ohne Ausführung.
- Der Geschäftsdienst muss aktuelle Berechtigung und erwartete Revision prüfen und zugleich atomar die Eindeutigkeit der Aktions-ID erzwingen. Ein erfolgreicher Callback muss eine festgeschriebene Änderung bedeuten. Geben Sie `{status: "version_conflict"}` nur zurück, wenn der Dienst jede Wirkung ausgeschlossen hat. Andere unklare Fehler müssen Ausnahmen auslösen. Erfolgswerte werden am Ausgabeschema der Aktion geprüft.

## Wenn sich der Preis ändert

Steigt der Preis vor der Bestätigung, gilt die frühere Entscheidung nicht für den neuen Betrag. Zeigen Sie die aktualisierten Bedingungen und warten Sie auf eine neue Entscheidung. Ein Modellurteil kann das Angebot nicht freigeben.

Beschränken Sie den Dienst auch bei einem Ansichtswechsel auf den ursprünglichen Gast und die Buchung. Geht die Antwort verloren, [stellen Sie zuerst den ursprünglichen Vorgang wieder her](recovery.md), bevor Sie eine weitere Änderung anbieten.

## MCP

Der Host zeichnet vor dem Warten die Thread-ID auf, zeigt das vollständige Angebot in einer vertrauenswürdigen Oberfläche und gibt die Entscheidung des authentifizierten Benutzers zurück. Leiten Sie eine Freigabe niemals allein aus Tool-Argumenten oder einer Eingabeaufforderung des Clients ab. Die Bestätigung läuft ohne Modell. Bei Ablehnung erhalten Sie einen Ablehnungsbeleg. Nur Status und öffentlicher Belegtext werden über MCP übertragen.

Die Serverversion kennzeichnet den gespeicherten Vertrag. Bei Abweichung erhalten Sie `thread_conflict`. Klären Sie offene Änderungen mit der ursprünglichen Version. Nach einem Verbindungsabbruch **`tools/call` nicht wiederholen**. Ein neuer Aufruf erzeugt ein separates Angebot. Öffnen Sie den aufgezeichneten Thread erneut und [prüfen Sie den Beleg](recovery.md).

[TypeScript-Server](../typescript/mcp.md#approve-a-change-in-the-host) · [Python-Server](../python/mcp.md#approve-a-change-in-the-host)

[Entwicklerleitfaden](../README.md)
