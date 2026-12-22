---
title: "Freigabe"
sourceRevision: 2469deb5969fb71c2ce235a9bd4d4dd7778d8b56a582d64f737ec777b62d43b6
---

Ein Gast hat für zwei reserviert und fragt, was ein Abendessen für vier kosten würde. Das [Buchungsbeispiel](../../test/booking.ts) verwendet für Angebot und Änderung dieselbe Preisfunktion.

| Vorgang | Was der Gast sieht | Gespeicherte Gästezahl |
| --- | --- | --- |
| „Was würde es für vier kosten?“ | Schätzung über 20.000 ¥ | 2 |
| „Ändern Sie meine Buchung auf vier Personen.“ | Angebot zur Prüfung | 2 |
| Der Gast bestätigt und der Dienst schreibt die Änderung fest | Änderungsbeleg | 4 |

## Was der Benutzer freigibt

Zeigen Sie die vollständige Vorschau mit Ziel, Änderungen, Warnungen und Ablaufzeit. Die Laufzeit gibt dem Gast 15 Minuten für die Entscheidung. Eine Ablehnung schließt das Angebot ohne Ausführung.

Die Thread-ID kennzeichnet das Gespräch. Die Aktions-ID kennzeichnet **das angezeigte Angebot**. Senden Sie diese ID mit der Entscheidung. Wer beim Klick das neueste Angebot abruft, könnte die Entscheidung auf andere Bedingungen anwenden.

## Bedingte Anfragen

Bei „Nur stornieren, wenn ich alles erstattet bekomme“ prüfen Sie die aktuelle Erstattung in der Vorschau. Brechen Sie bei unbekannter oder teilweiser Erstattung ab, auch wenn der Prüfer die Anfrage akzeptiert. Wiederholen Sie die Prüfung in der Schreibtransaktion, falls sich die Bedingungen seit der letzten Vorschau geändert haben.

## Wenn sich der Preis ändert

Angenommen, der Preis steigt bei geöffneter Bestätigungsansicht. Bei der Freigabe wird die Vorschau erneut ausgeführt und auf Revision, Zusammenfassung, Änderungen und Warnungen geprüft. Weichen die Bedingungen ab, zeigen Sie das neue Angebot und warten Sie auf eine neue Entscheidung.

## Garantien des Hosts

- **Zugriff.** Erstellen Sie für jeden Aufruf den authentifizierten Kontext neu. Beschränken Sie Dienst und Speicher auch bei Ansichtswechsel auf den ursprünglichen Eigentümer und die Buchung.
- **Speicher.** Sorgen Sie für eine exklusive Thread-Sperre und dauerhaften Speicher. Jeder Speichervorgang muss vor der Rückkehr festgeschrieben sein, auch beim Erfassen des Ausführungsrechts vor dem Versand des Auftrags. Die SQLite-Beispiele trennen Sperre und Datentransaktion.
- **Versionierung.** Ändern Sie die Vertragsversion, wenn sich die Bedeutung eines gespeicherten Vorgangs ändert.
- **Commit.** Prüfen Sie in einer atomaren Operation aktuelle Berechtigungen und freigegebene Revision und erzwingen Sie die Eindeutigkeit der Aktions-ID. Melden Sie Erfolg erst nach dem Commit. Das SDK validiert das Ergebnis anhand des Ausgabeschemas.

Geben Sie `{status: "version_conflict"}` nur zurück, wenn der Dienst jede Wirkung ausgeschlossen hat. Lösen Sie bei ungewissem Ausgang einen Fehler aus und [prüfen Sie den ursprünglichen Beleg](recovery.md).

[TypeScript-Implementierung](../typescript/approval.md) · [Python-Implementierung](../python/approval.md)

## MCP

Zeichnen Sie die Thread-ID auf, bevor Sie auf eine Entscheidung warten. Zeigen Sie das vollständige Angebot in einer vertrauenswürdigen App-Oberfläche. Tool-Argumente und MCP-Eingabeaufforderungen allein belegen keine Freigabe des authentifizierten Benutzers.

Während der Bestätigung läuft kein Modell. Eine Ablehnung liefert einen Ablehnungsbeleg. Bei der Entscheidung werden nur Status und öffentlicher Belegtext über MCP übertragen.

Die Serverversion kennzeichnet den gespeicherten Vertrag. Bei Abweichung erhalten Sie `thread_conflict`. Klären Sie offene Änderungen mit der ursprünglichen Version. Nach Verbindungsabbruch **`tools/call` nicht wiederholen**. Ein neuer Aufruf erzeugt ein separates Angebot. [Stellen Sie den ursprünglichen Thread wieder her](recovery.md#restore-the-operation), mit denselben Tools, demselben Eigentümer, Speicher und derselben Vertragsversion.

[TypeScript-Server](../typescript/mcp.md#approve-a-change-in-the-host) · [Python-Server](../python/mcp.md#approve-a-change-in-the-host)
