---
title: "API-Referenz für Ein- und Ausgaben (TypeScript)"
sourceRevision: 341440307a0d2094814452c55ab4adab8e3c914c1a2fa25d8efae5ec0bc3d2cf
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

Begrenzen Sie Anzahl, Größe und Inhalt der Dateien vor dem SDK-Aufruf in der App. Prüfen Sie, ob Modell und Prüfer alle Formate unterstützen. Warnt das AI SDK beim Senden vor einer nicht unterstützten Funktion, endet die Runde wegen eines möglicherweise fehlenden Anhangs.

## Was im Gespräch bleibt

Das SDK sendet die Dateien bei jedem Generierungs- und Prüfaufruf dieser Runde. Der Thread speichert das Gespräch, das aus Dateien abgeleitete Einzelheiten enthalten kann. Senden Sie Dateien bei Bedarf erneut, da das SDK keine Anhänge speichert. Der JSON-Chatendpunkt akzeptiert nur Text.
