---
title: "API-Referenz für Ein- und Ausgaben (TypeScript)"
sourceRevision: a4075e47da1d34f0ae16ca5b18a43d1b8a4d9db397e75fd5eaf3bdb9db98ae42
---

## Ungültige Antworten und offene Freigabe

Steht der [Ergebnisstatus](typescript-agent.md#result) auf `completed`, lesen Sie die Antwort aus `output`. Bei `pending` zeigen Sie den Vorschlag und warten auf die Nutzerentscheidung.

Bei fehlgeschlagener Schemaprüfung fordert das SDK im Restbudget einmal nur eine Antwort an. Es speichert nie ungültige Antworten. Eine gültige Struktur garantiert keine sachliche Richtigkeit. Bestätigen Sie Buchungsänderungen anhand des Dienstbelegs.

## Felder für Anhänge

Übergeben Sie ein Array von `File`-Werten oder Objekten mit den folgenden Eigenschaften in `files`. Siehe [Beispiel mit Foto und Speisekarte](../typescript/agent.md#attach-images-and-pdfs).

| Feld | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `mediaType` | string | Ja | — | MIME-Typ. |
| `data` | Uint8Array | Ja | — | Dateiinhalt. |
| `filename` | string | Nein | `File.name` für Dateien | Falls vorhanden, weder leer noch ausschließlich Leerraum. |

## Dateiunterstützung vor dem Senden prüfen

Begrenzen Sie Anzahl, Größe und Inhalt der Dateien in Ihrer App vor dem SDK-Aufruf. Prüfen Sie, ob jedes Modell, das die Dateien erhalten kann, deren Formate unterstützt. Bei [Routing](typescript-models.md#route-questions-by-difficulty) gilt das für alle drei Stufen. Warnt das AI SDK beim Senden von Anhängen vor einer nicht unterstützten Funktion, stoppt die Runde, da eine Datei fehlen könnte.

## Was im Gespräch bleibt

Das SDK sendet die Dateien bei jeder Anfrage an das Modell, das Aufrufe vorschlägt oder die Antwort erstellt. Die Klassifizierung und die Komprimierung des Verlaufs erhalten keine Dateien. Im Thread wird das Gespräch gespeichert, das aus den Dateien abgeleitete Informationen enthalten kann. Senden Sie die Dateien bei Bedarf erneut, da das SDK Anhänge nicht speichert. Der JSON-Chatendpunkt akzeptiert nur Text.
