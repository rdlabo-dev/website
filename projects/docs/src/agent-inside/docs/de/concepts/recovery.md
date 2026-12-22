---
title: "Wiederherstellung"
sourceRevision: a026e7c60f3af482b8eddc75a57a8f861d6668832b8f35bb6093d0f147f20217
---

Bricht die Verbindung beim Speichern einer Buchung ab, öffnen Sie den ursprünglichen Thread unter demselben autorisierten Eigentümer und rufen Sie `restore` auf. Wiederholen Sie den Schreibzugriff nicht. Aktualisieren Sie die Ansicht anhand des Ergebnisses getrennt vom generierten Text.

| Ergebnis | Vorgehen |
| --- | --- |
| Offenes Angebot | Vollständige Vorschau anzeigen und ausdrückliche Entscheidung abwarten. |
| Aktion abgeschlossen | Bestätigung anzeigen und Datensatz neu laden. Bei Fehler nur die Abfrage wiederholen. |
| Abgelehnt oder sicher nicht ausgeführt | Gast informieren, dass die Änderung unterblieb. |
| `outcome_unknown` | Vorgang blockiert lassen und mit dem ursprünglichen Dienst klären. |
| `thread_conflict` | Vor erneutem Öffnen Eigentümer, autorisierte Tools und Vertragsversion prüfen. |

## Beleg prüfen

Jede Aktion stellt `reconcile` bereit, um ihren Beleg per Aktions-ID abzurufen. Geben Sie `completed` nur bei passendem Beleg und `not_executed` nur dann zurück, wenn der ursprüngliche Vorgang niemals festgeschrieben werden kann. Ein fehlender Beleg allein beweist keines von beidem. Selbst ein Absturz nach dauerhafter Beanspruchung, aber vor Ausführung kann dienstseitige Klärung erfordern.

Für öffentliche Bestätigungen geben Sie bei Ausführung und Abgleich dieselben Felder `status` und `text` zurück. Nehmen Sie beide ins Ausgabeschema auf. Andere Erfolgswerte erhalten eine allgemeine Bestätigung. Halten Sie private Daten aus der Nachricht heraus, da sie ins Gespräch eingeht.

Eine wiederholte identische Entscheidung kann den jüngsten Beleg liefern. Eine veraltete oder gegenteilige Entscheidung kann nichts schreiben. Die nächste gespeicherte Runde ersetzt die letzte Entscheidung. Siehe [Neustarttests](../../test/journey.py).

## Datenverkehr sicher umstellen

1. Pausieren Sie neue Schreibzugriffe auf der alten Bereitstellung. Schließen Sie dort offene Freigaben ab oder lassen Sie sie ablaufen. Gleichen Sie ungewisse Schreibvorgänge vor einem erneuten Versuch mit dem ursprünglichen Dienst ab.
2. Halten Sie alte Snapshots getrennt. Starten Sie 0.3-Threads in einem neuen Speichernamensraum für den authentifizierten Benutzer und die Ressource. Verwenden Sie eine alte Freigabe nie erneut für ein neues Tool.
3. Prüfen Sie vor der Umstellung Zugriff, Freigabe, Ablehnung und Wiederherstellung mit einer Testbuchung. Pausieren Sie für ein Rollback zuerst Schreibzugriffe und gleichen Sie die neue Bereitstellung ab. Öffnen Sie mit dem alten Code nur den alten Namensraum. Prüfen Sie Geschäftsdaten erneut, bevor Sie Änderungen annehmen.

[Entwicklerleitfaden](../README.md)
